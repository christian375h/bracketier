import { z } from "zod";
import { createTRPCRouter, publicProcedure } from "~/server/api/trpc";

export const bracketRouter = createTRPCRouter({
  getCurrentMatchup: publicProcedure
    .input(z.object({ bracketId: z.string() }))
    .query(({ ctx, input }) => {
      return ctx.db.matchup.findFirst({
        where: { bracketId: input.bracketId },
      });
    }),

  castVote: publicProcedure
    .input(
      z.object({
        matchupId: z.string(),
        item: z.number(),
      }),
    )
    .mutation(({ ctx, input }) => {
      const data =
        input.item === 1
          ? { votes1: { increment: 1 } }
          : { votes2: { increment: 1 } };

      return ctx.db.matchup.update({
        where: { id: input.matchupId },
        data,
      });
    }),
});
