"use client";

import { use, useEffect, useState } from "react";
import { api } from "~/trpc/react";

const VOTING_DURATION_S = 60;

export default function BracketPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id: bracketId } = use(params);
  const [timeLeft, setTimeLeft] = useState<number | null>(null);

  const {
    data: matchup,
    refetch,
    isLoading,
  } = api.bracket.getCurrentMatchup.useQuery(
    { bracketId },
    { refetchInterval: 3000 },
  );

  const voteMutation = api.bracket.castVote.useMutation({
    onSuccess: () => void refetch(),
  });

  const advanceMutation = api.bracket.advanceMatchup.useMutation({
    onSuccess: () => {
      setTimeLeft(null);
      void refetch();
    },
  });

  // Timer Logic
  useEffect(() => {
    // 1. Guard Clause: If the match isn't "Active", don't run the timer.
    // This happens if we're waiting for an opponent or if the server
    // hasn't "started" this specific match yet.
    if (!matchup?.createdAt || !matchup.item1Id || !matchup.item2Id) {
      setTimeLeft(null);
      return;
    }

    // 2. Variable for the interval so we can clean it up
    let interval: NodeJS.Timeout;

    const calculateTime = () => {
      // Convert the DB timestamp to a JavaScript Date object
      const start = new Date(matchup.createdAt!).getTime();

      // Calculate end time: Start Time + (Duration from Slider * 1000ms)
      // Fallback to 60 if for some reason duration is missing
      const durationMs = (matchup.duration ?? 60) * 1000;
      const end = start + durationMs;

      const now = Date.now();
      const diff = Math.max(0, Math.floor((end - now) / 1000));

      setTimeLeft(diff);

      // 3. Self-cleanup: If time is up, stop the interval locally
      if (diff <= 0 && interval) {
        clearInterval(interval);
      }
    };

    // 4. Initial execution + start interval
    interval = setInterval(calculateTime, 1000);
    calculateTime();

    // 5. Cleanup function for when the component unmounts or the matchup changes
    return () => {
      if (interval) clearInterval(interval);
    };

    // dependencies: the timer must recalculate if the matchup ID,
    // the start time, or the duration changes.
  }, [
    matchup?.id,
    matchup?.createdAt,
    matchup?.duration,
    matchup?.item1Id,
    matchup?.item2Id,
  ]);

  // Auto-Advance
  useEffect(() => {
    if (
      timeLeft === 0 &&
      matchup &&
      !matchup.winnerId &&
      !advanceMutation.isPending
    ) {
      advanceMutation.mutate({ matchupId: matchup.id });
    }
  }, [timeLeft, matchup, advanceMutation]);

  if (isLoading)
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-900 text-white">
        Loading...
      </div>
    );

  if (!matchup)
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-slate-900 p-4 text-center text-white">
        <h1 className="mb-4 text-5xl font-black text-indigo-400">
          🏆 CHAMPION DECIDED
        </h1>
        <button
          onClick={() => (window.location.href = "/")}
          className="mt-8 rounded-full border border-slate-700 bg-slate-800 px-8 py-3"
        >
          New Bracket
        </button>
      </div>
    );

  // WAITING STATE: Match exists but is waiting for an opponent or a start trigger
  if (!matchup.item1Id || !matchup.item2Id || !matchup.createdAt) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-slate-900 p-4 text-center text-white">
        <div className="flex animate-pulse flex-col items-center">
          <div className="mb-6 h-12 w-12 animate-spin rounded-full border-4 border-indigo-500 border-t-transparent"></div>
          <h2 className="text-2xl font-bold">Waiting for Opponents...</h2>
          <p className="mt-2 text-slate-400">
            The bracket is progressing. Next match starting soon.
          </p>
        </div>
      </div>
    );
  }

  const isExpired = timeLeft === 0;
  const isVoting = voteMutation.isPending || advanceMutation.isPending;

  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-slate-900 p-4 text-white">
      <div className="mb-12">
        <span className="font-mono text-sm tracking-widest text-indigo-400 uppercase">
          Round {matchup.round}
        </span>
        <div className="mt-2 font-mono text-5xl">{timeLeft ?? "--"}s</div>
      </div>

      <div className="flex w-full max-w-4xl flex-col gap-6 md:flex-row">
        <button
          disabled={isVoting || isExpired}
          onClick={() =>
            voteMutation.mutate({ matchupId: matchup.id, item: 1 })
          }
          className={`flex-1 rounded-3xl border p-12 transition-all ${isExpired && matchup.votes1 >= matchup.votes2 ? "border-yellow-400 bg-yellow-400/10" : "border-slate-800 bg-slate-800/40"}`}
        >
          <div className="text-3xl font-bold">{matchup.item1Name}</div>
          <div className="mt-2 text-slate-500">{matchup.votes1} votes</div>
        </button>

        <div className="flex items-center justify-center text-2xl font-black text-slate-700 italic">
          VS
        </div>

        <button
          disabled={isVoting || isExpired}
          onClick={() =>
            voteMutation.mutate({ matchupId: matchup.id, item: 2 })
          }
          className={`flex-1 rounded-3xl border p-12 transition-all ${isExpired && matchup.votes2 > matchup.votes1 ? "border-yellow-400 bg-yellow-400/10" : "border-slate-800 bg-slate-800/40"}`}
        >
          <div className="text-3xl font-bold">{matchup.item2Name}</div>
          <div className="mt-2 text-slate-500">{matchup.votes2} votes</div>
        </button>
      </div>
    </main>
  );
}
