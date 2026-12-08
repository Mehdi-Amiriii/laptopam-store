"""Laptopam (خدمات لپ‌تاپ احمدی‌پور) shop API (FastAPI).

Run (dev):  .venv\\Scripts\\python -m uvicorn app.main:app --reload --port 8000
Docs:       http://127.0.0.1:8000/docs
"""
from fastapi import FastAPI
from fastapi.staticfiles import StaticFiles

from . import admin, auth, catalog, orders, tickets
from .db import DB_PATH, SCHEMA_VERSION, UPLOAD_DIR, init_db, schema_version

app = FastAPI(title="Laptopam Shop API", version="0.3.0")


def prepare_database() -> None:
    version = schema_version()
    if version < 2:
        # Fresh install, or the very first prototype schema: create with sample data.
        from .seed import seed
        if DB_PATH.exists():
            DB_PATH.unlink()
        seed(reset=False)
    else:
        # Real shop data from here on: migrate in place, never wipe.
        init_db()


prepare_database()
UPLOAD_DIR.mkdir(parents=True, exist_ok=True)

app.include_router(catalog.router)
app.include_router(orders.router)
app.include_router(admin.router)
app.include_router(auth.router)
app.include_router(tickets.router)
app.mount("/uploads", StaticFiles(directory=UPLOAD_DIR), name="uploads")
