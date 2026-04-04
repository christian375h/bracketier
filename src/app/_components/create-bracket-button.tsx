"use client";

import { api } from "~/trpc/react";

export function CreateBracketButton() {
  const createBracket = api.bracket.create.useMutation({
    onSuccess: (bracket) => {
      window.location.href = `/${bracket.id}`;
    },
  });

  return (
    <button
      onClick={() =>
        createBracket.mutate({
          name: "My New Bracket",
          items: ["Option A", "Option B"],
          duration: 60,
        })
      }
      disabled={createBracket.isPending}
      className="rounded-xl bg-indigo-500 px-8 py-4 text-xl font-bold transition hover:bg-indigo-400 disabled:opacity-50"
    >
      {createBracket.isPending ? "Creating..." : "Create Bracket"}
    </button>
  );
}
