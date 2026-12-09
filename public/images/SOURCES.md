# Image sources

All images come from the existing Maridady Motors website (https://www.maridadymotors.com).

| Folder | Source |
| --- | --- |
| `brand/logo.png` | Maridady Motors logo; `src/app/icon.png` is its butterfly mark |
| `site/hero.jpg`, `site/owners-*.jpg` | Showroom and #NewestOwners client photos |
| `site/award-*.jpg` | Awards and recognition photos |
| `cars/*.jpg` | Vehicle photos from the Importers Club listings |
| `blog/*.jpg` | Lead image of each Maridady blog article |
| `representative/*.jpg` | **Not from Maridady.** Freely licensed photos of each model from Wikimedia Commons (CC0, public domain, CC BY or CC BY-SA), shown only until a listing's own photos are added. Every use is labelled "Representative photo" and credits the photographer and licence; the credits are in `src/data/representative-photos.json`. |

Demo and representative galleries hold up to 11 photos each (`demo/<listing>/<n>.webp`, `representative/<model>/<n>.webp`), each
with `-640` and `-320` versions so cards and thumbnails load small files straight from the CDN. A gallery can combine photos from
several photographers; each photo's credit is stored alongside it (`photoCredits` in `src/data/demo-stock.json`, `more` in
`src/data/representative-photos.json`) and shown under the photo while it is on screen.
