from rest_framework.throttling import SimpleRateThrottle


class ResetEmailThrottle(SimpleRateThrottle):
    """Limits reset emails to one address, wherever the requests come from."""
    scope = 'reset_email'

    def get_cache_key(self, request, view):
        email = str(request.data.get('email') or '').strip().lower()
        return self.cache_format % {'scope': self.scope, 'ident': email.encode().hex()[:200]} if email else None
