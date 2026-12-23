from urllib.parse import quote

from django.conf import settings
from django.http import HttpResponse
from django.shortcuts import get_object_or_404, redirect, render

from .forms import ContactForm, WebsiteOrderForm
from .models import WebsiteProduct


def whatsapp_link(text):
    return f"https://wa.me/{settings.WHATSAPP_NUMBER}?text={quote(text)}"


def home(request):
    websites = WebsiteProduct.objects.filter(
        status='available'
    ).order_by('-created_at')

    return render(request, 'core/home.html', {
        'websites': websites
    })


def checkout(request, pk):
    website = get_object_or_404(
        WebsiteProduct,
        pk=pk,
        status='available'
    )

    if request.method == 'POST':
        form = WebsiteOrderForm(request.POST)

        if form.is_valid():
            order = form.save(commit=False)
            order.website = website
            order.payment_method = 'whatsapp'
            order.save()

            message = (
                f"Website Order\n"
                f"Website: {website.name}\n"
                f"Price: PKR {website.price}\n"
                f"Customer: {order.customer_name}\n"
                f"Phone: {order.phone}\n"
                f"Email: {order.email}"
            )
            if order.message:
                message += f"\nRequirements: {order.message}"

            return redirect(whatsapp_link(message))

    else:
        form = WebsiteOrderForm()

    return render(request, 'core/checkout.html', {
        'website': website,
        'form': form
    })


def contact(request):
    if request.method == 'POST':
        form = ContactForm(request.POST)

        if form.is_valid():
            data = form.cleaned_data
            whatsapp_message = (
                f"New Portfolio Contact\n"
                f"Name: {data['name']}\n"
                f"Email: {data['email']}\n"
                f"Message: {data['message']}"
            )
            return redirect(whatsapp_link(whatsapp_message))
    else:
        form = ContactForm()

    return render(request, 'core/contact.html', {'form': form})


def healthz(request):
    return HttpResponse('ok', content_type='text/plain')
