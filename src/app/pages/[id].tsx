import { useState, useEffect } from "react";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { api } from "~/trpc/react";
import { env } from "~/env";

const supabase = createClient(
  env.NEXT_PUBLIC_SUPABASE_URL,
  env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
);

export default function BracketPage({ bracketId }: { bracketId: string }) {
  const { data: matchup, refetch } = api.bracket.getCurrentMatchup.useQuery({
    bracketId,
  });

  const voteMutation = api.bracket.castVote.useMutation({
    onSuccess: async () => {
      await refetch();
    },
  });

  useEffect(() => {
    const channel = supabase
      .channel("schema-db-changes")
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "Matchup" },
        () => void refetch(),
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [refetch]);

  if (!matchup) return <div>Loading...</div>;

  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-slate-900 p-4 text-white">
      <h1 className="mb-8 text-4xl font-bold tracking-tight">Who wins?</h1>
      <div className="flex w-full max-w-2xl gap-4">
        <button
          onClick={() =>
            voteMutation.mutate({ matchupId: matchup.id, item: 1 })
          }
          className="flex-1 rounded-xl border border-slate-700 bg-slate-800 p-8 transition-all hover:bg-indigo-600"
        >
          <span className="text-2xl font-semibold">{matchup.item1Name}</span>
          <div className="mt-4 text-slate-400">{matchup.votes1} votes</div>
        </button>

        <div className="flex items-center text-xl font-black text-indigo-500 italic">
          VS
        </div>

        <button
          onClick={() =>
            voteMutation.mutate({ matchupId: matchup.id, item: 2 })
          }
          className="flex-1 rounded-xl border border-slate-700 bg-slate-800 p-8 transition-all hover:bg-rose-600"
        >
          <span className="text-2xl font-semibold">{matchup.item2Name}</span>
          <div className="mt-4 text-slate-400">{matchup.votes2} votes</div>
        </button>
      </div>
    </main>
  );
}
