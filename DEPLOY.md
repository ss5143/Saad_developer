# SAAD.DEV — apply and deploy

## 1. Put the new files in
Replace your project folder's files with the ones in this zip (keep your own
`db.sqlite3` and `media/` folder; they are not in the zip).

## 2. Check it on your computer
    pip install -r requirements.txt
    python manage.py test core
    python manage.py runserver
Open http://127.0.0.1:8000 and look at Home, a Buy Now page and Contact.

## 3. One-time Fly setup (keeps orders and images safe)
    fly scale count 1
    fly volumes create saad_data --region ams --size 1
    fly secrets set DJANGO_SECRET_KEY="<a long random string>"

`fly scale count 1` matters: sqlite lives on one volume, so the app must run
on one machine. Make a secret key with:
    python -c "import secrets; print(secrets.token_urlsafe(50))"

## 4. Deploy
    fly deploy

On start the app copies your current db.sqlite3 and media/ images onto the
volume (only the first time), runs `migrate`, then starts gunicorn.
DEBUG is off on Fly automatically (fly.toml sets DJANGO_DEBUG=False) and
saad-developer.fly.dev is added to ALLOWED_HOSTS and CSRF origins by itself.

If you add your own domain later:
    fly secrets set DJANGO_ALLOWED_HOSTS="yourdomain.com,www.yourdomain.com"
    fly secrets set DJANGO_CSRF_TRUSTED_ORIGINS="https://yourdomain.com,https://www.yourdomain.com"

## Useful
    fly logs                     # see errors
    fly ssh console -C "python manage.py createsuperuser"
