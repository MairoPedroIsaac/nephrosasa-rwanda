"""
Django settings for HealthVault Rwanda project.
This file controls all backend configuration.
"""

from pathlib import Path
from datetime import timedelta
import os
from dotenv import load_dotenv
import dj_database_url
from django.core.exceptions import ImproperlyConfigured

from config.database_guard import UnsafeDatabaseError, check_database_url

# Load environment variables from .env file
load_dotenv()

# Build paths inside the project like this: BASE_DIR / 'subdir'.
BASE_DIR = Path(__file__).resolve().parent.parent


# SECURITY WARNING: keep the secret key used in production secret!
# Render sets RENDER=true on the live server, both while building and running
ON_SERVER = os.getenv('RENDER', '').lower() == 'true'

SECRET_KEY = os.getenv('SECRET_KEY', '')
if not SECRET_KEY:
    raise ImproperlyConfigured('SECRET_KEY is missing. Set it in Render, or locally copy backend/.env.example to backend/.env.')
if ON_SERVER and SECRET_KEY.startswith(('django-insecure', 'local-development')):
    raise ImproperlyConfigured('SECRET_KEY in Render is a sample value that is public on GitHub. Generate a new one in Render.')

# Off unless switched on for local work. It can never be on for the live server.
DEBUG = os.getenv('DEBUG', 'False') == 'True' and not ON_SERVER

ALLOWED_HOSTS = os.getenv('ALLOWED_HOSTS', 'localhost,127.0.0.1').split(',')


# Application definition
INSTALLED_APPS = [
    # Django default apps
    'django.contrib.admin',
    'django.contrib.auth',
    'django.contrib.contenttypes',
    'django.contrib.sessions',
    'django.contrib.messages',
    'django.contrib.staticfiles',
    
    # Third-party apps
    'rest_framework',  # Django REST Framework - for building APIs
    'rest_framework_simplejwt',  # JWT authentication
    'corsheaders',  # CORS headers - allows frontend to talk to backend
    
    # Your apps
    'api',  # Main application
    'rest_framework_simplejwt.token_blacklist',
]

MIDDLEWARE = [
    'django.middleware.security.SecurityMiddleware',
    'whitenoise.middleware.WhiteNoiseMiddleware',
    'django.contrib.sessions.middleware.SessionMiddleware',
    'corsheaders.middleware.CorsMiddleware',  # CORS - must be before CommonMiddleware
    'django.middleware.common.CommonMiddleware',
    'django.middleware.csrf.CsrfViewMiddleware',
    'django.contrib.auth.middleware.AuthenticationMiddleware',
    'django.contrib.messages.middleware.MessageMiddleware',
    'django.middleware.clickjacking.XFrameOptionsMiddleware',
]

ROOT_URLCONF = 'config.urls'

TEMPLATES = [
    {
        'BACKEND': 'django.template.backends.django.DjangoTemplates',
        'DIRS': [],
        'APP_DIRS': True,
        'OPTIONS': {
            'context_processors': [
                'django.template.context_processors.debug',
                'django.template.context_processors.request',
                'django.contrib.auth.context_processors.auth',
                'django.contrib.messages.context_processors.messages',
            ],
        },
    },
]

WSGI_APPLICATION = 'config.wsgi.application'


# Database
# https://docs.djangoproject.com/en/4.2/ref/settings/#databases
# Away from the live server, only a database on this computer is allowed,
# so local work can never touch patient data.
_DATABASE_URL = os.getenv('DATABASE_URL') or f'sqlite:///{BASE_DIR}/db.sqlite3'
try:
    check_database_url(_DATABASE_URL, ON_SERVER)
except UnsafeDatabaseError as error:
    raise ImproperlyConfigured(str(error)) from None

DATABASES = {
    'default': dj_database_url.parse(
        _DATABASE_URL,
        conn_max_age=600,
        # SSL for the hosted PostgreSQL database; local databases have no SSL
        ssl_require=ON_SERVER and not _DATABASE_URL.startswith('sqlite'),
    )
}


# Password validation
AUTH_PASSWORD_VALIDATORS = [
    {
        'NAME': 'django.contrib.auth.password_validation.UserAttributeSimilarityValidator',
    },
    {
        'NAME': 'django.contrib.auth.password_validation.MinimumLengthValidator',
    },
    {
        'NAME': 'django.contrib.auth.password_validation.CommonPasswordValidator',
    },
    {
        'NAME': 'django.contrib.auth.password_validation.NumericPasswordValidator',
    },
    {
        'NAME': 'api.validators.NotExposedPasswordValidator',
    },
]


