<div align="center">

# Laptopam — لپ‌تاپم

**خدمات لپ‌تاپ احمدی‌پور** (Ahmadipour Laptop Services)

**An e-commerce platform for refurbished laptops & accessories, where every laptop has a public "passport":
battery health, a 12-step test report, cosmetic grade and its own photos.**

[![CI](https://github.com/Mehdi-Amiriii/laptopam-store/actions/workflows/ci.yml/badge.svg)](https://github.com/Mehdi-Amiriii/laptopam-store/actions/workflows/ci.yml)
![Next.js](https://img.shields.io/badge/Next.js-16-000000?logo=nextdotjs&logoColor=white)
![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind-4-06B6D4?logo=tailwindcss&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-009688?logo=fastapi&logoColor=white)
![SQLite](https://img.shields.io/badge/SQLite-003B57?logo=sqlite&logoColor=white)
![License](https://img.shields.io/badge/License-MIT-green.svg)

*The storefront is Persian (right-to-left). A short فارسی summary is at the bottom.*

<img src="docs/screenshots/home.webp" alt="Home page" width="900"/>

</div>

---

## Why

Buying a used laptop is mostly a trust problem: *Is the battery OK? Are the photos of this exact unit? What if it breaks?*
Laptopam treats every device as a unique unit with its own page — the **laptop passport** — and builds the whole shop around that.

## Features

### Storefront
- **Laptop passport** — photo gallery, battery-health gauge and charge cycles, 12-step test report, cosmetic grade A/B/C,
  plain-language "what is it good for?" scores (office, programming, design, CAD, gaming), full specs, and a QR code that is stuck on the real device.
- **Upgrade at checkout** — add RAM / swap the SSD on the product page; compatible accessories with a bundle discount.
- **Laptop finder** — a 3-step quiz (usage, budget, priorities) that ranks the *live* stock with a match score and reasons.
- **Compare** up to 3 laptops side by side with the best value in each row highlighted.
- Catalogue filters (brand, grade, RAM, price, sort, text search), global search, accessory pages, trade-in price estimator,
  "reserve for 24 h and test in store".
- **Cart & checkout** — slide-over cart, server-side pricing, coupon codes, free-shipping threshold,
  courier / post / in-store pickup, online payment / card-to-card / cash on delivery, order tracking with a status timeline.
- **Customer accounts** — sign up with username + email + password, email verification and password reset over SMTP (Gmail),
  saved addresses, order history, auto-filled checkout. Order emails on every status change.
- **Support tickets** — logged-in customers open tickets (category, optional linked order, up to 3 screenshots),
  chat-style thread, unread badges, email notification on every reply; close / reopen.
- **Contact everywhere** — floating WhatsApp / Telegram / phone / ticket button, "ask about this device" on WhatsApp
  with a pre-filled message, order follow-up on WhatsApp, copyable Iran Post tracking code with a link to tracking.post.ir.
- SEO: per-product metadata, schema.org `Product` / `FAQPage` JSON-LD, `sitemap.xml`, `robots.txt`.

### Admin panel (`/admin`)
- Sales dashboard (monthly revenue, 14-day chart, items needing action, low stock)
- Orders: status workflow, shipment tracking code, internal notes, cancel → items automatically back in stock
- Laptops: full passport editor, test checklist, multi-image upload with automatic WebP compression and reordering
- **Tickets**: waiting / answered / closed queues, search, quick replies, image attachments, "reply & close",
  sidebar badge and optional email alert to the shop owner (`RETECH_ADMIN_EMAIL`)
- Accessories, coupons, customers, in-store reservations, trade-in requests and contact messages

### Engineering
- Every price, discount and stock check is recomputed on the server; a laptop can only be sold once (atomic claim).
- Unpaid orders auto-cancel after 2 h and release their stock.
- Passwords hashed with scrypt, HttpOnly session cookies, login rate limiting, no account enumeration on password reset.
- In-place SQLite schema migrations (real data is never wiped).
- Next.js 16 App Router with Cache Components / Partial Prerendering, streaming skeletons, fully responsive.

## Screenshots

| Laptop passport | Test report & battery |
|---|---|
| ![](docs/screenshots/passport.webp) | ![](docs/screenshots/passport-report.webp) |

| Laptop finder | Compare |
|---|---|
| ![](docs/screenshots/finder.webp) | ![](docs/screenshots/compare.webp) |

| Cart with bundle discount & coupon | Checkout |
|---|---|
| ![](docs/screenshots/cart.webp) | ![](docs/screenshots/checkout.webp) |

| Admin dashboard | Admin — laptop editor |
|---|---|
| ![](docs/screenshots/admin-dashboard.webp) | ![](docs/screenshots/admin-laptop-editor.webp) |

| Support ticket (customer) | Tickets (admin) |
|---|---|
| ![](docs/screenshots/support.webp) | ![](docs/screenshots/admin-tickets.webp) |

| Customer account | Transactional email | Mobile |
|---|---|---|
| ![](docs/screenshots/account.webp) | ![](docs/screenshots/email.webp) | <img src="docs/screenshots/mobile.webp" width="220"/> |

## Architecture

```
Browser ──► Next.js (frontend/, port 3000) ──/api/*, /uploads/*──► FastAPI (backend/, port 8000) ──► SQLite + uploads/
             Server Components fetch the API directly; the browser only talks to Next.js (rewrites).
```

| Part | Stack | Path |
|---|---|---|
| Storefront & admin UI | Next.js 16, React 19, TypeScript, Tailwind CSS 4, lucide icons, Vazirmatn font | `frontend/` |
| API | FastAPI, Pydantic, SQLite, Pillow (image processing), smtplib | `backend/app/` |

Backend modules: `catalog.py` (catalogue, search, finder, reservations), `pricing.py` (server-side cart pricing),
`orders.py` (checkout, tracking, payment), `auth.py` (accounts), `tickets.py` (support tickets), `admin.py`, `mailer.py`, `db.py` (schema + migrations).

## Quick start

Requirements: Python 3.12+, Node.js 20.9+.

```bash
git clone https://github.com/Mehdi-Amiriii/laptopam-store.git
cd laptopam-store

# backend
cd backend
python -m venv .venv
.venv\Scripts\activate            # Linux/macOS: source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000

# frontend (second terminal)
cd frontend
npm install
npm run dev
```

On Windows you can simply double-click **`start.bat`** (sets everything up and opens the browser).

| URL | |
|---|---|
| http://localhost:3000 | storefront (seeded with sample data on first run) |
| http://localhost:3000/admin | admin panel — default password `admin1234` (**change it**) |
| http://localhost:8000/docs | interactive API docs |

## Configuration

Copy `backend/.env.example` to `backend/.env`:

| Variable | Purpose |
|---|---|
| `RETECH_ADMIN_PASSWORD` | admin panel password |
| `RETECH_SITE_URL` | public URL used in email links |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`, `SMTP_FROM` | outgoing email (for Gmail use an [App Password](https://myaccount.google.com/apppasswords)) |
| `RETECH_COOKIE_SECURE` | `1` when served over HTTPS |
| `RETECH_ADMIN_EMAIL` | optional — gets an email for each new ticket / customer reply |
| `RETECH_SHOP_NAME`, `RETECH_SHOP_FULL_NAME`, `RETECH_SHOP_WHATSAPP` | shop identity used in emails |

Shop name, phone, WhatsApp, Telegram, Instagram, hours and (once known) address live in `frontend/src/lib/brand.ts`.

Without SMTP settings, emails are written to `backend/data/outbox/*.html`, so every flow can be tested locally.
Frontend: `API_URL` (backend address, default `http://127.0.0.1:8000`) and `NEXT_PUBLIC_SITE_URL`.

## Tests

```bash
cd backend && pip install -r requirements-dev.txt
python smoke_test.py      # catalogue, cart pricing, coupons, orders, payments, stock, admin, uploads
python test_accounts.py   # register, verify, login rate-limit, reset, profile, addresses, migrations
python test_tickets.py    # tickets: create, attachments, permissions, admin reply, unread, close/reopen, limits
cd ../frontend && npm run build   # includes type checking
```

All of them run in GitHub Actions on every push.

## Roadmap

- [ ] Real payment gateway (Zarinpal / Zibal) — the current `/payment` page is a test gateway
- [ ] Product reviews & ratings, wishlist, back-in-stock email alerts
- [ ] Torob / Emalls product feed
- [ ] Deployment guide (Nginx, HTTPS, backups), PostgreSQL option

---

<div dir="rtl">

## خلاصه‌ی فارسی

**لپ‌تاپم (خدمات لپ‌تاپ احمدی‌پور)** یک فروشگاه اینترنتی برای لپ‌تاپ استوک و لوازم جانبی است که هر دستگاه در آن یک «شناسنامه» دارد:
درصد سلامت باتری، گزارش تست ۱۲ مرحله‌ای، گرید ظاهری و عکس‌های واقعی همان دستگاه.
امکانات: لپ‌تاپ‌یاب، مقایسه، ارتقای رم و SSD هنگام خرید، سبد خرید و تسویه‌حساب با کد تخفیف و روش‌های مختلف ارسال و پرداخت،
پیگیری سفارش با کد رهگیری پست، حساب کاربری با تأیید ایمیل، **تیکت پشتیبانی** با پیوست تصویر،
دکمه‌ی ارتباط سریع واتساپ/تلگرام، و پنل مدیریت کامل برای سفارش‌ها، محصولات، عکس‌ها، کدهای تخفیف، تیکت‌ها و مشتریان.

ارتباط: [واتساپ](https://wa.me/989166180728) · [تلگرام](https://t.me/laptopam) · [اینستاگرام](https://www.instagram.com/ahmadiamin405)

</div>

## License

[MIT](LICENSE) © Mehdi Amiri. Vazirmatn font: SIL Open Font License (`frontend/src/app/fonts/`).
