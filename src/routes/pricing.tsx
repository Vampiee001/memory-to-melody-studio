import { createFileRoute } from "@tanstack/react-router";
import { CreditsPanel, PricingSection } from "@/components/CreditsPanel";
import { Disclaimer } from "@/components/Brand";

export const Route = createFileRoute("/pricing")({
  head: () => ({ meta: [{ title: "Pricing & credits — MemoryMelody" },
    { name: "description", content: "Free songs daily, invite friends to earn credits, Creator AED 29/mo, Pro AED 79/mo, Gift Song AED 19." }] }),
  component: () => (
    <div className="space-y-6">
      <header><h1 className="text-4xl font-semibold">Pricing & <span className="text-gradient-gold">credits</span></h1>
      <p className="mt-2 text-muted-foreground">Start free. Invite friends, earn credits. Pay only when you want more.</p></header>
      <CreditsPanel /><PricingSection /><Disclaimer />
    </div>
  ),
});
