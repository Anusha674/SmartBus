from django.http import JsonResponse
from django.views.decorators.http import require_GET, require_POST

from .models import BusService, FavoriteRoute, ServiceStopTiming
from .views import _canonical_stop_name, _time


def _json_favorite(favorite, timing_by_key):
    source_timing = timing_by_key.get((favorite.service_id, favorite.source_stop_id))
    destination_timing = timing_by_key.get((favorite.service_id, favorite.destination_stop_id))
    departure = (source_timing.departure_time or source_timing.arrival_time) if source_timing else None
    arrival = (destination_timing.arrival_time or destination_timing.departure_time) if destination_timing else None
    return {
        "serviceId": favorite.service_id,
        "busNumber": favorite.service_id,
        "busName": favorite.service.service_name,
        "source": favorite.source_stop.stop_name,
        "destination": favorite.destination_stop.stop_name,
        "departure": _time(departure),
        "arrival": _time(arrival),
    }


def _favorite_response(favorite, saved):
    timing_rows = ServiceStopTiming.objects.filter(
        service_id=favorite.service_id,
        stop_id__in=[favorite.source_stop_id, favorite.destination_stop_id],
    )
    timing_by_key = {(row.service_id, row.stop_id): row for row in timing_rows}
    return JsonResponse({
        "saved": saved,
        "message": "Route added to favourites." if saved else "Route removed from favourites.",
        "favorite": _json_favorite(favorite, timing_by_key),
    })


@require_GET
def favorites(request):
    if not request.user.is_authenticated:
        return JsonResponse({"authenticated": False, "favorites": []})
    saved = list(
        FavoriteRoute.objects.filter(user=request.user)
        .select_related("service", "source_stop", "destination_stop")
    )
    service_ids = {favorite.service_id for favorite in saved}
    stop_ids = {favorite.source_stop_id for favorite in saved} | {
        favorite.destination_stop_id for favorite in saved
    }
    timing_by_key = {
        (row.service_id, row.stop_id): row
        for row in ServiceStopTiming.objects.filter(service_id__in=service_ids, stop_id__in=stop_ids)
    }
    return JsonResponse({
        "authenticated": True,
        "favorites": [_json_favorite(favorite, timing_by_key) for favorite in saved],
    })


@require_POST
def toggle_favorite(request):
    if not request.user.is_authenticated:
        return JsonResponse({
            "detail": "Please log in to save routes to your favourites.",
            "loginRequired": True,
        }, status=401)

    service_id = request.POST.get("service_id", "").strip()
    source_name = request.POST.get("from", "").strip()
    destination_name = request.POST.get("to", "").strip()
    if not service_id or not source_name or not destination_name:
        return JsonResponse({"detail": "A service, source stop, and destination stop are required."}, status=400)
    if _canonical_stop_name(source_name) == _canonical_stop_name(destination_name):
        return JsonResponse({"detail": "Choose two different stops for a favourite route."}, status=400)

    service = BusService.objects.filter(pk=service_id).first()
    if service is None:
        return JsonResponse({"detail": "This bus service is not available in the timetable."}, status=404)

    source_key, destination_key = _canonical_stop_name(source_name), _canonical_stop_name(destination_name)
    timings = list(service.timings.select_related("stop").order_by("stop_sequence"))
    start = next((i for i, row in enumerate(timings) if _canonical_stop_name(row.stop.stop_name) == source_key), None)
    end = next((i for i, row in enumerate(timings) if _canonical_stop_name(row.stop.stop_name) == destination_key), None)
    if start is None or end is None or start >= end:
        return JsonResponse({
            "detail": "The selected stops are not served in this order by the chosen bus service."
        }, status=400)

    source_stop, destination_stop = timings[start].stop, timings[end].stop
    favorite, created = FavoriteRoute.objects.get_or_create(
        user=request.user,
        service=service,
        source_stop=source_stop,
        destination_stop=destination_stop,
    )
    if created:
        return _favorite_response(favorite, True)
    favorite.delete()
    return JsonResponse({
        "saved": False,
        "message": "Route removed from favourites.",
        "favorite": {
            "serviceId": service.service_id,
            "busNumber": service.service_id,
            "busName": service.service_name,
            "source": source_stop.stop_name,
            "destination": destination_stop.stop_name,
        },
    })
