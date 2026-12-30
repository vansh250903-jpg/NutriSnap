# NutriSnap

Mobile-first calorie and macro tracker. Plain HTML, CSS and JavaScript. No build step, no libraries, no accounts, no paid APIs.

## Files
| File | Purpose |
|---|---|
| `index.html`, `styles.css` | Shell and design |
| `app.js` | Screens, navigation, actions |
| `db.js` | IndexedDB storage, export and import |
| `foods.js` | Food database (edit to add foods) |
| `nutrition.js` | Calculations and dates |
| `ai.js` | AI adapter (off until you set an endpoint) |
| `sw.js`, `manifest.webmanifest`, icons | PWA and offline support |
| `backend-example.js` | Optional starting point for an AI backend |

The files sit in one folder on purpose, so they can be uploaded from a phone.

## Deploy from an iPhone (GitHub + Vercel)
1. In the Files app, tap the zip to unzip it.
2. In Safari, open github.com, create a new repository, then choose **uploading an existing file**.
3. Choose files, select everything in the `nutrisnap` folder, and commit.
4. In vercel.com, choose **Add New → Project**, import the repository, keep the preset **Other** with no build command, and tap **Deploy**.
5. Open the URL in Safari, tap Share, then **Add to Home Screen**.

GitHub Pages also works: repository Settings → Pages → Deploy from a branch → `main`, root.

## Run on a computer
    python3 -m http.server 8000
Open http://localhost:8000. Opening `index.html` directly from disk will not work. Offline support needs HTTPS or localhost.

## Updating
After changing any file, raise `VERSION` in `sw.js` (for example `nutrisnap-v2`). Installed apps pick up the new version on a later launch.

## Adding AI recognition
1. Move `backend-example.js` to `api/analyze.js` (on GitHub, edit the file and type the new path as its name).
2. Implement `recognise()` with a vision provider and add `AI_API_KEY` in Vercel's environment variables.
3. In `ai.js`, set `endpoint: '/api/analyze'`, then raise `VERSION` in `sw.js`.

The app already handles multiple items, editable names, grams and nutrients, and errors. Add rate limiting or sign-in before sharing widely, and tell users their photo is sent to your provider.

## Good to know
- Data lives only in this browser on this device. Export a backup regularly, because clearing browser data deletes it.
- On iPhone, the Home Screen app and Safari can keep separate data, so pick one to log in.
- Nutrition values are approximate and vary by recipe and portion. Targets are not medical advice.
