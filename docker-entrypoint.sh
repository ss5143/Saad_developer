#!/bin/sh
set -e

APP_DIR="${APP_DIR:-/app}"

# First boot with the Fly volume: copy the database and images that were
# baked into the image, so nothing is lost. Later boots keep the volume's data.
if [ -n "$SQLITE_PATH" ]; then
    mkdir -p "$(dirname "$SQLITE_PATH")"
    if [ ! -f "$SQLITE_PATH" ] && [ -f "$APP_DIR/db.sqlite3" ]; then
        echo "Copying db.sqlite3 to $SQLITE_PATH"
        cp "$APP_DIR/db.sqlite3" "$SQLITE_PATH"
    fi
fi

if [ -n "$MEDIA_ROOT" ] && [ "$MEDIA_ROOT" != "$APP_DIR/media" ]; then
    mkdir -p "$MEDIA_ROOT"
    if [ -d "$APP_DIR/media" ]; then
        # copy only images that are not on the volume yet
        cp -r --update=none "$APP_DIR/media/." "$MEDIA_ROOT"/ || true
    fi
fi

python manage.py migrate --noinput

exec "$@"
