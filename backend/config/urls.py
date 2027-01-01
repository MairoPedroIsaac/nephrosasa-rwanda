"""
Main URL configuration for HealthVault Rwanda.
This file routes URLs to the correct views.
"""

from django.contrib import admin
from django.urls import path, include

urlpatterns = [
    # Django admin panel (for managing data)
    path('admin/', admin.site.urls),
    
    # API endpoints (all start with /api/)
    path('api/', include('api.urls')),
]
