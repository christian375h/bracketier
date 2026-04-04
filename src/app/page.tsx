"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { api } from "~/trpc/react";

export default function Home() {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [items, setItems] = useState(["", ""]); // Start with 2 empty options
  const [duration, setDuration] = useState(60);

  const createBracket = api.bracket.create.useMutation({
    onSuccess: (bracket) => {
      router.push(`/${bracket.id}`);
    },
  });

  const handleAddItem = () => setItems([...items, ""]);

  const handleItemChange = (index: number, value: string) => {
    const newItems = [...items];
    newItems[index] = value;
    setItems(newItems);
  };

  const handleRemoveItem = (index: number) => {
    if (items.length > 2) {
      setItems(items.filter((_, i) => i !== index));
    }
  };

  const isFormValid =
    title.trim() !== "" && items.every((i) => i.trim() !== "");

  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-gradient-to-b from-[#0f172a] to-[#1e293b] p-4 text-white">
      <div className="w-full max-w-md space-y-8">
        <div className="text-center">
          <h1 className="text-5xl font-extrabold tracking-tight text-indigo-400">
            Bracketier
          </h1>
          <p className="mt-2 text-slate-400">
            Create a quick elimination tournament
          </p>
        </div>

        <div className="space-y-4 rounded-2xl border border-slate-700 bg-slate-800/50 p-6">
          <div>
            <label className="block text-sm font-medium text-slate-400">
              Tournament Title
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Best Pizza Toppings"
              className="mt-1 w-full rounded-lg border-slate-700 bg-slate-900 p-3 outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div className="space-y-2">
            <label className="block text-sm font-medium text-slate-400">
              Options
            </label>
            {items.map((item, index) => (
              <div key={index} className="flex gap-2">
                <input
                  type="text"
                  value={item}
                  onChange={(e) => handleItemChange(index, e.target.value)}
                  placeholder={`Option ${index + 1}`}
                  className="flex-1 rounded-lg border-slate-700 bg-slate-900 p-2 outline-none focus:border-indigo-500"
                />
                {items.length > 2 && (
                  <button
                    onClick={() => handleRemoveItem(index)}
                    className="px-2 text-slate-500 hover:text-red-400"
                  >
                    ✕
                  </button>
                )}
              </div>
            ))}
          </div>

          <button
            onClick={handleAddItem}
            className="w-full py-2 text-sm font-medium text-indigo-400 transition hover:text-indigo-300"
          >
            + Add Another Option
          </button>

          <div className="space-y-3 py-4">
            <div className="flex justify-between text-sm font-medium">
              <span className="text-slate-400">Voting Time</span>
              <span className="font-bold text-indigo-400">
                {duration} seconds
              </span>
            </div>
            <input
              type="range"
              min="10"
              max="300"
              step="10"
              value={duration}
              onChange={(e) => setDuration(parseInt(e.target.value))}
              className="h-2 w-full cursor-pointer appearance-none rounded-lg bg-slate-700 accent-indigo-500"
            />
            <div className="flex justify-between text-[10px] font-bold tracking-widest text-slate-500 uppercase">
              <span>10s</span>
              <span>5m</span>
            </div>
          </div>

          <button
            disabled={!isFormValid || createBracket.isPending}
            onClick={() =>
              createBracket.mutate({ name: title, items, duration })
            }
            className="w-full rounded-xl bg-indigo-600 py-4 font-bold transition hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {createBracket.isPending
              ? "Generating Bracket..."
              : "Start Tournament →"}
          </button>
        </div>
      </div>
    </main>
  );
}
