# MACHOKOTO MUSIC

A black-and-gold music app starter under THE MACHOKOTO ERA.

## Current working features
- Installable web-app shell (PWA) for supported Android browsers and desktop browsers.
- Local audio file selection and playback using the device browser.
- Search within the selected local audio library.
- Responsive black-and-gold interface.
- Basic offline caching of the app shell.

## Important limitations
This first stage does **not** provide a hosted streaming catalogue, user accounts, cloud playlists, online uploads, licensed music downloads, or a native Android APK / Windows installer. Local audio files are not uploaded and the library is not synchronised between devices.

## Run
Serve this directory over HTTPS or localhost, then open `index.html`. On Android Chrome, use the browser menu's **Install app** / **Add to Home screen** option when offered.

## Next development stages
1. Add a secure backend and database (Supabase).
2. Add authentication and role-based admin access.
3. Add an authorised music catalogue and object storage.
4. Add cloud playlists, artist/album metadata, and playback queues.
5. Add native packaging and test Android/Windows builds.

Only upload or stream music when the uploader has the necessary rights or permission. Never place service-role keys or private credentials in frontend code.

## Supabase backend preparation
1. Create a Supabase project on the free tier.
2. Open **SQL Editor** and run `supabase/schema.sql`.
3. Create a Storage bucket named `music-audio`. Keep it private until access rules and music rights are settled.
4. Copy `supabase/config.example.js` to `supabase-config.js`, then fill in the Project URL and publishable/anon key.
5. Do not commit private keys. Never put a service_role key in browser code.

The frontend is not connected to Supabase yet. The schema is prepared, but authentication, catalogue browsing, cloud uploads, streaming and playlist syncing still need implementation and testing.

## Build roadmap
- Connect Supabase Auth and profiles.
- Add artist/admin workflows with server-side role checks.
- Add safe Storage policies for licensed audio.
- Add catalogue search, streaming, playlists and favourites.
- Package and test Android and Windows builds.

Only distribute music you own or have permission to distribute.
