"use client";

import { use, useEffect, useState } from "react";
import { createClient } from "@supabase/supabase-js";
import { api } from "~/trpc/react";
import { env } from "~/env";

// 1. Initialize Supabase for Realtime updates
const supabase = createClient(
  env.NEXT_PUBLIC_SUPABASE_URL,
  env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
);

// 2. Set the global timer duration (e.g., 60 seconds)
const VOTING_DURATION_S = 60;

export default function BracketPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  // Unwrap the dynamic ID from the URL (Next.js 15 pattern)
  const { id: bracketId } = use(params);

  // State for the countdown timer
  const [timeLeft, setTimeLeft] = useState<number | null>(null);

  // 3. Fetch Matchup Data
  const { data: matchup, refetch } = api.bracket.getCurrentMatchup.useQuery(
    { bracketId },
    { refetchInterval: 10000 }, // Sync with server every 10s as a backup
  );

  // 4. Voting Mutation
  const voteMutation = api.bracket.castVote.useMutation({
    onSuccess: async () => {
      await refetch();
    },
  });

  // 5. Timer Logic (Synced to Database createdAt)
  useEffect(() => {
    if (!matchup?.createdAt) return;

    const calculate = () => {
      // 1. Get the fixed time from the server/database
      const start = new Date(matchup.createdAt).getTime();
      // 2. Set the static end goal (Start + 60s)
      const end = start + VOTING_DURATION_S * 1000;
      // 3. Compare to the moving "now"
      const now = Date.now();

      const diff = Math.max(0, Math.floor((end - now) / 1000));
      setTimeLeft(diff);

      if (diff <= 0) clearInterval(interval);
    };

    calculate();
    const interval = setInterval(calculate, 1000);
    return () => clearInterval(interval);
  }, [matchup?.createdAt]);

  // 6. Supabase Realtime Listener
  useEffect(() => {
    const channel = supabase
      .channel("bracket-updates")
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

  // 7. Derived UI States
  if (!matchup) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-900 text-white">
        <p className="animate-pulse">Loading Bracket...</p>
      </div>
    );
  }

  const isVoting = voteMutation.isPending;
  const isExpired = timeLeft === 0;

  // Determine Winner
  const winner =
    matchup.votes1 > matchup.votes2
      ? matchup.item1Name
      : matchup.votes2 > matchup.votes1
        ? matchup.item2Name
        : "Tie";

  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-slate-900 p-4 text-center text-white">
      {/* Timer / Winner Header */}
      <div className="mb-12">
        {isExpired ? (
          <div className="space-y-2">
            <h2 className="animate-bounce text-5xl font-black tracking-widest text-yellow-400 uppercase">
              Winner: {winner}
            </h2>
            <p className="text-slate-400">The battle has concluded.</p>
          </div>
        ) : (
          <div className="inline-block rounded-full border border-white/10 bg-white/5 px-8 py-3">
            <p className="text-sm tracking-widest text-slate-400 uppercase">
              Time Remaining
            </p>
            <p className="font-mono text-4xl font-bold text-indigo-400">
              {timeLeft}s
            </p>
          </div>
        )}
      </div>

      <h1 className="mb-12 text-3xl font-light text-slate-300">
        Which one is superior?
      </h1>

      {/* Matchup Controls */}
      <div className="flex w-full max-w-3xl items-stretch gap-6">
        {/* Option 1 */}
        <button
          disabled={isVoting || isExpired}
          onClick={() =>
            voteMutation.mutate({ matchupId: matchup.id, item: 1 })
          }
          className={`group relative flex-1 rounded-2xl border p-10 transition-all duration-300 ${isExpired && winner === matchup.item1Name ? "border-yellow-400 bg-yellow-400/10 shadow-[0_0_30px_rgba(250,204,21,0.2)]" : "border-slate-800 bg-slate-800/50"} ${!isVoting && !isExpired ? "hover:scale-105 hover:border-indigo-500 hover:bg-slate-800" : "cursor-not-allowed opacity-60"}`}
        >
          <span className="block text-3xl font-bold">
            {isVoting && voteMutation.variables?.item === 1
              ? "..."
              : matchup.item1Name}
          </span>
          <div className="mt-4 text-xl font-medium text-slate-500 group-hover:text-indigo-400">
            {matchup.votes1} votes
          </div>
        </button>

        <div className="flex items-center text-2xl font-black text-slate-700 italic">
          VS
        </div>

        {/* Option 2 */}
        <button
          disabled={isVoting || isExpired}
          onClick={() =>
            voteMutation.mutate({ matchupId: matchup.id, item: 2 })
          }
          className={`group relative flex-1 rounded-2xl border p-10 transition-all duration-300 ${isExpired && winner === matchup.item2Name ? "border-yellow-400 bg-yellow-400/10 shadow-[0_0_30px_rgba(250,204,21,0.2)]" : "border-slate-800 bg-slate-800/50"} ${!isVoting && !isExpired ? "hover:scale-105 hover:border-rose-500 hover:bg-slate-800" : "cursor-not-allowed opacity-60"}`}
        >
          <span className="block text-3xl font-bold">
            {isVoting && voteMutation.variables?.item === 2
              ? "..."
              : matchup.item2Name}
          </span>
          <div className="mt-4 text-xl font-medium text-slate-500 group-hover:text-rose-400">
            {matchup.votes2} votes
          </div>
        </button>
      </div>

      {isVoting && (
        <p className="mt-8 animate-pulse text-sm font-medium tracking-widest text-indigo-400 uppercase">
          Registering Vote...
        </p>
      )}
    </main>
  );
}
