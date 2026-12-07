import { BatteryFull, BatteryMedium, BatteryLow } from "lucide-react";
import { GRADE_INFO, faNumber } from "@/lib/format";
import type { Laptop } from "@/lib/api";

export function GradeBadge({ grade, large = false }: { grade: Laptop["grade"]; large?: boolean }) {
  const info = GRADE_INFO[grade];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full bg-white/90 font-medium ring-1 ${info.ring} ${
        large ? "px-3 py-1.5 text-sm" : "px-2.5 py-1 text-xs"
      }`}
    >
      <span className={`grid place-items-center rounded-full font-bold text-white ${info.color} ${large ? "size-6 text-xs" : "size-5 text-[10px]"}`}>
        {grade}
      </span>
      <span className={info.text}>{info.label}</span>
    </span>
  );
}

export function batteryColor(health: number) {
  if (health >= 90) return "text-emerald-600";
  if (health >= 80) return "text-sky-600";
  return "text-amber-600";
}

export function BatteryChip({ health }: { health: number }) {
  const Icon = health >= 90 ? BatteryFull : health >= 80 ? BatteryMedium : BatteryLow;
  return (
    <span className={`inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium ${batteryColor(health)}`}>
      <Icon className="size-4" />
      باتری {faNumber(health)}٪
    </span>
  );
}

/** Ring gauge for battery health */
export function BatteryGauge({ health, cycles }: { health: number; cycles: number }) {
  const radius = 52;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference * (1 - health / 100);
  const stroke = health >= 90 ? "#16a34a" : health >= 80 ? "#0284c7" : "#d97706";
  return (
    <div className="relative grid size-36 place-items-center">
      <svg viewBox="0 0 120 120" className="absolute inset-0 -rotate-90">
        <circle cx="60" cy="60" r={radius} fill="none" stroke="#e2e8f0" strokeWidth="10" />
        <circle
          cx="60"
          cy="60"
          r={radius}
          fill="none"
          stroke={stroke}
          strokeWidth="10"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          className="transition-[stroke-dashoffset] duration-1000"
        />
      </svg>
      <div className="text-center">
        <div className="text-3xl font-bold text-ink-950">{faNumber(health)}٪</div>
        <div className="text-[11px] text-slate-500">{faNumber(cycles)} سیکل شارژ</div>
      </div>
    </div>
  );
}
