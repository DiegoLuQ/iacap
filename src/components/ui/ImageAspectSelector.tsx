"use client";

export type ImageAspectOption = "original" | "1:1" | "9:16" | "16:9";

const OPTIONS: { value: ImageAspectOption; label: string }[] = [
  { value: "original", label: "Original" },
  { value: "1:1", label: "1:1" },
  { value: "9:16", label: "9:16" },
  { value: "16:9", label: "16:9" },
];

export function ImageAspectSelector({
  value,
  onChange,
  compact = false,
}: {
  value: ImageAspectOption;
  onChange: (next: ImageAspectOption) => void;
  compact?: boolean;
}) {
  return (
    <div className="inline-flex flex-wrap items-center gap-1 rounded-xl border border-slate-200 bg-white p-1">
      {!compact && (
        <span className="px-1.5 text-[11px] font-medium text-[#64748B]">
          Formato:
        </span>
      )}
      {OPTIONS.map((opt) => {
        const active = value === opt.value;
        return (
          <button
            key={opt.value}
            type="button"
            onClick={() => onChange(opt.value)}
            className={`rounded-lg px-2 py-1 text-[11px] font-semibold transition-colors ${
              active
                ? "bg-[#2563EB] text-white shadow-sm"
                : "text-[#475569] hover:bg-slate-100"
            }`}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}
