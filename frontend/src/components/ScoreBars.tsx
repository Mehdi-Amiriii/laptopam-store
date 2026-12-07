import { Briefcase, Code2, Gamepad2, GraduationCap, Palette, Box } from "lucide-react";
import { USAGE_LABELS, type UsageKey } from "@/lib/api";

const ICONS: Record<UsageKey, typeof Briefcase> = {
  office: Briefcase,
  student: GraduationCap,
  programming: Code2,
  design: Palette,
  cad: Box,
  gaming: Gamepad2,
};

function barColor(score: number) {
  if (score >= 80) return "from-emerald-400 to-emerald-600";
  if (score >= 60) return "from-sky-400 to-brand-500";
  if (score >= 40) return "from-amber-300 to-amber-500";
  return "from-rose-300 to-rose-500";
}

export function ScoreBars({ scores, labels }: { scores: Record<UsageKey, number>; labels: Record<UsageKey, string> }) {
  return (
    <ul className="space-y-3.5">
      {(Object.keys(USAGE_LABELS) as UsageKey[]).map((key) => {
        const Icon = ICONS[key];
        return (
          <li key={key}>
            <div className="mb-1.5 flex items-center justify-between text-sm">
              <span className="flex items-center gap-2 text-slate-700">
                <Icon className="size-4 text-slate-400" />
                {USAGE_LABELS[key]}
              </span>
              <span className="font-medium text-ink-950">{labels[key]}</span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-slate-100">
              <div
                className={`h-full rounded-full bg-gradient-to-l ${barColor(scores[key])}`}
                style={{ width: `${Math.max(6, scores[key])}%` }}
              />
            </div>
          </li>
        );
      })}
    </ul>
  );
}
