import {
  BatteryCharging, Briefcase, Cable, Fan, HardDrive, Headphones, Keyboard, MemoryStick, Monitor, Mouse, Package, Plug,
  Square, Usb,
} from "lucide-react";

const ICONS = {
  "memory-stick": MemoryStick,
  "hard-drive": HardDrive,
  plug: Plug,
  briefcase: Briefcase,
  mouse: Mouse,
  square: Square,
  keyboard: Keyboard,
  fan: Fan,
  usb: Usb,
  cable: Cable,
  package: Package,
  headphones: Headphones,
  monitor: Monitor,
  battery: BatteryCharging,
} as const;

export function AccessoryIcon({ name, className }: { name: string; className?: string }) {
  const Icon = ICONS[name as keyof typeof ICONS] ?? Package;
  return <Icon className={className} />;
}
