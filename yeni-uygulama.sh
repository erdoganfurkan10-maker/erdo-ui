#!/bin/sh
# Kullanım: ./yeni-uygulama.sh StudyTrack ../StudyTrack
# starter/ şablonunu kopyalar, kit dosyalarını erdo/ klasörüne koyar, adları değiştirir.
set -e
AD="$1"; HEDEF="${2:-../$1}"
[ -n "$AD" ] || { echo "Kullanım: $0 UygulamaAdı [hedef klasör]"; exit 1; }
[ -e "$HEDEF" ] && { echo "$HEDEF zaten var"; exit 1; }
KIT="$(cd "$(dirname "$0")" && pwd)"
SLUG="$(echo "$AD" | tr '[:upper:]' '[:lower:]' | tr -cd 'a-z0-9')"
mkdir -p "$HEDEF/erdo" "$HEDEF/icons"
cp "$KIT"/starter/* "$HEDEF"/
cp "$KIT/erdo-ui.css" "$KIT/erdo-ui.js" "$HEDEF/erdo/"
for f in "$HEDEF"/index.html "$HEDEF"/app.js "$HEDEF"/theme.css "$HEDEF"/sw.js "$HEDEF"/manifest.webmanifest; do
  sed -i.bak -e "s/__AD__/$AD/g" -e "s/__slug__/$SLUG/g" "$f" && rm -f "$f.bak"
done
echo "Hazır: $HEDEF  (icons/ klasörüne 180, 192, 512 px simgeleri koy)"
