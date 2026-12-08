"""Runtime configuration from environment variables or backend/.env.

Copy .env.example to .env and fill it in; real environment variables win.
"""
import os
from pathlib import Path

ENV_FILE = Path(__file__).resolve().parent.parent / ".env"


def _load_env_file() -> None:
    if not ENV_FILE.exists():
        return
    for raw in ENV_FILE.read_text(encoding="utf-8").splitlines():
        line = raw.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        key, value = line.split("=", 1)
        os.environ.setdefault(key.strip(), value.strip().strip('"').strip("'"))


_load_env_file()

SITE_URL = os.environ.get("RETECH_SITE_URL", "http://localhost:3000").rstrip("/")
SHOP_NAME = os.environ.get("RETECH_SHOP_NAME", "لپ‌تاپم")
SHOP_FULL_NAME = os.environ.get("RETECH_SHOP_FULL_NAME", "خدمات لپ‌تاپ احمدی‌پور")
SHOP_WHATSAPP = os.environ.get("RETECH_SHOP_WHATSAPP", "989166180728")
# Where "new ticket / customer replied" notifications go (optional).
ADMIN_EMAIL = os.environ.get("RETECH_ADMIN_EMAIL", "")

SMTP_HOST = os.environ.get("SMTP_HOST", "")
SMTP_PORT = int(os.environ.get("SMTP_PORT", "587"))
SMTP_USER = os.environ.get("SMTP_USER", "")
SMTP_PASSWORD = os.environ.get("SMTP_PASSWORD", "")
SMTP_FROM = os.environ.get("SMTP_FROM", SMTP_USER)
SMTP_ENABLED = bool(SMTP_HOST and SMTP_USER and SMTP_PASSWORD)

# Set to 1 when the site is served over HTTPS so session cookies are Secure.
COOKIE_SECURE = os.environ.get("RETECH_COOKIE_SECURE", "0") == "1"
