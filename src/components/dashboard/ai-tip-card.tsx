import { Sparkles } from "lucide-react";

export function AiTipCard({ tip }: { tip: string }) {
  return (
    <div
      className="rounded-card p-4 flex gap-3 items-start border border-border/60"
      style={{
        background:
          "linear-gradient(135deg, color-mix(in srgb, var(--accent-protein) 12%, var(--surface)), var(--surface))",
      }}
    >
      <span
        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full"
        style={{ backgroundColor: "color-mix(in srgb, var(--accent-protein) 18%, transparent)" }}
      >
        <Sparkles size={16} style={{ color: "var(--accent-protein)" }} />
      </span>
      <div>
        <p className="text-[13px] font-semibold text-text-primary mb-0.5">AI tip of the day</p>
        <p className="text-[13.5px] leading-snug text-text-secondary">{tip}</p>
      </div>
    </div>
  );
}
