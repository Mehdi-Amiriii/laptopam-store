"""Transactional email over SMTP (e.g. Gmail with an App Password).

Without SMTP settings the messages are written to data/outbox/*.html instead,
so every flow (verification, password reset, order emails) can be tested
locally by opening those files.
"""
import logging
import smtplib
import ssl
from datetime import datetime
from email.headerregistry import Address
from email.message import EmailMessage
from html import escape

from . import settings
from .db import DATA_DIR

log = logging.getLogger("laptopam.mail")
OUTBOX = DATA_DIR / "outbox"


def _layout(title: str, body_html: str, button: tuple[str, str] | None = None) -> str:
    button_html = ""
    if button:
        label, url = button
        button_html = (
            f'<p style="margin:28px 0;text-align:center"><a href="{escape(url)}" '
            'style="background:#6c63ff;background-image:linear-gradient(120deg,#6c63ff,#3ea1ff);color:#fff;'
            'padding:14px 28px;border-radius:12px;text-decoration:none;font-weight:bold;display:inline-block">'
            f"{escape(label)}</a></p>"
            f'<p style="font-size:12px;color:#8995b3;direction:ltr;text-align:left;word-break:break-all">{escape(url)}</p>'
        )
    return f"""<!doctype html>
<html lang="fa" dir="rtl"><body style="margin:0;background:#f2f4fa;font-family:Vazirmatn,Tahoma,Arial,sans-serif">
<table width="100%" cellpadding="0" cellspacing="0" style="padding:32px 12px"><tr><td align="center">
<table width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#fff;border-radius:20px;overflow:hidden">
<tr><td style="background:#0a0f1d;padding:22px 28px;color:#fff;font-size:20px;font-weight:bold">{escape(settings.SHOP_NAME)}
<div style="font-size:12px;font-weight:normal;color:#8995b3;margin-top:4px">{escape(settings.SHOP_FULL_NAME)}</div></td></tr>
<tr><td style="padding:28px;color:#18203a;font-size:15px;line-height:2;text-align:right">
<h1 style="font-size:20px;margin:0 0 12px">{escape(title)}</h1>
{body_html}{button_html}
</td></tr>
<tr><td style="padding:18px 28px;background:#f7f8fc;color:#8995b3;font-size:12px;text-align:right">
این ایمیل به‌صورت خودکار از {escape(settings.SHOP_FULL_NAME)} ارسال شده است.
<br>واتساپ پشتیبانی: <a href="https://wa.me/{settings.SHOP_WHATSAPP}" style="color:#6c63ff">0{settings.SHOP_WHATSAPP[2:]}</a>
</td></tr></table></td></tr></table></body></html>"""


def send(to: str, subject: str, title: str, body_html: str, button: tuple[str, str] | None = None) -> None:
    """Send (or, without SMTP config, save) one email. Never raises."""
    html = _layout(title, body_html, button)
    if not settings.SMTP_ENABLED:
        OUTBOX.mkdir(parents=True, exist_ok=True)
        safe_to = "".join(c if c.isalnum() else "_" for c in to)
        path = OUTBOX / f"{datetime.now():%Y%m%d-%H%M%S-%f}_{safe_to}.html"
        path.write_text(f"<!-- To: {to} | Subject: {subject} -->\n{html}", encoding="utf-8")
        log.warning("SMTP not configured - email saved to %s", path)
        return

    message = EmailMessage()
    message["Subject"] = subject
    message["From"] = Address(settings.SHOP_NAME, addr_spec=settings.SMTP_FROM)
    message["To"] = to
    message.set_content(f"{title}\n\n{button[1] if button else ''}")
    message.add_alternative(html, subtype="html")
    try:
        if settings.SMTP_PORT == 465:
            with smtplib.SMTP_SSL(settings.SMTP_HOST, settings.SMTP_PORT, context=ssl.create_default_context(), timeout=20) as smtp:
                smtp.login(settings.SMTP_USER, settings.SMTP_PASSWORD)
                smtp.send_message(message)
        else:
            with smtplib.SMTP(settings.SMTP_HOST, settings.SMTP_PORT, timeout=20) as smtp:
                smtp.starttls(context=ssl.create_default_context())
                smtp.login(settings.SMTP_USER, settings.SMTP_PASSWORD)
                smtp.send_message(message)
    except Exception:  # noqa: BLE001 - email failures must not break checkout
        log.exception("Failed to send email to %s", to)