# Internationalization
LANGUAGE_CODE = 'en-us'
TIME_ZONE = 'Africa/Kigali'  # Rwanda timezone
USE_I18N = True
USE_TZ = True


# Static files (CSS, JavaScript, Images)
STATIC_URL = 'static/'
STATIC_ROOT = BASE_DIR / 'staticfiles'
STATICFILES_STORAGE = 'whitenoise.storage.CompressedManifestStaticFilesStorage'

# No media folder: profile photos are kept in the database (api/photos.py)


# Default primary key field type
DEFAULT_AUTO_FIELD = 'django.db.models.BigAutoField'

# Custom user model
AUTH_USER_MODEL = 'api.CustomUser'


# REST Framework settings
REST_FRAMEWORK = {
    'DEFAULT_AUTHENTICATION_CLASSES': (
        'api.authentication.CookieJWTAuthentication',
    ),
    'DEFAULT_PERMISSION_CLASSES': (
        'rest_framework.permissions.IsAuthenticated',
    ),
    'DEFAULT_PAGINATION_CLASS': 'rest_framework.pagination.PageNumberPagination',
    'PAGE_SIZE': 20,
    # Limits per caller. Repeated wrong passwords also lock the account for a while (api/login_limits.py)
    'DEFAULT_THROTTLE_RATES': {
        'login': '20/min',
        'register': '30/hour',
        'password_reset': '20/hour',
        'reset_email': '5/hour',
        'verify_email': '5/hour',
        'share_code': '30/min',
    },
}


# JWT settings
SIMPLE_JWT = {
    'ACCESS_TOKEN_LIFETIME': timedelta(minutes=15),
    'REFRESH_TOKEN_LIFETIME': timedelta(days=7),
    # Tokens stop working as soon as the password changes
    'CHECK_REVOKE_TOKEN': True,
}

AUTHENTICATION_BACKENDS = [
    # The only backend, so nothing gets around the login lock
    'api.backends.EmailOrUsernameModelBackend',
]


# The website calls this API through its own address (see rewrites in frontend/next.config.ts),
# so no other website needs access.
FRONTEND_URL = os.getenv('FRONTEND_URL', '' if ON_SERVER else 'http://localhost:3000').rstrip('/')
if not FRONTEND_URL:
    raise ImproperlyConfigured('FRONTEND_URL is missing in Render. Links in emails need it.')
CORS_ALLOWED_ORIGINS = [FRONTEND_URL]

# Cookies travel only over HTTPS on the live server
SESSION_COOKIE_SECURE = ON_SERVER
CSRF_COOKIE_SECURE = ON_SERVER
if ON_SERVER:
    # Render ends HTTPS in front of the app and says so in this header
    SECURE_PROXY_SSL_HEADER = ('HTTP_X_FORWARDED_PROTO', 'https')
    SECURE_HSTS_SECONDS = 60 * 60 * 24 * 30


# Mobile Money API Settings (you'll add real keys later)
MTN_API_KEY = os.getenv('MTN_API_KEY', '')
MTN_API_SECRET = os.getenv('MTN_API_SECRET', '')
AIRTEL_API_KEY = os.getenv('AIRTEL_API_KEY', '')
AIRTEL_API_SECRET = os.getenv('AIRTEL_API_SECRET', '')

# Share links last this long and open only for a logged-in, verified doctor.
# Off on the live server until the new version has been checked there.
# RECORD_SHARING_ENABLED in Render, True or False, overrides this at once.
RECORD_SHARING_ENABLED = os.getenv('RECORD_SHARING_ENABLED', 'False' if ON_SERVER else 'True') == 'True'
SHARE_LINK_LIFETIME = timedelta(hours=24)

# Saved with each new account. Change it whenever the privacy policy changes.
PRIVACY_POLICY_VERSION = '2026-12-29'

# Email (SendGrid)
SENDGRID_API_KEY = os.getenv('SENDGRID_API_KEY', '')
if ON_SERVER and not SENDGRID_API_KEY:
    raise ImproperlyConfigured('SENDGRID_API_KEY is missing in Render. Password resets need it.')
EMAIL_FROM_ADDRESS = os.getenv('EMAIL_FROM_ADDRESS', 'isaacmairopedro@gmail.com')
EMAIL_IN_BACKGROUND = True
