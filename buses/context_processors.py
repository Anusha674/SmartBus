from django.conf import settings


def smartbus_frontend(request):
    return {"planner_url": settings.SMARTBUS_FRONTEND_URL}
