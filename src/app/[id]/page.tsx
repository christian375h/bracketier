"use client";

import { use, useEffect, useState } from "react";
import { api } from "~/trpc/react";

export default function BracketPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id: bracketId } = use(params);
  const [timeLeft, setTimeLeft] = useState<number | null>(null);
  const [voted, setVoted] = useState<1 | 2 | null>(null);

  const {
    data: matchup,
    refetch,
    isLoading,
  } = api.bracket.getCurrentMatchup.useQuery(
    { bracketId },
    { refetchInterval: 3000 },
  );

  const { data: winner } = api.bracket.getWinner.useQuery(
    { bracketId },
    { enabled: !isLoading && matchup === null },
  );

  const voteMutation = api.bracket.castVote.useMutation({
    onSuccess: () => void refetch(),
  });

  const advanceMutation = api.bracket.advanceMatchup.useMutation({
    onSuccess: () => {
      setTimeLeft(null);
      setVoted(null);
      void refetch();
    },
  });

  useEffect(() => {
    if (!matchup?.createdAt || !matchup.item1Id || !matchup.item2Id) {
      setTimeLeft(null);
      return;
    }

    const calculateTime = () => {
      const start = new Date(matchup.createdAt!).getTime();
      const durationMs = (matchup.duration ?? 60) * 1000;
      const end = start + durationMs;
      const now = Date.now();
      const diff = Math.max(0, Math.floor((end - now) / 1000));
      setTimeLeft(diff);
    };

    const interval = setInterval(calculateTime, 1000);
    calculateTime();
    return () => clearInterval(interval);
  }, [
    matchup?.id,
    matchup?.createdAt,
    matchup?.duration,
    matchup?.item1Id,
    matchup?.item2Id,
  ]);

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

  useEffect(() => {
    setVoted(null);
  }, [matchup?.id]);

  if (isLoading)
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-900">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-slate-700 border-t-indigo-500" />
      </div>
    );

  if (matchup === null)
    return (
      <div className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-slate-900 text-center text-white">
        {/* Background glows */}
        <div className="pointer-events-none absolute -top-40 -left-40 h-96 w-96 rounded-full bg-yellow-500 opacity-10 blur-3xl" />
        <div className="pointer-events-none absolute -right-40 -bottom-40 h-96 w-96 rounded-full bg-orange-500 opacity-10 blur-3xl" />

        <div className="relative z-10 flex flex-col items-center gap-6">
          <div className="animate-bounce text-7xl">🏆</div>

          <div className="flex flex-col items-center gap-2">
            <p className="text-xs font-bold tracking-[0.3em] text-slate-400 uppercase">
              Tournament Champion
            </p>
            <h1 className="text-6xl font-black tracking-tight text-yellow-400">
              {winner?.name ?? "Loading..."}
            </h1>
          </div>

          <div className="mt-2 h-px w-32 bg-gradient-to-r from-transparent via-slate-600 to-transparent" />

          <p className="text-sm text-slate-500">The dust has settled.</p>

          <button
            onClick={() => (window.location.href = "/")}
            className="mt-4 rounded-full border border-slate-700 bg-slate-800 px-8 py-3 text-sm font-semibold text-white transition hover:border-slate-500 hover:bg-slate-700"
          >
            Run It Back
          </button>
        </div>
      </div>
    );

  if (!matchup.item1Id || !matchup.item2Id || !matchup.createdAt) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-slate-900 text-white">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-indigo-500 border-t-transparent" />
        <p className="text-sm font-semibold tracking-widest text-slate-400 uppercase">
          Next match loading...
        </p>
      </div>
    );
  }

  const isExpired = timeLeft === 0;
  const isVoting = voteMutation.isPending || advanceMutation.isPending;
  const duration = matchup.duration ?? 60;
  const isLow = timeLeft !== null && timeLeft <= 10;

  const totalVotes = matchup.votes1 + matchup.votes2;
  const pct1 =
    totalVotes > 0 ? Math.round((matchup.votes1 / totalVotes) * 100) : 50;
  const pct2 =
    totalVotes > 0 ? Math.round((matchup.votes2 / totalVotes) * 100) : 50;

  const handleVote = (item: 1 | 2) => {
    if (isVoting || isExpired || voted) return;
    setVoted(item);
    voteMutation.mutate({ matchupId: matchup.id, item });
  };

  const timerPct = timeLeft !== null ? (timeLeft / duration) * 100 : 100;
  const circumference = 2 * Math.PI * 18;

  return (
    <main className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-slate-900 p-4 text-white">
      <div className="pointer-events-none absolute -top-40 -left-40 h-96 w-96 rounded-full bg-indigo-600 opacity-10 blur-3xl" />
      <div className="pointer-events-none absolute -right-40 -bottom-40 h-96 w-96 rounded-full bg-pink-600 opacity-10 blur-3xl" />

      <div className="relative z-10 mb-10 flex flex-col items-center gap-4">
        <span className="rounded-full border border-indigo-500/30 bg-indigo-500/10 px-4 py-1 text-xs font-bold tracking-widest text-indigo-400 uppercase">
          Round {matchup.round}
        </span>

        <div className="relative flex h-20 w-20 items-center justify-center">
          <svg
            className="absolute inset-0 h-full w-full -rotate-90"
            viewBox="0 0 44 44"
          >
            <circle
              cx="22"
              cy="22"
              r="18"
              fill="none"
              stroke="rgba(255,255,255,0.06)"
              strokeWidth="3"
            />
            <circle
              cx="22"
              cy="22"
              r="18"
              fill="none"
              stroke={isLow ? "#ef4444" : "#6366f1"}
              strokeWidth="3"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={circumference * (1 - timerPct / 100)}
              className="transition-all duration-1000"
            />
          </svg>
          <span
            className={`relative z-10 font-mono text-2xl font-bold tabular-nums ${isLow ? "animate-pulse text-red-400" : "text-white"}`}
          >
            {timeLeft ?? "--"}
          </span>
        </div>
      </div>

      <div className="relative z-10 flex w-full max-w-3xl flex-col gap-4 md:flex-row md:gap-0">
        <button
          disabled={isVoting || isExpired || !!voted}
          onClick={() => handleVote(1)}
          className={[
            "group relative flex-1 overflow-hidden rounded-2xl border p-8 text-left transition-all duration-200 md:rounded-l-3xl md:rounded-r-lg",
            "disabled:cursor-not-allowed",
            voted === 1
              ? "scale-[1.02] border-indigo-500 bg-indigo-500/10 shadow-[0_0_40px_rgba(99,102,241,0.25)]"
              : voted === 2
                ? "scale-[0.97] border-slate-800 bg-slate-800/40 opacity-40 grayscale"
                : isExpired && matchup.votes1 >= matchup.votes2
                  ? "border-yellow-400 bg-yellow-400/10 shadow-[0_0_40px_rgba(250,204,21,0.2)]"
                  : isExpired
                    ? "border-slate-800 bg-slate-800/40 opacity-30 grayscale"
                    : "border-slate-800 bg-slate-800/40 hover:-translate-y-2 hover:scale-[1.02] hover:border-slate-600 hover:bg-slate-700/50 hover:shadow-2xl",
          ].join(" ")}
        >
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-indigo-500/0 opacity-0 transition-opacity duration-300 group-hover:from-indigo-500/10 group-hover:opacity-100" />
          <div className="relative z-10 flex h-full flex-col gap-4">
            <p className="text-4xl leading-tight font-black tracking-tight">
              {matchup.item1Name}
            </p>
            <div className="h-1 w-full overflow-hidden rounded-full bg-slate-700">
              <div
                className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-purple-500 transition-all duration-700"
                style={{ width: `${pct1}%` }}
              />
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-3xl font-black">{matchup.votes1}</span>
              <span className="text-sm text-slate-400">votes · {pct1}%</span>
            </div>
            {voted === 1 && (
              <span className="w-fit rounded-full border border-indigo-500/40 bg-indigo-500/20 px-3 py-1 text-xs font-bold tracking-wider text-indigo-300 uppercase">
                ✓ Voted
              </span>
            )}
            {isExpired && matchup.votes1 >= matchup.votes2 && (
              <span className="w-fit rounded-full border border-yellow-400/40 bg-yellow-400/10 px-3 py-1 text-xs font-bold tracking-wider text-yellow-400 uppercase">
                ✓ Winner
              </span>
            )}
          </div>
        </button>

        <div className="flex items-center justify-center md:flex-col md:px-5">
          <div className="h-px flex-1 bg-slate-800 md:h-full md:w-px" />
          <span className="px-3 text-lg font-black text-slate-600 italic md:px-0 md:py-3">
            VS
          </span>
          <div className="h-px flex-1 bg-slate-800 md:h-full md:w-px" />
        </div>

        <button
          disabled={isVoting || isExpired || !!voted}
          onClick={() => handleVote(2)}
          className={[
            "group relative flex-1 overflow-hidden rounded-2xl border p-8 text-left transition-all duration-200 md:rounded-l-lg md:rounded-r-3xl",
            "disabled:cursor-not-allowed",
            voted === 2
              ? "scale-[1.02] border-pink-500 bg-pink-500/10 shadow-[0_0_40px_rgba(236,72,153,0.25)]"
              : voted === 1
                ? "scale-[0.97] border-slate-800 bg-slate-800/40 opacity-40 grayscale"
                : isExpired && matchup.votes2 > matchup.votes1
                  ? "border-yellow-400 bg-yellow-400/10 shadow-[0_0_40px_rgba(250,204,21,0.2)]"
                  : isExpired
                    ? "border-slate-800 bg-slate-800/40 opacity-30 grayscale"
                    : "border-slate-800 bg-slate-800/40 hover:-translate-y-2 hover:scale-[1.02] hover:border-slate-600 hover:bg-slate-700/50 hover:shadow-2xl",
          ].join(" ")}
        >
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-bl from-pink-500/0 opacity-0 transition-opacity duration-300 group-hover:from-pink-500/10 group-hover:opacity-100" />
          <div className="relative z-10 flex h-full flex-col gap-4">
            <p className="text-4xl leading-tight font-black tracking-tight">
              {matchup.item2Name}
            </p>
            <div className="h-1 w-full overflow-hidden rounded-full bg-slate-700">
              <div
                className="h-full rounded-full bg-gradient-to-r from-pink-500 to-rose-500 transition-all duration-700"
                style={{ width: `${pct2}%` }}
              />
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-3xl font-black">{matchup.votes2}</span>
              <span className="text-sm text-slate-400">votes · {pct2}%</span>
            </div>
            {voted === 2 && (
              <span className="w-fit rounded-full border border-pink-500/40 bg-pink-500/20 px-3 py-1 text-xs font-bold tracking-wider text-pink-300 uppercase">
                ✓ Voted
              </span>
            )}
            {isExpired && matchup.votes2 > matchup.votes1 && (
              <span className="w-fit rounded-full border border-yellow-400/40 bg-yellow-400/10 px-3 py-1 text-xs font-bold tracking-wider text-yellow-400 uppercase">
                ✓ Winner
              </span>
            )}
          </div>
        </button>
      </div>

      {isExpired && (
        <p className="relative z-10 mt-8 text-xs font-bold tracking-widest text-yellow-400 uppercase">
          {matchup.votes1 >= matchup.votes2
            ? matchup.item1Name
            : matchup.item2Name}{" "}
          advances →
        </p>
      )}
    </main>
  );
}
