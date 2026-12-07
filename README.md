# Wallpaper Website

Mobile-first gallery for publicly shared image and video wallpapers.

## Local development

1. Run `npm install` and `npm start`.
2. Open `http://localhost:3000`.

Without cloud credentials, local development stores media in
`backend/uploads/` and metadata in `backend/data/wallpapers.json`. These local
uploads are not shared with a Vercel deployment. To test cloud storage locally,
copy `.env.example` to `.env` and set `DATABASE_URL` and
`BLOB_READ_WRITE_TOKEN`.

## Deploy to Vercel

1. Create a Neon Postgres database and set its connection string as the
   `DATABASE_URL` environment variable in Vercel.
2. Create a **public** Vercel Blob store, enable a read/write token, and add
   `BLOB_READ_WRITE_TOKEN` to Vercel.
3. Set `WALLPAPER_ADMIN_KEY` to a long, unique secret. This protects deletion.
   The key is prompted only when deleting. Never commit it or put it in
   frontend code.
4. Import this project into Vercel and deploy. `vercel.json` configures the
   static build and page routes.

The database schema is created automatically. Anonymous cloud uploads are
limited to five upload-token requests per IP address per day and 100 MB per
file. Monitor uploads and storage usage. The upload page asks users to confirm
they have permission to publish files publicly. Login/signup remain
presentation-only placeholders.

The site can download and share wallpapers, but the device owner must still
confirm applying a downloaded image in their phone's wallpaper or gallery
settings. Websites cannot directly set system wallpapers, and video live
wallpapers require OS/native-app support.