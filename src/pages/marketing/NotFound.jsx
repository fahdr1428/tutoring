import { Button } from "../../components/ui";
import { usePageMeta } from "../../hooks/usePageMeta";

export default function NotFound() {
  usePageMeta({ title: "Page not found — Elevate", noIndex: true });

  return (
    <section className="min-h-[70vh] grid place-items-center py-24 relative overflow-hidden">
      <div className="aurora" />
      <div className="container-page relative text-center max-w-md">
        <p className="font-display font-extrabold text-[clamp(4rem,14vw,8rem)] leading-none text-brand-600 tracking-[-0.06em]">
          404
        </p>
        <h1 className="text-2xl mt-4 mb-3">We can't find that page</h1>
        <p className="text-[14px] text-ink-500 leading-relaxed mb-8">
          The link may be out of date, or the page may have moved. Here are a few places worth trying instead.
        </p>
        <div className="flex flex-wrap gap-2.5 justify-center">
          <Button to="/">Back to home</Button>
          <Button to="/tutors" variant="outline">
            Our tutors
          </Button>
          <Button to="/pricing" variant="outline">
            Pricing
          </Button>
        </div>
      </div>
    </section>
  );
}
