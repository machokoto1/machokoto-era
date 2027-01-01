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