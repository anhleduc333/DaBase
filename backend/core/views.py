from django.db import connection, DatabaseError
from django.utils import timezone

from rest_framework import status
from rest_framework.decorators import (
    api_view,
    authentication_classes,
    permission_classes,
    renderer_classes,
)
from rest_framework.permissions import AllowAny
from rest_framework.renderers import JSONRenderer
from rest_framework.response import Response


@api_view(["GET"])
@authentication_classes([])
@permission_classes([AllowAny])
@renderer_classes([JSONRenderer])
def health_check(request):
    """
    Check DaBase backend and database availability.
    """

    database_connected = False

    try:
        with connection.cursor() as cursor:
            cursor.execute("SELECT 1")
            database_connected = cursor.fetchone() == (1,)

    except DatabaseError:
        database_connected = False

    response_data = {
        "project": "DaBase",
        "status": "healthy" if database_connected else "unhealthy",
        "services": {
            "backend": "online",
            "database": "online" if database_connected else "offline",
        },
        "timestamp": timezone.now().isoformat(),
    }

    response_status = (
        status.HTTP_200_OK
        if database_connected
        else status.HTTP_503_SERVICE_UNAVAILABLE
    )

    return Response(
        response_data,
        status=response_status,
        headers={"Cache-Control": "no-store"},
    )