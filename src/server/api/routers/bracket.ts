import { z } from "zod";
import { createTRPCRouter, publicProcedure } from "~/server/api/trpc";

export const bracketRouter = createTRPCRouter({
  create: publicProcedure
    .input(z.object({ name: z.string() }))
    .mutation(async ({ ctx, input }) => {
      // 1. Create the Bracket
      const bracket = await ctx.db.bracket.create({
        data: {
          title: input.name, // Note: your schema uses 'title', not 'name'
        },
      });

      // 2. Create two initial items (Options)
      const item1 = await ctx.db.item.create({
        data: { name: "Option A", bracketId: bracket.id },
      });
      const item2 = await ctx.db.item.create({
        data: { name: "Option B", bracketId: bracket.id },
      });

      // 3. Create the Matchup using the IDs of the items we just created
      await ctx.db.matchup.create({
        data: {
          bracketId: bracket.id,
          item1Id: item1.id,
          item2Id: item2.id,
          round: 1,
          votes1: 0,
          votes2: 0,
        },
      });

      return bracket;
    }),

  getCurrentMatchup: publicProcedure
    .input(z.object({ bracketId: z.string() }))
    .query(async ({ ctx, input }) => {
      const matchup = await ctx.db.matchup.findFirst({
        where: { bracketId: input.bracketId },
        include: {
          bracket: true,
        },
      });

      // CRITICAL: If there's no matchup OR no bracket relation,
      // we stop here. This removes the need for the "?? new Date()" fallback.
      if (!matchup || !matchup.bracket) {
        return null;
      }

      const [item1, item2] = await Promise.all([
        ctx.db.item.findUnique({ where: { id: matchup.item1Id } }),
        ctx.db.item.findUnique({ where: { id: matchup.item2Id } }),
      ]);

      return {
        ...matchup,
        // TypeScript now knows matchup.bracket.createdAt is a valid Date
        createdAt: matchup.bracket.createdAt,
        item1Name: item1?.name ?? "Unknown",
        item2Name: item2?.name ?? "Unknown",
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
});