# ---------------------------------------------------------------- templates
def verification_email(to: str, name: str, token: str) -> None:
    send(to, f"تأیید ایمیل — {settings.SHOP_NAME}", f"سلام {name}، خوش آمدید!",
         "<p>برای فعال‌سازی حساب کاربری‌تان، ایمیل خود را تأیید کنید. این لینک تا ۴۸ ساعت معتبر است.</p>",
         ("تأیید ایمیل", f"{settings.SITE_URL}/account/verify?token={token}"))


def reset_email(to: str, name: str, token: str) -> None:
    send(to, f"بازیابی رمز عبور — {settings.SHOP_NAME}", "بازیابی رمز عبور",
         f"<p>{escape(name)} عزیز، درخواست تغییر رمز عبور برای حساب شما ثبت شد. این لینک تا ۱ ساعت معتبر است.</p>"
         "<p>اگر این درخواست را شما نداده‌اید، این ایمیل را نادیده بگیرید.</p>",
         ("تعیین رمز جدید", f"{settings.SITE_URL}/account/reset?token={token}"))


def _items_table(order: dict) -> str:
    rows = "".join(
        f'<tr><td style="padding:6px 0">{escape(i["title"])}'
        f'{" × " + str(i["qty"]) if i["qty"] > 1 else ""}</td>'
        f'<td style="padding:6px 0;text-align:left;white-space:nowrap">{i["line_total"]:,} تومان</td></tr>'
        for i in order["items"]
    )
    return (f'<table width="100%" style="border-top:1px solid #e3e7f0;margin-top:12px;font-size:14px">{rows}'
            f'<tr><td style="padding-top:10px;font-weight:bold">مبلغ کل</td>'
            f'<td style="padding-top:10px;text-align:left;font-weight:bold">{order["total"]:,} تومان</td></tr></table>')


def order_email(order: dict, headline: str, note: str = "") -> None:
    if not order.get("email"):
        return
    body = (f"<p>{escape(order['customer_name'])} عزیز، {escape(headline)}</p>"
            f"<p>کد سفارش: <b style=\"direction:ltr\">{escape(order['code'])}</b><br>"
            f"وضعیت: <b>{escape(order['status_label'])}</b></p>")
    if note:
        body += f"<p style=\"background:#f1f0ff;padding:12px;border-radius:10px\">{escape(note)}</p>"
    card = order.get("card_to_card")
    if card and order["status"] in ("pending_payment", "payment_failed"):
        body += (f'<p style="background:#fff7e6;padding:12px;border-radius:10px">لطفاً مبلغ <b>{order["total"]:,} تومان</b> '
                 f'را به کارت <b style="direction:ltr;display:inline-block">{escape(card["number"])}</b> '
                 f'به نام {escape(card["owner"])} ({escape(card["bank"])}) واریز کنید و شماره‌ی پیگیری را در صفحه‌ی سفارش ثبت کنید. '
                 'سفارش‌های پرداخت‌نشده پس از ۲ ساعت لغو می‌شوند.</p>')
    if order.get("tracking_code"):
        body += f"<p>کد رهگیری مرسوله: <b style=\"direction:ltr\">{escape(order['tracking_code'])}</b></p>"
    body += _items_table(order)
    send(order["email"], f"سفارش {order['code']} — {order['status_label']}", headline, body,
         ("مشاهده‌ی سفارش", f"{settings.SITE_URL}/order/{order['code']}?phone={order['phone']}"))


TICKET_STATUS = {"open": "باز", "answered": "پاسخ داده شد", "customer_reply": "پاسخ مشتری", "closed": "بسته"}


def ticket_reply_email(to: str, name: str, code: str, subject: str, reply: str) -> None:
    send(to, f"پاسخ پشتیبانی به تیکت {code}", "پاسخ جدید پشتیبانی",
         f"<p>{escape(name)} عزیز، به تیکت «{escape(subject)}» پاسخ داده شد:</p>"
         f"<p style=\"background:#f1f0ff;padding:14px;border-radius:12px;white-space:pre-line\">{escape(reply[:1500])}</p>",
         ("مشاهده و پاسخ", f"{settings.SITE_URL}/support/{code}"))


def ticket_admin_email(code: str, subject: str, username: str, body: str, is_new: bool) -> None:
    if not settings.ADMIN_EMAIL:
        return
    title = "تیکت جدید" if is_new else "پاسخ جدید مشتری"
    send(settings.ADMIN_EMAIL, f"{title}: {code} — {subject}", f"{title} از {username}",
         f"<p><b>{escape(subject)}</b></p><p style=\"white-space:pre-line\">{escape(body[:1500])}</p>",
         ("پاسخ در پنل مدیریت", f"{settings.SITE_URL}/admin/tickets/{code}"))
