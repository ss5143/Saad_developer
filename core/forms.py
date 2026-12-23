from django import forms

from .models import WebsiteOrder


class WebsiteOrderForm(forms.ModelForm):

    class Meta:
        model = WebsiteOrder

        fields = [
            'customer_name',
            'email',
            'phone',
            'message',
        ]

        labels = {
            'customer_name': 'Your Name',
            'email': 'Your Email',
            'phone': 'WhatsApp Number',
            'message': 'Your Requirements',
        }

        widgets = {
            'customer_name': forms.TextInput(
                attrs={'placeholder': 'Your Name', 'autocomplete': 'name'}
            ),
            'email': forms.EmailInput(
                attrs={'placeholder': 'Your Email', 'autocomplete': 'email'}
            ),
            'phone': forms.TextInput(
                attrs={
                    'placeholder': 'WhatsApp Number',
                    'autocomplete': 'tel',
                    'inputmode': 'tel',
                }
            ),
            'message': forms.Textarea(
                attrs={'placeholder': 'Your requirements', 'rows': 4}
            ),
        }

    def clean_customer_name(self):
        return self.cleaned_data['customer_name'].strip()

    def clean_phone(self):
        phone = self.cleaned_data['phone'].strip()
        digits = ''.join(ch for ch in phone if ch.isdigit())
        if len(digits) < 10:
            raise forms.ValidationError('Please enter a valid WhatsApp number.')
        return phone


class ContactForm(forms.Form):
    name = forms.CharField(
        label='Your Name',
        max_length=150,
        widget=forms.TextInput(
            attrs={'placeholder': 'Enter your full name', 'autocomplete': 'name'}
        ),
    )
    email = forms.EmailField(
        label='Your Email',
        widget=forms.EmailInput(
            attrs={'placeholder': 'Enter your email address', 'autocomplete': 'email'}
        ),
    )
    message = forms.CharField(
        label='Your Message',
        max_length=2000,
        widget=forms.Textarea(
            attrs={'placeholder': 'Write your message here...', 'rows': 5}
        ),
    )

    def clean_name(self):
        name = self.cleaned_data['name'].strip()
        if not name:
            raise forms.ValidationError('Please enter your name.')
        return name

    def clean_message(self):
        message = self.cleaned_data['message'].strip()
        if not message:
            raise forms.ValidationError('Please write a message.')
        return message
