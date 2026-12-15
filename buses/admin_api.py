import json
from decimal import Decimal, InvalidOperation

from django.db import IntegrityError, transaction
from django.http import JsonResponse
from django.utils.dateparse import parse_time
from django.views.decorators.http import require_http_methods

from .models import BusService, BusStop, ServiceStopTiming
from .views import _canonical_stop_name, _time


def _staff_only(request, permission):
    if not (request.user.is_authenticated and request.user.is_active and request.user.is_staff):
        return False
    return request.user.is_superuser or request.user.has_perm(f"buses.{permission}")


def _payload(request):
    try:
        data = json.loads(request.body or "{}")
        if not isinstance(data, dict):
            raise ValueError
        return data, None
    except (json.JSONDecodeError, UnicodeDecodeError, ValueError):
        return None, JsonResponse({"detail": "Request body must be a JSON object."}, status=400)


def _error(detail, status=400):
    return JsonResponse({"detail": detail}, status=status)


def _service_json(service):
    return {"service_id": service.service_id, "service_name": service.service_name, "route": service.route}


def _stop_json(stop):
    return {"stop_id": stop.stop_id, "stop_name": stop.stop_name,
            "latitude": float(stop.latitude) if stop.latitude is not None else None,
            "longitude": float(stop.longitude) if stop.longitude is not None else None}


def _parse_optional_time(value, field_name):
    if value in (None, ""):
        return None
    if not isinstance(value, str):
        raise ValueError(f"{field_name} must be a valid time.")
    parsed = parse_time(value)
    if parsed is None:
        raise ValueError(f"{field_name} must be a valid time.")
    return parsed


def _timing_json(timing):
    return {"service_stop_key": timing.service_stop_key, "service_id": timing.service_id,
            "stop_id": timing.stop_id, "stop_sequence": timing.stop_sequence,
            "arrival_time": _time(timing.arrival_time), "departure_time": _time(timing.departure_time)}


def _coordinate(value, field, low, high):
    if value in (None, ""):
        return None
    try:
        number = Decimal(str(value))
    except InvalidOperation:
        raise ValueError(f"{field} must be a number.")
    if not number.is_finite() or number < low or number > high:
        raise ValueError(f"{field} must be between {low} and {high}.")
    return number


@require_http_methods(["GET", "POST"])
def admin_services(request):
    permission = "view_busservice" if request.method == "GET" else "add_busservice"
    if not _staff_only(request, permission):
        return _error("Administrator access is required.", 403)
    if request.method == "GET":
        return JsonResponse([_service_json(x) for x in BusService.objects.all()], safe=False)
    data, error = _payload(request)
    if error:
        return error
    required = ("service_id", "service_name", "route")
    if any(not str(data.get(k, "")).strip() for k in required):
        return _error("service_id, service_name and route are required.")
    try:
        service = BusService.objects.create(**{k: str(data[k]).strip() for k in required})
    except IntegrityError:
        return _error("That service ID already exists.", 409)
    return JsonResponse(_service_json(service), status=201)


@require_http_methods(["PATCH", "DELETE"])
def admin_service_detail(request, service_id):
    permission = "delete_busservice" if request.method == "DELETE" else "change_busservice"
    if not _staff_only(request, permission):
        return _error("Administrator access is required.", 403)
    service = BusService.objects.filter(pk=service_id).first()
    if not service:
        return _error("Service not found.", 404)
    if request.method == "DELETE":
        service.delete()
        return JsonResponse({}, status=200)
    data, error = _payload(request)
    if error:
        return error
    for key in ("service_name", "route"):
        if key in data:
            value = str(data[key]).strip()
            if not value:
                return _error(f"{key} cannot be empty.")
            setattr(service, key, value)
    service.save()
    return JsonResponse(_service_json(service))


@require_http_methods(["GET", "POST"])
def admin_stops(request):
    permission = "view_busstop" if request.method == "GET" else "add_busstop"
    if not _staff_only(request, permission):
        return _error("Administrator access is required.", 403)
    if request.method == "GET":
        return JsonResponse([_stop_json(x) for x in BusStop.objects.all()], safe=False)
    data, error = _payload(request)
    if error:
        return error
    stop_id, stop_name = str(data.get("stop_id", "")).strip(), str(data.get("stop_name", "")).strip()
    if not stop_id or not stop_name:
        return _error("stop_id and stop_name are required.")
    if BusStop.objects.filter(stop_name__iexact=stop_name).exists() or (
        _canonical_stop_name(stop_name) == "kundapur" and
        BusStop.objects.filter(stop_name__in=["Kundapur", "Kundapura"]).exists()
    ):
        return _error("A stop with this name already exists.", 409)
    try:
        stop = BusStop(stop_id=stop_id, stop_name=stop_name,
                       latitude=_coordinate(data.get("latitude"), "latitude", -90, 90),
                       longitude=_coordinate(data.get("longitude"), "longitude", -180, 180))
        stop.save()
    except ValueError as exc:
        return _error(str(exc))
    except IntegrityError:
        return _error("That stop ID already exists.", 409)
    return JsonResponse(_stop_json(stop), status=201)


