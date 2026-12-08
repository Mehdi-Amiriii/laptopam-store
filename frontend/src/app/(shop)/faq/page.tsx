import type { Metadata } from "next";
import Link from "next/link";
import { ChevronDown } from "lucide-react";

export const metadata: Metadata = { title: "سؤالات متداول", description: "پاسخ سؤالات رایج درباره‌ی خرید لپ‌تاپ استوک، گارانتی، ارسال و پرداخت در لپ‌تاپم." };

const GROUPS = [
  {
    title: "درباره‌ی لپ‌تاپ‌های استوک",
    items: [
      ["لپ‌تاپ استوک یعنی چه؟", "لپ‌تاپ‌هایی که قبلاً معمولاً در شرکت‌های اروپایی و آمریکایی استفاده شده‌اند و پس از پایان دوره‌ی اجاره یا تعویض تجهیزات، بازبینی و دوباره به بازار عرضه می‌شوند. این دستگاه‌ها معمولاً از سری‌های بیزینسی با کیفیت ساخت بالا هستند."],
      ["گرید A، B و C چه فرقی دارند؟", "گرید فقط وضعیت ظاهری را نشان می‌دهد و همه‌ی دستگاه‌ها از نظر عملکرد سالم‌اند. A یعنی در حد نو، B یعنی خط و خش ریز و سطحی، و C یعنی آثار استفاده‌ی واضح روی بدنه."],
      ["سلامت باتری چطور اندازه‌گیری می‌شود؟", "ظرفیت فعلی باتری با ظرفیت کارخانه مقایسه می‌شود و به درصد گزارش می‌شود. باتری بالای ۸۰٪ سالم است و نیاز به تعویض ندارد."],
      ["عکس‌های سایت مال همان دستگاه است؟", "بله. هر لپ‌تاپ شماره سریال و صفحه‌ی اختصاصی خودش را دارد و عکس‌ها از همان دستگاه گرفته می‌شود."],
    ],
  },
  {
    title: "خرید، پرداخت و ارسال",
    items: [
      ["چه روش‌های پرداختی دارید؟", "فقط پرداخت اینترنتی از درگاه امن بانکی، با همه‌ی کارت‌های عضو شتاب. سفارش بلافاصله بعد از پرداخت موفق آماده‌سازی می‌شود."],
      ["ارسال چقدر طول می‌کشد؟", "پیک درون‌شهری همان روز یا روز بعد، و پست پیشتاز به سایر شهرها ۲ تا ۴ روز کاری؛ کد رهگیری پستی در صفحه‌ی سفارش و ایمیل برایتان ارسال می‌شود. خرید بالای ۴۰ میلیون تومان ارسال رایگان دارد."],
      ["می‌توانم قبل از خرید، دستگاه را ببینم؟", "بله. در صفحه‌ی هر لپ‌تاپ گزینه‌ی «رزرو و تست حضوری» را بزنید تا دستگاه ۲۴ ساعت برایتان نگه داشته شود."],
      ["ارتقای رم و SSD چطور انجام می‌شود؟", "اگر هنگام خرید ارتقا را انتخاب کنید، قطعه قبل از ارسال توسط تکنسین ما نصب و تست می‌شود؛ هزینه‌ی نصب رایگان است."],
    ],
  },
  {
    title: "گارانتی و بازگشت",
    items: [
      ["گارانتی چه چیزهایی را پوشش می‌دهد؟", "تمام ایرادهای سخت‌افزاری که در اثر استفاده‌ی عادی پیش بیاید، به جز ضربه، شکستگی، نفوذ مایعات و باتری (باتری ۱ ماه گارانتی دارد)."],
      ["اگر دستگاه با شناسنامه‌اش فرق داشت؟", "اگر دستگاه تحویلی با مشخصات، گرید یا گزارش تست شناسنامه‌اش مغایرت داشته باشد یا ایراد فنی پنهان داشته باشد، تعویض می‌شود یا مبلغ کامل بازگردانده می‌شود. برای اطمینان بیشتر می‌توانید قبل از خرید، دستگاه را حضوری تست کنید."],
    ],
  },
];

export default function FaqPage() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: GROUPS.flatMap((g) => g.items.map(([q, a]) => ({
      "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a },
    }))),
  };
  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <h1 className="text-3xl font-bold text-ink-950">سؤالات متداول</h1>
      <div className="mt-10 space-y-10">
        {GROUPS.map((group) => (
          <section key={group.title}>
            <h2 className="mb-4 text-lg font-bold text-brand-600">{group.title}</h2>
            <div className="space-y-3">
              {group.items.map(([question, answer]) => (
                <details key={question} className="card group p-5 [&_summary::-webkit-details-marker]:hidden">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-medium text-ink-950">
                    {question}
                    <ChevronDown className="size-5 shrink-0 text-slate-400 transition group-open:rotate-180" />
                  </summary>
                  <p className="mt-3 text-sm leading-7 text-slate-600">{answer}</p>
                </details>
              ))}
            </div>
          </section>
        ))}
      </div>
      <p className="mt-12 text-center text-sm text-slate-500">
        جواب سؤالتان را پیدا نکردید؟ <Link href="/contact" className="font-medium text-brand-600">با ما تماس بگیرید</Link>
      </p>
    </div>
  );
}
