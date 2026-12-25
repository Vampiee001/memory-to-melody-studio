import { createFileRoute } from "@tanstack/react-router";
import { CreditsPanel, PricingSection } from "@/components/CreditsPanel";
import { Disclaimer } from "@/components/Brand";

export const Route = createFileRoute("/pricing")({
  head: () => ({
    meta: [
      { title: "Pricing & credits — MemoryMelody" },
      {
        name: "description",
        content:
          "Free 45-second previews daily. Full songs 1–3 minutes with credits, WAV included. Creator AED 29/mo for 500 credits, Pro AED 79/mo for 2,000 credits, Gift Song AED 19 = one full 3-minute song + WAV.",
      },
    ],
  }),
  component: () => (
    <div className="space-y-6">
      <header>
        <h1 className="text-4xl font-semibold">
          Pricing & <span className="text-gradient-gold">credits</span>
        </h1>
        <p className="mt-2 text-muted-foreground">
          Start with a free 45-second preview. Longer full songs use credits — invite friends to
          earn them free.
        </p>
      </header>
      <CreditsPanel />
      <PricingSection />
      <Disclaimer />
    </div>
  ),
});
