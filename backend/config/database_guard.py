"""
Keeps local work away from the production database.

Only the Render server may use a remote database. Anywhere else, the app,
migrations, tests and scripts all refuse to start unless DATABASE_URL points
to a database on this computer.
"""
from urllib.parse import urlsplit

LOCAL_HOSTS = {'localhost', '127.0.0.1', '::1'}


class UnsafeDatabaseError(RuntimeError):
    """Raised when a computer other than the server points at a remote database."""


def is_local_database(url):
    parts = urlsplit(url)
    if parts.scheme == 'sqlite':
        return True
    # A host given in the query string (?host=...) overrides the one in the address
    if 'host' in parts.query.lower():
        return False
    return (parts.hostname or '') in LOCAL_HOSTS


def check_database_url(url, on_server):
    """Return the URL if it is safe to use here. Never includes the URL in the error."""
    if on_server or is_local_database(url):
        return url
    raise UnsafeDatabaseError(
        'Stopped: DATABASE_URL points to a remote database, and only the live server may use one. '
        'In backend/.env set DATABASE_URL=sqlite:///db.sqlite3 (see backend/.env.example).'
    )
