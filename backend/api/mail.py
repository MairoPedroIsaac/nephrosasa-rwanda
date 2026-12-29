"""Sends email through SendGrid without holding up the request."""
import logging
import threading

import requests
from django.conf import settings
from django.utils.html import escape

logger = logging.getLogger(__name__)

SENDGRID_URL = 'https://api.sendgrid.com/v3/mail/send'


def _post(to, subject, html):
    try:
        response = requests.post(
            SENDGRID_URL,
            json={
                'personalizations': [{'to': [{'email': to}], 'subject': subject}],
                'from': {'email': settings.EMAIL_FROM_ADDRESS, 'name': 'NephroSasa Rwanda'},
                'content': [{'type': 'text/html', 'value': html}],
            },
            headers={'Authorization': f'Bearer {settings.SENDGRID_API_KEY}'},
            timeout=10,
        )
        if response.status_code >= 400:
            # The body can repeat the address or the message, so only the status is logged
            logger.error('Email not sent: SendGrid answered %s', response.status_code)
    except requests.RequestException as error:
        logger.error('Email not sent: %s', type(error).__name__)


def send_email(to, subject, title, paragraphs, button=None):
    """
    Send one email. All text is escaped here, so callers pass plain text only.
    button is an optional (label, url) pair.
    """
    if not settings.SENDGRID_API_KEY:
        return
    body = ''.join(f'<p style="font-size: 16px; line-height: 1.5;">{escape(text)}</p>' for text in paragraphs)
    if button:
        label, url = button
        body += (
            f'<p style="margin: 28px 0;"><a href="{escape(url)}" style="background: #3B82F6; color: #fff; padding: 14px 22px; '
            f'border-radius: 999px; text-decoration: none; font-weight: bold;">{escape(label)}</a></p>'
        )
    html = (
        '<div style="font-family: Arial, sans-serif; color: #0F172A; max-width: 560px; margin: 0 auto; padding: 24px;">'
        f'<h2 style="color: #0D1F45;">{escape(title)}</h2>{body}'
        '<p style="font-size: 14px; color: #64748B;">NephroSasa Rwanda</p></div>'
    )
    if settings.EMAIL_IN_BACKGROUND:
        threading.Thread(target=_post, args=(to, subject, html), daemon=True).start()
    else:
        _post(to, subject, html)
