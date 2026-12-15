from django.contrib import admin
from .models import Announcement, BusService, BusStop, FareInfo, ServiceStopTiming


@admin.register(BusService)
class BusServiceAdmin(admin.ModelAdmin):
    list_display = ("service_id", "service_name", "route")
    search_fields = ("service_id", "service_name", "route")
    list_filter = ("route",)


@admin.register(BusStop)
class BusStopAdmin(admin.ModelAdmin):
    list_display = ("stop_id", "stop_name", "latitude", "longitude")
    search_fields = ("stop_id", "stop_name")


@admin.register(ServiceStopTiming)
class ServiceStopTimingAdmin(admin.ModelAdmin):
    list_display = (
        "service_stop_key",
        "service",
        "stop",
        "stop_sequence",
        "arrival_time",
        "departure_time",
    )
    list_filter = ("stop", "service__route")
    search_fields = ("service_stop_key", "service__service_id", "service__service_name", "stop__stop_name")
    ordering = ("service", "stop_sequence")


@admin.register(FareInfo)
class FareInfoAdmin(admin.ModelAdmin):
    list_display = ("service", "source_stop", "destination_stop", "amount", "fare_type", "source_note", "updated_at")
    list_filter = ("fare_type", "service__route")
    search_fields = ("service__service_id", "service__service_name", "source_stop__stop_name", "destination_stop__stop_name")
    autocomplete_fields = ("service", "source_stop", "destination_stop")


@admin.register(Announcement)
class AnnouncementAdmin(admin.ModelAdmin):
    list_display = (
        "title", "announcement_type", "service", "stop", "published_at", "expires_at", "is_published", "created_by"
    )
    list_filter = ("announcement_type", "is_published", "published_at")
    search_fields = ("title", "description", "service__service_id", "service__service_name", "stop__stop_name")
    autocomplete_fields = ("service", "stop")
    readonly_fields = ("created_by", "updated_by", "created_at", "updated_at")
    fieldsets = (
        (None, {"fields": ("title", "description", "announcement_type", "service", "stop")}),
        ("Publication", {"fields": ("is_published", "published_at", "expires_at")}),
        ("Audit", {"fields": ("created_by", "updated_by", "created_at", "updated_at"), "classes": ("collapse",)}),
    )
    ordering = ("-published_at", "-created_at")

    def save_model(self, request, obj, form, change):
        if not change:
            obj.created_by = request.user
        obj.updated_by = request.user
        super().save_model(request, obj, form, change)
