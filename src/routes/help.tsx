import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { ChevronDown } from "lucide-react";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";

export const Route = createFileRoute("/help")({
  head: () => ({
    meta: [
      { title: "Customer Service & Help — Shopio.bd" },
      {
        name: "description",
        content:
          "Answers about delivery, returns, refunds, payments and order tracking on Shopio.bd.",
      },
      { property: "og:title", content: "Customer Service & Help — Shopio.bd" },
      {
        property: "og:description",
        content: "Delivery, returns, refunds, payments and order tracking answers.",
      },
    ],
  }),
  component: HelpPage,
});

const faqs = [
  {
    q: "How long does delivery take?",
    a: "Inside Dhaka: 1–2 days. Outside Dhaka: 2–5 working days. Prime items ship free within 2 days.",
  },
  {
    q: "What is the return policy?",
    a: "Most items can be returned within 30 days of delivery in original condition for a full refund.",
  },
  {
    q: "Which payment methods are accepted?",
    a: "Credit/debit cards, mobile wallets (bKash, Nagad, Rocket) and cash on delivery.",
  },
  {
    q: "How do I track my order?",
    a: "Open Your Orders from the account menu — every order shows its current status.",
  },
  {
    q: "Is shipping free?",
    a: "Shipping is free on orders over $50; otherwise a flat $5.99 fee applies.",
  },
  {
    q: "How do I cancel an order?",
    a: "Orders in the Processing state can be cancelled from the Your Orders page.",
  },
];

function HelpPage() {
  const [open, setOpen] = useState<number | null>(0);
  return (
    <div className="min-h-screen bg-muted/30">
      <SiteHeader />
      <main className="mx-auto max-w-[900px] px-4 pb-12 pt-6">
        <h1 className="text-3xl font-extrabold text-foreground">Customer Service</h1>
        <p className="mt-2 text-muted-foreground">
          Find quick answers to the most common questions.
        </p>

        <div className="mt-6 divide-y divide-border overflow-hidden rounded-md bg-card shadow-[var(--shadow-card)]">
          {faqs.map((f, i) => (
            <div key={f.q}>
              <button
                onClick={() => setOpen(open === i ? null : i)}
                className="flex w-full items-center justify-between px-4 py-3 text-left font-semibold text-foreground hover:bg-muted/50"
              >
                {f.q}
                <ChevronDown className={`h-4 w-4 transition ${open === i ? "rotate-180" : ""}`} />
              </button>
              {open === i && <p className="px-4 pb-4 text-sm text-muted-foreground">{f.a}</p>}
            </div>
          ))}
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
