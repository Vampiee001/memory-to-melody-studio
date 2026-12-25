import { createFileRoute } from "@tanstack/react-router";
import { SunoStudio } from "@/components/studio/SunoStudio";
import { Disclaimer } from "@/components/Brand";
import { CreditsPanel } from "@/components/CreditsPanel";

export const Route = createFileRoute("/create")({
  head: () => ({
    meta: [
      { title: "Create — MemoryMelody Studio" },
      {
        name: "description",
        content:
          "Describe a memory, pick style and mood, generate an original song or instrumental instantly. Download WAV, remix, share lyrics.",
      },
    ],
  }),
  component: Create,
});

function Create() {
  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-4xl font-semibold">
          Create your <span className="text-gradient-gold">song</span>
        </h1>
        <p className="mt-2 max-w-2xl text-muted-foreground">
          Suno-style song creation + Beatoven-style background music: prompt, style, mood, tempo,
          length and intensity — original music composed instantly in your browser.
        </p>
      </header>
      <CreditsPanel />
      <SunoStudio />
      <Disclaimer />
    </div>
  );
}
