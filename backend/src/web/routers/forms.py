from __future__ import annotations

import smtplib
from email.message import EmailMessage

import anyio
import structlog
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, ConfigDict, EmailStr, Field

from src.web.dependencies import SettingsDep

log = structlog.get_logger()
router = APIRouter(prefix="/forms", tags=["forms"])


class ContactRequest(BaseModel):
    model_config = ConfigDict(populate_by_name=True)
    name: str = Field(default="", max_length=200)
    email: EmailStr
    message: str = Field(default="", max_length=20_000)
    gotcha: str = Field(default="", max_length=200, alias="_gotcha")


class NewsletterRequest(BaseModel):
    model_config = ConfigDict(populate_by_name=True)
    email: EmailStr
    regulation_updates: bool = True
    gotcha: str = Field(default="", max_length=200, alias="_gotcha")


def _send_email_smtp(
    *,
    host: str,
    port: int,
    username: str,
    password: str,
    from_email: str,
    to_email: str,
    subject: str,
    text: str,
) -> None:
    msg = EmailMessage()
    msg["From"] = from_email
    msg["To"] = to_email
    msg["Subject"] = subject
    msg.set_content(text)

    with smtplib.SMTP(host, port, timeout=20) as smtp:
        smtp.ehlo()
        smtp.starttls()
        smtp.ehlo()
        if username and password:
            smtp.login(username, password)
        smtp.send_message(msg)


@router.post("/contact")
async def submit_contact(body: ContactRequest, settings: SettingsDep) -> dict[str, str]:
    if body.gotcha.strip():
        # honeypot tripped: pretend success, do nothing
        return {"status": "ok"}

    if not settings.smtp_host or not settings.smtp_from_email or not settings.contact_to_email:
        log.warning("contact_smtp_not_configured")
        raise HTTPException(status_code=503, detail="Email is not configured")

    subject = f"Oceanic DC Governance contact — {body.name or 'Visitor'}"
    text = "\n".join(
        [
            f"Name: {body.name}",
            f"Email: {body.email}",
            "",
            body.message.strip(),
        ]
    ).strip()

    try:
        await anyio.to_thread.run_sync(
            _send_email_smtp,
            host=settings.smtp_host,
            port=settings.smtp_port,
            username=settings.smtp_username,
            password=settings.smtp_password,
            from_email=settings.smtp_from_email,
            to_email=settings.contact_to_email,
            subject=subject,
            text=text,
        )
    except Exception as exc:  # noqa: BLE001
        log.exception("contact_send_failed", error=str(exc))
        raise HTTPException(status_code=502, detail="Email send failed") from exc

    return {"status": "ok"}


@router.post("/newsletter")
async def submit_newsletter(body: NewsletterRequest, settings: SettingsDep) -> dict[str, str]:
    if body.gotcha.strip():
        return {"status": "ok"}

    if not settings.smtp_host or not settings.smtp_from_email or not settings.newsletter_to_email:
        log.warning("newsletter_smtp_not_configured")
        raise HTTPException(status_code=503, detail="Email is not configured")

    subject = "Oceanic DC Governance newsletter signup"
    text = "\n".join(
        [
            f"Email: {body.email}",
            f"Regulation updates: {'yes' if body.regulation_updates else 'no'}",
        ]
    )

    try:
        await anyio.to_thread.run_sync(
            _send_email_smtp,
            host=settings.smtp_host,
            port=settings.smtp_port,
            username=settings.smtp_username,
            password=settings.smtp_password,
            from_email=settings.smtp_from_email,
            to_email=settings.newsletter_to_email,
            subject=subject,
            text=text,
        )
    except Exception as exc:  # noqa: BLE001
        log.exception("newsletter_send_failed", error=str(exc))
        raise HTTPException(status_code=502, detail="Email send failed") from exc

    return {"status": "ok"}

