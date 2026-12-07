"use client";

import { useState } from "react";
import { Camera, ChevronLeft, ChevronRight, X } from "lucide-react";
import type { Laptop } from "@/lib/api";
import { GradeBadge } from "./Badges";
import { LaptopArt } from "./LaptopArt";

export function LaptopGallery({ laptop }: { laptop: Laptop }) {
  const [index, setIndex] = useState(0);
  const [zoom, setZoom] = useState(false);
  const images = laptop.images;

  if (images.length === 0) {
    return (
      <div className="space-y-4">
        <div className="card relative overflow-hidden bg-gradient-to-b from-white to-slate-100 p-8 sm:p-12">
          <div className="absolute right-4 top-4"><GradeBadge grade={laptop.grade} large /></div>
          <LaptopArt id={`${laptop.slug}-hero`} brand={laptop.brand} model={laptop.model} color={laptop.color} className="mx-auto w-full max-w-lg animate-fade-up" />
        </div>
        <div className="grid grid-cols-4 gap-3">
          {["درب دستگاه", "کیبورد", "پورت‌ها", "کف دستگاه"].map((label) => (
            <div key={label} className="card grid aspect-square place-items-center p-2 text-center text-[11px] text-slate-400">
              <span><Camera className="mx-auto mb-1 size-5" />{label}</span>
            </div>
          ))}
        </div>
        <p className="text-center text-xs text-slate-400">عکس‌های واقعی همین دستگاه به‌زودی اضافه می‌شود.</p>
      </div>
    );
  }

  const go = (delta: number) => setIndex((current) => (current + delta + images.length) % images.length);

  return (
    <div className="space-y-3">
      <div className="card group relative aspect-[4/3] overflow-hidden">
        <div className="absolute right-4 top-4 z-10"><GradeBadge grade={laptop.grade} large /></div>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img key={images[index]} src={images[index]} alt={`${laptop.brand} ${laptop.model} — عکس ${index + 1}`}
          className="animate-fade-up size-full cursor-zoom-in object-cover" onClick={() => setZoom(true)} />
        {images.length > 1 && (
          <>
            <button type="button" onClick={() => go(-1)} className="absolute right-3 top-1/2 grid size-10 -translate-y-1/2 place-items-center rounded-full bg-white/90 opacity-0 shadow transition group-hover:opacity-100">
              <ChevronRight className="size-5" />
            </button>
            <button type="button" onClick={() => go(1)} className="absolute left-3 top-1/2 grid size-10 -translate-y-1/2 place-items-center rounded-full bg-white/90 opacity-0 shadow transition group-hover:opacity-100">
              <ChevronLeft className="size-5" />
            </button>
          </>
        )}
      </div>
      {images.length > 1 && (
        <div className="grid grid-cols-5 gap-2">
          {images.map((src, i) => (
            <button key={src} type="button" onClick={() => setIndex(i)}
              className={`aspect-square overflow-hidden rounded-xl ring-2 transition ${i === index ? "ring-brand-500" : "ring-transparent opacity-70 hover:opacity-100"}`}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={src} alt="" className="size-full object-cover" />
            </button>
          ))}
        </div>
      )}
      {zoom && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-ink-950/90 p-4" onClick={() => setZoom(false)}>
          <button type="button" className="absolute left-4 top-4 rounded-full bg-white/10 p-2 text-white"><X className="size-6" /></button>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={images[index]} alt="" className="max-h-full max-w-full rounded-2xl object-contain" />
        </div>
      )}
    </div>
  );
}
