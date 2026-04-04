import { z } from "zod";
import { createTRPCRouter, publicProcedure } from "~/server/api/trpc";

export const bracketRouter = createTRPCRouter({
  create: publicProcedure
    .input(
      z.object({
        name: z.string(),
        items: z.array(z.string()).min(2),
        duration: z.number().min(10).max(300),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      const bracket = await ctx.db.bracket.create({
        data: {
          title: input.name,
          duration: input.duration,
        },
      });

      const createdItems = await Promise.all(
        input.items.map((name) =>
          ctx.db.item.create({ data: { name, bracketId: bracket.id } }),
        ),
      );

      const shuffled = createdItems.sort(() => Math.random() - 0.5);

      // Create Round 1 matchups
      const numMatches = Math.floor(shuffled.length / 2);
      for (let i = 0; i < numMatches; i++) {
        await ctx.db.matchup.create({
          data: {
            bracketId: bracket.id,
            round: 1,
            index: i,
            item1Id: shuffled[i * 2]?.id,
            item2Id: shuffled[i * 2 + 1]?.id,
            // Only the very first match gets a start time immediately
            createdAt: i === 0 ? new Date() : null,
          },
        });
      }

      // Pre-create empty "skeleton" matches for future rounds
      let currentRoundMatches = numMatches;
      let round = 2;
      while (currentRoundMatches > 1) {
        currentRoundMatches = Math.floor(currentRoundMatches / 2);
        for (let i = 0; i < currentRoundMatches; i++) {
          await ctx.db.matchup.create({
            data: {
              bracketId: bracket.id,
              round,
              index: i,
              createdAt: null,
            },
          });
        }
        round++;
      }

      return bracket;
    }),

  getCurrentMatchup: publicProcedure
    .input(z.object({ bracketId: z.string() }))
    .query(async ({ ctx, input }) => {
      const matchup = await ctx.db.matchup.findFirst({
        where: { bracketId: input.bracketId, winnerId: null },
        orderBy: [{ round: "asc" }, { index: "asc" }],
        include: { bracket: true },
      });

      if (!matchup) return null;

      const [item1, item2] = await Promise.all([
        matchup.item1Id
          ? ctx.db.item.findUnique({ where: { id: matchup.item1Id } })
          : null,
        matchup.item2Id
          ? ctx.db.item.findUnique({ where: { id: matchup.item2Id } })
          : null,
      ]);

      return {
        ...matchup,
        duration: matchup.bracket.duration, // ✅ explicitly pass duration from bracket
        item1Name: item1?.name ?? "Waiting...",
        item2Name: item2?.name ?? "Waiting...",
      };
    }),

  castVote: publicProcedure
    .input(z.object({ matchupId: z.string(), item: z.number() }))
    .mutation(({ ctx, input }) => {
      return ctx.db.matchup.update({
        where: { id: input.matchupId },
        data:
          input.item === 1
            ? { votes1: { increment: 1 } }
            : { votes2: { increment: 1 } },
      });
    }),

  getWinner: publicProcedure
    .input(z.object({ bracketId: z.string() }))
    .query(async ({ ctx, input }) => {
      // The final matchup is the one with the highest round number
      const finalMatchup = await ctx.db.matchup.findFirst({
        where: { bracketId: input.bracketId, winnerId: { not: null } },
        orderBy: { round: "desc" },
      });

      if (!finalMatchup?.winnerId) return null;

      const winner = await ctx.db.item.findUnique({
        where: { id: finalMatchup.winnerId },
      });

      return winner;
    }),

  advanceMatchup: publicProcedure
    .input(z.object({ matchupId: z.string() }))
    .mutation(async ({ ctx, input }) => {
      const matchup = await ctx.db.matchup.findUnique({
        where: { id: input.matchupId },
      });
      if (!matchup || matchup.winnerId) return null;

      const winnerId =
        matchup.votes1 >= matchup.votes2 ? matchup.item1Id : matchup.item2Id;

      // 1. Close current match
      await ctx.db.matchup.update({
        where: { id: input.matchupId },
        data: { winnerId },
      });

      // 2. Push winner to next round slot
      const nextRound = matchup.round + 1;
      const nextIndex = Math.floor(matchup.index / 2);
      const isFirstSlot = matchup.index % 2 === 0;

      const nextMatch = await ctx.db.matchup.findFirst({
        where: {
          bracketId: matchup.bracketId,
          round: nextRound,
          index: nextIndex,
        },
      });

      if (nextMatch) {
        await ctx.db.matchup.update({
          where: { id: nextMatch.id },
          data: isFirstSlot ? { item1Id: winnerId } : { item2Id: winnerId },
        });
      }

      // 3. Start the clock for the next available ready match
      const nextInQueue = await ctx.db.matchup.findFirst({
        where: {
          bracketId: matchup.bracketId,
          winnerId: null,
          item1Id: { not: null },
          item2Id: { not: null },
          createdAt: null, // ✅ only start matches that haven't been started yet
        },
        orderBy: [{ round: "asc" }, { index: "asc" }],
      });

      if (nextInQueue) {
        return ctx.db.matchup.update({
          where: { id: nextInQueue.id },
          data: { createdAt: new Date() },
        });
      }
    }),
});