@require_http_methods(["PATCH", "DELETE"])
def admin_stop_detail(request, stop_id):
    permission = "delete_busstop" if request.method == "DELETE" else "change_busstop"
    if not _staff_only(request, permission):
        return _error("Administrator access is required.", 403)
    stop = BusStop.objects.filter(pk=stop_id).first()
    if not stop:
        return _error("Stop not found.", 404)
    if request.method == "DELETE":
        if stop.service_timings.exists():
            return _error("This stop is used by timetable records; remove those records first.", 409)
        stop.delete()
        return JsonResponse({}, status=200)
    data, error = _payload(request)
    if error:
        return error
    if "stop_name" in data:
        name = str(data["stop_name"]).strip()
        if not name:
            return _error("stop_name cannot be empty.")
        duplicates = BusStop.objects.exclude(pk=stop_id).filter(stop_name__iexact=name)
        if duplicates.exists() or (_canonical_stop_name(name) == "kundapur" and
                                    BusStop.objects.exclude(pk=stop_id).filter(stop_name__in=["Kundapur", "Kundapura"]).exists()):
            return _error("A stop with this name already exists.", 409)
        stop.stop_name = name
    try:
        if "latitude" in data:
            stop.latitude = _coordinate(data["latitude"], "latitude", -90, 90)
        if "longitude" in data:
            stop.longitude = _coordinate(data["longitude"], "longitude", -180, 180)
    except ValueError as exc:
        return _error(str(exc))
    stop.save()
    return JsonResponse(_stop_json(stop))


@require_http_methods(["GET", "POST"])
def admin_timings(request):
    permission = "view_servicestoptiming" if request.method == "GET" else "add_servicestoptiming"
    if not _staff_only(request, permission):
        return _error("Administrator access is required.", 403)
    if request.method == "GET":
        items = ServiceStopTiming.objects.order_by("service_id", "stop_sequence")
        return JsonResponse([_timing_json(x) for x in items], safe=False)
    data, error = _payload(request)
    if error:
        return error
    required = ("service_stop_key", "service_id", "stop_id", "stop_sequence")
    if any(data.get(k) in (None, "") for k in required):
        return _error("service_stop_key, service_id, stop_id and stop_sequence are required.")
    try:
        sequence = int(data["stop_sequence"])
        if not 1 <= sequence <= 32767:
            raise ValueError("stop_sequence must be between 1 and 32767.")
        arrival = _parse_optional_time(data.get("arrival_time"), "arrival_time")
        departure = _parse_optional_time(data.get("departure_time"), "departure_time")
    except ValueError as exc:
        return _error(str(exc))
    try:
        with transaction.atomic():
            item = ServiceStopTiming.objects.create(
                service_stop_key=str(data["service_stop_key"]).strip(),
                service_id=str(data["service_id"]).strip(), stop_id=str(data["stop_id"]).strip(),
                stop_sequence=sequence, arrival_time=arrival, departure_time=departure)
    except IntegrityError:
        return _error("Check the IDs, stop sequence and time values; service/sequence/key must be unique.", 409)
    return JsonResponse(_timing_json(item), status=201)


@require_http_methods(["PATCH", "DELETE"])
def admin_timing_detail(request, timing_key):
    permission = "delete_servicestoptiming" if request.method == "DELETE" else "change_servicestoptiming"
    if not _staff_only(request, permission):
        return _error("Administrator access is required.", 403)
    item = ServiceStopTiming.objects.filter(pk=timing_key).first()
    if not item:
        return _error("Timing record not found.", 404)
    if request.method == "DELETE":
        item.delete()
        return JsonResponse({}, status=200)
    data, error = _payload(request)
    if error:
        return error
    if "stop_sequence" in data:
        try:
            item.stop_sequence = int(data["stop_sequence"])
            if not 1 <= item.stop_sequence <= 32767:
                raise ValueError
        except (TypeError, ValueError):
            return _error("stop_sequence must be between 1 and 32767.")
    for key in ("arrival_time", "departure_time"):
        if key in data:
            try:
                parsed = _parse_optional_time(data[key], key)
            except ValueError as exc:
                return _error(str(exc))
            setattr(item, key, parsed)
    try:
        item.save()
    except IntegrityError:
        return _error("That service already has a timing at this stop sequence.", 409)
    return JsonResponse(_timing_json(item))
