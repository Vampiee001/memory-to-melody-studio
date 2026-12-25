import { createFileRoute } from "@tanstack/react-router";
import { CreditsPanel, PricingSection, MonetizationSection } from "@/components/CreditsPanel";
import { Disclaimer } from "@/components/Brand";

export const Route = createFileRoute("/pricing")({
  head: () => ({
    meta: [
      { title: "Pricing & credits — MemoryMelody" },
      {
        name: "description",
        content:
          "Free 45-second previews daily. Full songs 1–3 minutes with credits, WAV included. Creator AED 29/mo for 300 credits (≈20 full songs), Pro AED 79/mo for 1,200 credits (≈80 full songs), Full Arabic Singer only on credit-paid full songs, Gift Song AED 19 = one full 3-minute song + WAV.",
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
          Start with a free 45-second guide-vocal preview (3/day). Longer full songs use credits and unlock the Full Arabic Singer — invite friends to earn credits free.
        </p>
      </header>
      <CreditsPanel />
      <PricingSection />
      <MonetizationSection />
      <Disclaimer />
    </div>
  ),
});
