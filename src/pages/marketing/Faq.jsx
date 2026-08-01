import { useState } from "react";
import { Button } from "../../components/ui";
import { Section, CtaBand } from "../../components/marketing/blocks";
import { FAQS } from "../../lib/content";
import { usePageMeta } from "../../hooks/usePageMeta";
import { cn } from "../../lib/cn";

export default function Faq() {
  usePageMeta({
    title: "Frequently asked questions — Elevate",
    description:
      "How lesson credits work, cancellation rules, what software you need and whether parents can see progress. The answers to what students ask most.",
  });

  const [open, setOpen] = useState(0);

  return (
    <>
      <section className="relative pt-28 pb-12 md:pt-36 overflow-hidden">
        <div className="aurora" />
        <div className="container-page relative text-center max-w-2xl mx-auto">
          <span className="eyebrow mx-auto">FAQ</span>
          <h1 className="text-[clamp(2.2rem,5.5vw,3.4rem)] mt-6 mb-5">Questions, answered properly</h1>
          <p className="text-[16px] text-ink-500 leading-relaxed">
            If yours isn't here, email us — we answer everything, including the awkward ones about price.
          </p>
        </div>
      </section>

      <Section className="pt-4">
        <div className="max-w-3xl mx-auto divide-y divide-line border-y border-line">
          {FAQS.map((faq, i) => {
            const isOpen = open === i;
            return (
              <div key={faq.q}>
                <button
                  onClick={() => setOpen(isOpen ? -1 : i)}
                  aria-expanded={isOpen}
                  className="w-full flex items-start justify-between gap-5 py-5 text-left group"
                >
                  <span className="font-display text-[16px] font-extrabold tracking-tight group-hover:text-brand-700 transition-colors">
                    {faq.q}
                  </span>
                  <span
                    className={cn(
                      "text-brand-600 text-2xl leading-none shrink-0 transition-transform duration-300",
                      isOpen && "rotate-45",
                    )}
                  >
                    +
                  </span>
                </button>
                {isOpen && (
                  <p className="text-[14px] text-ink-500 leading-[1.8] pb-6 -mt-1 max-w-2xl animate-[fade-in_0.2s_ease]">
                    {faq.a}
                  </p>
                )}
              </div>
            );
          })}
        </div>

        <div className="text-center mt-10">
          <p className="text-[14px] text-ink-500 mb-4">Still not sure?</p>
          <Button to="/contact" variant="outline">
            Ask us directly
          </Button>
        </div>
      </Section>

      <CtaBand />
    </>
  );
}
