"use client";

import { useEffect, useRef, useState } from "react";
import { Headset, ImagePlus, Loader2, Send, UserRound, X } from "lucide-react";
import { faNumber } from "@/lib/format";
import { faDateTime, type TicketMessage } from "@/lib/tickets";

const MAX_FILES = 3;
const MAX_BYTES = 10 * 1024 * 1024;

/** Conversation bubbles. `viewer` decides which side is "mine". */
export function TicketThread({
  messages,
  viewer,
  customerName,
}: {
  messages: TicketMessage[];
  viewer: "user" | "admin";
  customerName: string;
}) {
  const endRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "nearest" });
  }, [messages.length]);

  return (
    <ol className="space-y-5">
      {messages.map((message) => {
        const mine = message.sender === viewer;
        const fromSupport = message.sender === "admin";
        return (
          <li key={message.id} className={`animate-fade-up flex items-end gap-2.5 ${mine ? "" : "flex-row-reverse"}`}>
            <span
              className={`grid size-9 shrink-0 place-items-center rounded-full ${
                fromSupport ? "bg-brand-gradient text-white" : "bg-slate-200 text-slate-600"
              }`}
            >
              {fromSupport ? <Headset className="size-4" /> : <UserRound className="size-4" />}
            </span>
            <div className={`max-w-[82%] sm:max-w-[70%] ${mine ? "" : "text-left"}`}>
              <div className={`mb-1 text-[11px] text-slate-400 ${mine ? "" : "text-left"}`}>
                {fromSupport ? "پشتیبانی لپ‌تاپم" : customerName} · {faDateTime(message.created_at)}
              </div>
              <div
                className={`rounded-2xl px-4 py-3 text-right text-sm leading-7 whitespace-pre-line ${
                  mine
                    ? "bg-brand-gradient rounded-br-md text-white shadow-md shadow-brand-500/20"
                    : "rounded-bl-md border border-slate-200 bg-white text-ink-950"
                }`}
              >
                {message.body}
                {message.attachments.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-2">
                    {message.attachments.map((src) => (
                      <a key={src} href={src} target="_blank" rel="noopener noreferrer"
                        className="block overflow-hidden rounded-xl ring-1 ring-black/10 transition hover:opacity-90">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={src} alt="پیوست" className="size-24 object-cover" loading="lazy" />
                      </a>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </li>
        );
      })}
      <div ref={endRef} />
    </ol>
  );
}

/** Text + up to 3 images. Calls onSend with a ready FormData (body, files). */
export function ReplyBox({
  onSend,
  placeholder = "پیام خود را بنویسید…",
  submitLabel = "ارسال پاسخ",
  extra,
  fields,
  initialBody = "",
  minRows = 4,
}: {
  onSend: (form: FormData) => Promise<void>;
  placeholder?: string;
  submitLabel?: string;
  extra?: React.ReactNode;
  /** Extra named inputs rendered above the message (included in the FormData). */
  fields?: React.ReactNode;
  initialBody?: string;
  minRows?: number;
}) {
  const [body, setBody] = useState(initialBody);
  const [files, setFiles] = useState<File[]>([]);
  const [previews, setPreviews] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const urls = files.map((file) => URL.createObjectURL(file));
    setPreviews(urls);
    return () => urls.forEach((url) => URL.revokeObjectURL(url));
  }, [files]);

  function addFiles(list: FileList | null) {
    if (!list) return;
    const picked = Array.from(list).filter((file) => file.type.startsWith("image/"));
    const tooBig = picked.find((file) => file.size > MAX_BYTES);
    if (tooBig) {
      setError("حجم هر تصویر حداکثر ۱۰ مگابایت است.");
      return;
    }
    setError("");
    setFiles((current) => [...current, ...picked].slice(0, MAX_FILES));
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (body.trim().length < 5) {
      setError("متن پیام حداقل ۵ کاراکتر باشد.");
      return;
    }
    const form = new FormData(event.currentTarget as HTMLFormElement);
    form.set("body", body.trim());
    form.delete("files");
    files.forEach((file) => form.append("files", file));
    setBusy(true);
    setError("");
    try {
      await onSend(form);
      setBody("");
      setFiles([]);
    } catch (err) {
      setError((err as Error).message);
    }
    setBusy(false);
  }

  return (
    <form onSubmit={submit} className="space-y-3">
      {fields}
      <textarea
        value={body}
        onChange={(event) => setBody(event.target.value)}
        rows={minRows}
        maxLength={4000}
        placeholder={placeholder}
        className="field resize-y leading-7"
      />
      {previews.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {previews.map((src, index) => (
            <div key={src} className="relative">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={src} alt="" className="size-20 rounded-xl object-cover ring-1 ring-slate-200" />
              <button type="button" aria-label="حذف تصویر"
                onClick={() => setFiles((current) => current.filter((_, i) => i !== index))}
                className="absolute -left-1.5 -top-1.5 grid size-6 place-items-center rounded-full bg-ink-950 text-white shadow">
                <X className="size-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}
      {error && <p className="rounded-xl bg-rose-50 px-4 py-2.5 text-sm text-rose-700">{error}</p>}
      <div className="flex flex-wrap items-center gap-3">
        <input ref={inputRef} type="file" accept="image/*" multiple hidden
          onChange={(event) => {
            addFiles(event.target.files);
            event.target.value = "";
          }} />
        <button type="button" onClick={() => inputRef.current?.click()} disabled={files.length >= MAX_FILES}
          className="btn-secondary px-3.5 py-2.5 text-xs">
          <ImagePlus className="size-4" /> افزودن تصویر ({faNumber(files.length)}/{faNumber(MAX_FILES)})
        </button>
        {extra}
        <button type="submit" disabled={busy} className="btn-primary mr-auto">
          {busy ? <Loader2 className="size-4 animate-spin" /> : <Send className="size-4 -scale-x-100" />} {submitLabel}
        </button>
      </div>
    </form>
  );
}

export function TicketStatusPill({ className, label }: { className: string; label: string }) {
  return (
    <span className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-medium ring-1 ${className}`}>{label}</span>
  );
}
