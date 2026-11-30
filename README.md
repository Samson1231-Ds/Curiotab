CURIOTAB — LOCAL WEB DIRECTORY AND PERSONAL BOOKMARK SHELF
==============================================================

![alt text](Page_darkmode-1.png)

![alt text](Page.png)

1. OVERVIEW

---

CurioTab is a private, local-first curated web directory and personal bookmark shelf. It starts with 53 hand-picked websites organized across 8 categories and 4 curated collections, and allows adding custom sites, capturing compressed local preview thumbnails, switching between 4 warm color palettes, and creating isolated private profiles directly in the browser.

2. PREREQUISITES AND INSTALLATION

---

- Node.js 20 or newer (includes npm)
- A modern Chromium, Firefox, or Edge browser

Note on GitHub / Version Control:
node_modules and dist are excluded via .gitignore and do not need to be uploaded to GitHub.
CurioTab-Standalone.html is tracked so anyone can download and double-click it without installing Node.js.
To run the development server or rebuild from source after cloning:
cd C:\Users\samso\Desktop\BookTab\web-directory
npm.cmd install

3. LAUNCH OPTIONS (LOCAL PRIVATE USE)

---

Option A — Single-File HTML Launch (No Server Required)
Double-click CurioTab-Standalone.html in the project root to open the complete application directly in your browser over file://. Routing switches automatically to HashRouter when opened as a local file.
To regenerate the standalone HTML file after code or data updates:
npm.cmd run build:standalone

Option B — Local Development Server (Recommended for Secure Local Origin)
Running the Vite development server provides a dedicated http://localhost origin, strict origin isolation for browser storage, and full Web APIs (including screen/tab capture via getDisplayMedia):
cd C:\Desktop\BookTab\web-directory Used
npm.cmd run dev

4. IMPLEMENTED FEATURES AND ARCHITECTURE

---

1. Live Shared Directory (Live Sync)
   The catalog loads 53 validated entries from data/default-sites.json. Adding a new site via "Add site" updates the live directory count immediately across both the default guest view and signed-in private profiles (including across open browser tabs via storage events).

2. Private Local Profiles and Isolated Shelves
   - Hovering or focusing "Log in" displays a quick prompt to sign up for a private profile.
   - Creating a private profile initializes a clean personal shelf with zero saved tabs copied from the guest page.
   - Each profile maintains isolated saved bookmarks and personal notes in localStorage while retaining full search, filtering, JSON import/export, and live directory access.

3. Privacy-Safe Compressed Site Previews
   - Site previews are never fetched through third-party screenshot APIs.
   - On any site detail page, "Capture open tab" (using navigator.mediaDevices.getDisplayMedia) or "Upload image" compresses the image in-browser to a 640x400 WebP thumbnail (~15-35 KB) and stores it in IndexedDB (curiotab_previews).
   - An optional local-only Playwright script (scripts/capture-previews.mjs) is included for batch-generating local WebP thumbnails into public/previews/.

4. Navigation, Tag Selector, and Responsive 4-Point Grid
   - Clicking the CurioTab vector tab-bar logo returns to the homepage.
   - Dedicated /about and /my routes alongside /category/:id and /site/:slug.
   - Interactive clickable tag selector in the Add Site modal (up to 3 tags, plus optional custom tag entry).
   - Built on a 4-point spacing scale (4px increments, 1480px max container) with Gallery, Compact Grid, and List view modes.
   - Keyboard shortcuts: / or f (focus search), g (gallery), c (grid), l (list), r (shuffle), b (saved only), t (toggle light/dark), esc (clear/close).

5. Warm Color Themes and Light/Dark Pill Slider
   - Tactile Light/Dark pill switch separated from the Themes menu.
   - Themes menu includes 4 warm palettes (Sunlit Paper, Sage Linen, Warm Honey, Amber Clay) plus a System appearance sync toggle.
   - Minimal frosted-glass icon containers with localized warm ambient glow and GPU-composited hover/scroll/click animations.

5) AVAILABLE SCRIPTS

---

- npm.cmd run dev Start local Vite development server
- npm.cmd run build Validate site JSON, run TypeScript check, and build dist/
- npm.cmd run build:standalone Build single-file CurioTab-Standalone.html
- npm.cmd test Run Vitest unit test suite
- npm.cmd run lint Run ESLint static analysis
- npm.cmd run validate:sites Validate data/default-sites.json against data/categories.json
- npm.cmd run capture:previews Optional local Playwright batch thumbnail generator

6. CURRENT TECH STACK AND FUTURE BACKUP STACK

---

Active Local Stack:

- Runtime and Build: Vite 7, React 19, TypeScript 5.8
- Styling: Tailwind CSS v4, CSS custom properties (4-pt spacing and 4 warm palettes)
- Typography: Plus Jakarta Sans, Inter, JetBrains Mono
- Routing and Icons: React Router DOM v7 (BrowserRouter / HashRouter), Lucide React
- Local Persistence: localStorage (profiles, shelves, notes, custom sites) and IndexedDB (compressed WebP previews)
- Testing and Quality: Vitest, Testing Library, ESLint, Prettier

Kept as Backup for Future Multi-Device Cloud Sync:

- Supabase PostgreSQL and Auth Schema: supabase/migrations/0001_init.sql (includes profiles and saved_sites tables with Row Level Security policies and signup trigger).
- Environment Template: .env.example (VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY reserved for future cloud sync activation).
