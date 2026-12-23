import shutil
import tempfile
from decimal import Decimal
from urllib.parse import parse_qs, urlparse

from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import TestCase, override_settings
from django.urls import reverse

from .models import WebsiteOrder, WebsiteProduct

# 1x1 transparent GIF, enough for an ImageField
TINY_GIF = (
    b'GIF89a\x01\x00\x01\x00\x80\x00\x00\x00\x00\x00\xff\xff\xff!\xf9\x04'
    b'\x01\x00\x00\x00\x00,\x00\x00\x00\x00\x01\x00\x01\x00\x00\x02\x02D\x01\x00;'
)

TEMP_MEDIA = tempfile.mkdtemp()


@override_settings(
    MEDIA_ROOT=TEMP_MEDIA,
    WHATSAPP_NUMBER='923495311678',
    STORAGES={
        'default': {'BACKEND': 'django.core.files.storage.FileSystemStorage'},
        'staticfiles': {'BACKEND': 'django.contrib.staticfiles.storage.StaticFilesStorage'},
    },
)
class PortfolioTests(TestCase):

    @classmethod
    def tearDownClass(cls):
        super().tearDownClass()
        shutil.rmtree(TEMP_MEDIA, ignore_errors=True)

    def make_product(self, **kwargs):
        data = {
            'name': 'Hospital Dashboard',
            'description': 'Modern hospital management dashboard.',
            'image': SimpleUploadedFile('shot.gif', TINY_GIF, content_type='image/gif'),
            'price': Decimal('25000.00'),
            'status': 'available',
        }
        data.update(kwargs)
        return WebsiteProduct.objects.create(**data)

    # ---- pages load ----

    def test_home_page_loads_and_lists_available_websites(self):
        available = self.make_product(name='Available Site')
        self.make_product(name='Sold Site', status='sold')

        response = self.client.get(reverse('home'))

        self.assertEqual(response.status_code, 200)
        self.assertTemplateUsed(response, 'core/base.html')
        self.assertContains(response, 'Available Site')
        self.assertNotContains(response, 'Sold Site')
        self.assertContains(response, reverse('checkout', args=[available.pk]))
        self.assertContains(response, 'https://wa.me/923495311678')

    def test_home_page_shows_empty_message(self):
        response = self.client.get(reverse('home'))
        self.assertContains(response, 'No Websites Available')

    def test_contact_page_loads(self):
        response = self.client.get(reverse('contact'))
        self.assertEqual(response.status_code, 200)
        self.assertTemplateUsed(response, 'core/base.html')
        self.assertContains(response, 'Send via WhatsApp')

    def test_checkout_page_loads(self):
        product = self.make_product()
        response = self.client.get(reverse('checkout', args=[product.pk]))
        self.assertEqual(response.status_code, 200)
        self.assertContains(response, 'Hospital Dashboard')
        self.assertContains(response, 'PKR 25000.00')

    def test_healthz(self):
        response = self.client.get(reverse('healthz'))
        self.assertEqual(response.status_code, 200)

    # ---- checkout ----

    def test_checkout_creates_order_and_redirects_to_whatsapp(self):
        product = self.make_product()

        response = self.client.post(reverse('checkout', args=[product.pk]), {
            'customer_name': '  Ali Khan ',
            'email': 'ali@example.com',
            'phone': '+92 300 1234567',
            'message': 'Need it in Urdu too',
        })

        self.assertEqual(response.status_code, 302)
        url = urlparse(response['Location'])
        self.assertEqual(url.netloc, 'wa.me')
        self.assertEqual(url.path, '/923495311678')
        text = parse_qs(url.query)['text'][0]
        self.assertIn('Website: Hospital Dashboard', text)
        self.assertIn('Price: PKR 25000.00', text)
        self.assertIn('Customer: Ali Khan', text)
        self.assertIn('Requirements: Need it in Urdu too', text)

        order = WebsiteOrder.objects.get()
        self.assertEqual(order.website, product)
        self.assertEqual(order.customer_name, 'Ali Khan')
        self.assertEqual(order.payment_method, 'whatsapp')
        self.assertEqual(order.status, 'new')

    def test_checkout_with_bad_data_shows_errors_and_saves_nothing(self):
        product = self.make_product()

        response = self.client.post(reverse('checkout', args=[product.pk]), {
            'customer_name': '',
            'email': 'not-an-email',
            'phone': '123',
        })

        self.assertEqual(response.status_code, 200)
        self.assertContains(response, 'field-error')
        self.assertEqual(WebsiteOrder.objects.count(), 0)

    def test_sold_website_checkout_is_404(self):
        product = self.make_product(status='sold')

        self.assertEqual(
            self.client.get(reverse('checkout', args=[product.pk])).status_code, 404
        )
        response = self.client.post(reverse('checkout', args=[product.pk]), {
            'customer_name': 'Ali',
            'email': 'ali@example.com',
            'phone': '03001234567',
        })
        self.assertEqual(response.status_code, 404)
        self.assertEqual(WebsiteOrder.objects.count(), 0)

    def test_missing_website_checkout_is_404(self):
        self.assertEqual(
            self.client.get(reverse('checkout', args=[999])).status_code, 404
        )

    # ---- contact ----

    def test_contact_valid_redirects_to_whatsapp(self):
        response = self.client.post(reverse('contact'), {
            'name': 'Sara',
            'email': 'sara@example.com',
            'message': 'I want a website',
        })

        self.assertEqual(response.status_code, 302)
        url = urlparse(response['Location'])
        self.assertEqual(url.netloc, 'wa.me')
        text = parse_qs(url.query)['text'][0]
        self.assertIn('Name: Sara', text)
        self.assertIn('Message: I want a website', text)

    def test_contact_missing_fields_shows_error(self):
        response = self.client.post(reverse('contact'), {
            'name': '   ',
            'email': '',
            'message': '',
        })
        self.assertEqual(response.status_code, 200)
        self.assertContains(response, 'Please fill in all fields.')

    def test_contact_bad_email_shows_error(self):
        response = self.client.post(reverse('contact'), {
            'name': 'Sara',
            'email': 'nope',
            'message': 'Hello',
        })
        self.assertEqual(response.status_code, 200)
        self.assertContains(response, 'Enter a valid email address.')

    # ---- uploaded images are served (they broke on Fly before) ----

    @override_settings(DEBUG=False)
    def test_uploaded_image_is_served_with_debug_off(self):
        product = self.make_product()
        response = self.client.get(product.image.url)
        self.assertEqual(response.status_code, 200)
        self.assertEqual(b''.join(response.streaming_content), TINY_GIF)
