from __future__ import annotations

from django.conf import settings
from rest_framework.authentication import BaseAuthentication, get_authorization_header
from rest_framework.exceptions import AuthenticationFailed

from .jwt import JWTError, decode_jwt
from .models import RevokedToken, User
from .buddies import ensure_buddy_profile


class JWTAuthentication(BaseAuthentication):
    """
    Lightweight HS256 JWT auth (no external deps).
    Uses: Authorization: Bearer <jwt>
    """

    keyword = b"bearer"

    def authenticate(self, request):
        raw = get_authorization_header(request)
        if not raw:
            return None

        parts = raw.split()
        if len(parts) == 0:
            return None

        if parts[0].lower() != self.keyword:
            return None

        if len(parts) != 2:
            raise AuthenticationFailed("Invalid Authorization header.")

        token = parts[1].decode("utf-8", errors="ignore")
        try:
            payload = decode_jwt(token, secret=settings.SECRET_KEY)
        except JWTError as e:
            raise AuthenticationFailed(str(e)) from e

        user_id = payload.get("user_id") or payload.get("sub")
        try:
            user_id_int = int(user_id)
        except Exception as e:
            raise AuthenticationFailed("Invalid user_id in token.") from e

        user = User.objects.filter(pk=user_id_int).first()
        if not user:
            raise AuthenticationFailed("User not found.")
        if not user.is_active:
            raise AuthenticationFailed("User is inactive.")

        jti = payload.get("jti")
        if jti and RevokedToken.objects.filter(jti=jti).exists():
            raise AuthenticationFailed("Token revoked.")

        ensure_buddy_profile(user)
        return (user, payload)
