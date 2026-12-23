from django.conf import settings


def site_info(request):
    """Values every template can use."""
    return {
        'WHATSAPP_NUMBER': settings.WHATSAPP_NUMBER,
    }
