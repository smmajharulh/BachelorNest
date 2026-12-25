# Photo storage with Cloudinary

BachelorNest uploads every photo to [Cloudinary](https://cloudinary.com). The database keeps only the
link (`ListingImage.url`), the Cloudinary id (`publicId`, used for deleting), the size and which
storage it lives in (`storage` = `CLOUDINARY` or `LOCAL`).

## How an upload works

1. The browser shrinks big phone photos before sending (`apps/web/src/lib/compress-image.ts`).
2. The API (`apps/api/src/lib/storage/`) checks the real format from the file bytes (JPG, PNG, WebP,
   GIF, AVIF, HEIC; never SVG), rotates it, resizes to max 1600px, converts to WebP and **removes all
   metadata, including GPS location**.
3. It uploads to Cloudinary under `<CLOUDINARY_FOLDER>/listings/` (3 at a time). If one photo fails,
   the others from that batch are deleted again, so nothing is half-saved.
4. Only then is the link written to the database. Deleting a photo or a listing deletes the file on
   Cloudinary too.
5. The website asks Cloudinary for the right size per place (`apps/web/src/lib/image-url.ts`): small
   thumbnails for cards, full size in the gallery, AVIF/WebP chosen per browser.

## Setup

1. Create a free account at https://cloudinary.com/users/register_free.
2. Open **Settings → API Keys** (https://console.cloudinary.com/settings/api-keys) and copy
   the **Cloud name**, **API key** and **API secret**.
3. Put them in `apps/api/.env` (development) or `deploy/.env` (server):
   ```
   CLOUDINARY_CLOUD_NAME=...
   CLOUDINARY_API_KEY=...
   CLOUDINARY_API_SECRET=...
   ```
4. Restart the API. The log shows `Photo storage: CLOUDINARY`. Wrong keys are reported at startup.

Keep the API secret private: it is only used by the API, never sent to the browser.

## Moving older photos

Photos uploaded before Cloudinary keep working (served from `/uploads`). To move them:

```
npm run images:to-cloud -w @bachelornest/api                         # dry run
npm run images:to-cloud -w @bachelornest/api -- --apply              # move
npm run images:to-cloud -w @bachelornest/api -- --apply --delete-local
```

## Without Cloudinary (development)

Leave the keys empty and photos are saved to `apps/api/uploads`. Production refuses to start
without Cloudinary keys.
