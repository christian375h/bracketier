import { HydrateClient } from "~/trpc/server";
import { CreateBracketButton } from "./_components/create-bracket-button";

export default async function Home() {
  return (
    <HydrateClient>
      <main className="flex min-h-screen flex-col items-center justify-center bg-gradient-to-b from-[#2e026d] to-[#15162c] text-white">
        <div className="container flex flex-col items-center justify-center gap-12 px-4 py-16">
          <h1 className="text-5xl font-extrabold tracking-tight sm:text-[5rem]">
            Bracket <span className="text-[hsl(280,100%,70%)]">Royale</span>
          </h1>

          <div className="flex flex-col items-center gap-8">
            <p className="text-center text-xl text-slate-300">
              Create a quick bracket and share the link to start voting.
            </p>

            {/* This component handles the mutation and redirect */}
            <CreateBracketButton />
          </div>
        </div>
      </main>
    </HydrateClient>
  );
}
