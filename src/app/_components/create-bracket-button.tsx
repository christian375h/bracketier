"use client";

import { useRouter } from "next/navigation";
import { api } from "~/trpc/react";

export function CreateBracketButton() {
  const router = useRouter();

  const createBracket = api.bracket.create.useMutation({
    onSuccess: (data) => {
      // Assuming your mutation returns the new bracket object with an id
      router.push(`/${data.id}`);
    },
  });

  return (
    <button
      onClick={() => createBracket.mutate({ name: "My New Bracket" })}
      disabled={createBracket.isLoading}
      className="rounded-xl bg-indigo-500 px-8 py-4 text-xl font-bold transition hover:bg-indigo-400 disabled:opacity-50"
    >
      {createBracket.isLoading ? "Creating..." : "Start New Bracket →"}
    </button>
  );
}
