<a name="readme-top"></a>

<<<<<<< HEAD
![alt text](Page_darkmode.png)
=======
[![Contributors][contributors-shield]][contributors-url]
[![Forks][forks-shield]][forks-url]
[![Stargazers][stars-shield]][stars-url]
[![Issues][issues-shield]][issues-url]
>>>>>>> 34992c8 (Migrate CurioTab to Tauri desktop app with Raindrop management, CSV/JSON import, and Fresh start)

<br />
<div align="center">
  <a href="https://github.com/Samson1231-Ds/Curiotab">
    <img src="public/favicon.svg" alt="CurioTab Logo" width="80" height="80">
  </a>

  <h1 align="center">CurioTab</h1>

  <p align="center">
    A local-first curated web directory and bookmark shelf built with React, TypeScript, and Tauri (Rust).
    <br />
    <a href="https://github.com/Samson1231-Ds/Curiotab"><strong>Explore the repository &raquo;</strong></a>
    <br />
    <br />
    <a href="https://github.com/Samson1231-Ds/Curiotab/releases">Download Desktop App</a>
    &middot;
    <a href="https://github.com/Samson1231-Ds/Curiotab/issues/new?labels=bug">Report Bug</a>
    &middot;
    <a href="https://github.com/Samson1231-Ds/Curiotab/issues/new?labels=enhancement">Request Feature</a>
  </p>
</div>

<details>
  <summary>Table of Contents</summary>
  <ol>
    <li>About The Project</li>
    <li>Built With</li>
    <li>Dependencies</li>
    <li>Project Structure</li>
    <li>Getting Started</li>
    <li>Usage</li>
    <li>Roadmap</li>
    <li>Contributing</li>
    <li>License</li>
    <li>Contact</li>
    <li>Acknowledgments</li>
  </ol>
</details>

<h2>About The Project</h2>

<p>
  CurioTab gathers useful corners of the web into a calm, searchable field guide and personal bookmark manager. Designed with a warm paper aesthetic and Raindrop-inspired sidebar organization, it runs natively on your desktop via Tauri and Rust for low memory overhead and complete local privacy.
</p>

<ul>
  <li><strong>Local-First Desktop App:</strong> Powered by Tauri v2 and Rust with zero cloud dependencies or account sign-ins required.</li>
  <li><strong>Raindrop-Inspired Workspace:</strong> Collapsible sidebar with quick library views, topic categories, collections, price filters, tag search, and bulk selection management.</li>
  <li><strong>Automated CSV &amp; JSON Import/Export:</strong> Upload a CSV or JSON file to validate and add sites automatically, with a built-in hover Format guide and one-click JSON/CSV export.</li>
  <li><strong>Fresh Start Reset:</strong> Safely clear all added sites and saved shelves with an integrated backup prompt before deletion.</li>
  <li><strong>Themeable Interface:</strong> Four curated warm paper palettes with light/dark mode, Gallery/Grid/List views, and keyboard shortcuts.</li>
</ul>

<h3>Built With</h3>

<ul>
  <li>[![React][React-badge]][React-url]</li>
  <li>[![TypeScript][TypeScript-badge]][TypeScript-url]</li>
  <li>[![Vite][Vite-badge]][Vite-url]</li>
  <li>[![TailwindCSS][Tailwind-badge]][Tailwind-url]</li>
  <li>[![Tauri][Tauri-badge]][Tauri-url]</li>
  <li>[![Rust][Rust-badge]][Rust-url]</li>
</ul>

<h2>Dependencies</h2>

<p>
  Build artifacts and large binaries (<code>node_modules/</code>, <code>dist/</code>, <code>src-tauri/target/</code>, and desktop installers) are excluded via <code>.gitignore</code>. Install dependencies locally using the manifests below.
</p>

<h3>Frontend (package.json)</h3>

<ul>
  <li><strong>Runtime:</strong> <code>react</code> (^19.0.0), <code>react-dom</code> (^19.0.0), <code>react-router-dom</code> (^7.5.0), <code>lucide-react</code> (^0.546.0)</li>
  <li><strong>Build &amp; Tooling:</strong> <code>vite</code> (^7.3.8), <code>typescript</code> (^5.8.2), <code>tailwindcss</code> (^4.1.0), <code>@tailwindcss/vite</code> (^4.1.0), <code>@tauri-apps/cli</code> (^2.x), <code>vitest</code> (^3.1.1)</li>
</ul>

<h3>Desktop Backend (src-tauri/Cargo.toml)</h3>

<ul>
  <li><strong>Runtime Crates:</strong> <code>tauri</code> (2.x), <code>serde</code> (1.x), <code>serde_json</code> (1.x)</li>
  <li><strong>Build Crates:</strong> <code>tauri-build</code> (2.x)</li>
</ul>

<h2>Project Structure</h2>

<pre><code>Curiotab/
├── data/                   Curated default sites and category definitions
├── public/                 Static assets (favicon, robots.txt)
├── scripts/                Site validation and preview capture scripts
├── src/
│   ├── components/
│   │   ├── layout/         Header, Footer, Breadcrumbs
│   │   ├── search/         SearchBar, CategoryChips
│   │   ├── sites/          AddSiteModal, SiteCard, SiteGrid, SitePreviewBanner
│   │   └── ui/             FreshStartModal, ImportFormatTooltip, ThemeSlider, ThemesMenu
│   ├── context/            BookTabContext (local state, import/export, bulk actions)
│   ├── hooks/              Custom React hooks (useDebouncedValue)
│   ├── lib/                Storage, CSV/JSON import-export, theme, URL, validation
│   ├── routes/             Home, About, CategoryPage, MyPage, SiteDetail, NotFound
│   ├── styles/             Design tokens and global Tailwind styles
│   └── types/              Shared TypeScript interfaces
├── src-tauri/              Rust backend, Tauri v2 config, capabilities, and icons
└── tests/                  Vitest unit test suite
</code></pre>

<h2>Getting Started</h2>

<h3>Prerequisites</h3>

<ul>
  <li>Node.js 20 or later</li>
  <li>Rust toolchain (rustc and cargo)</li>
  <li>Platform WebView dependencies for Tauri v2 (WebView2 on Windows)</li>
</ul>

<h3>Installation</h3>

<ol>
  <li>
    Clone the repository:
    <pre><code>git clone https://github.com/Samson1231-Ds/Curiotab.git
cd Curiotab</code></pre>
  </li>
  <li>
    Install JavaScript dependencies:
    <pre><code>npm install</code></pre>
  </li>
  <li>
    Run the desktop app in development mode:
    <pre><code>npm run tauri:dev</code></pre>
  </li>
  <li>
    Build the production desktop installer:
    <pre><code>npm run tauri:build</code></pre>
  </li>
</ol>

<h2>Usage</h2>

<ul>
  <li><strong>Bulk Import (CSV / JSON):</strong> Open Add site or My page, click Upload CSV / JSON, and hover the Format button to view the required column and object schema.</li>
  <li><strong>Bulk Management:</strong> Click Manage in the directory toolbar to select multiple cards, save or unsave in batch, export selected entries, or delete custom additions.</li>
  <li><strong>Fresh Start:</strong> Click Fresh start in the header to back up your shelf as JSON or CSV before resetting all added sites and saved bookmarks.</li>
  <li><strong>Keyboard Shortcuts:</strong> Press <code>/</code> or <code>f</code> to focus search, <code>g</code> / <code>c</code> / <code>l</code> to switch views, <code>r</code> to shuffle, and <code>t</code> to toggle light/dark mode.</li>
</ul>

<h2>Roadmap</h2>

<ul>
  <li>Tauri v2 desktop packaging for Windows, macOS, and Linux</li>
  <li>Mobile companion build via Tauri Mobile</li>
  <li>Custom user-defined folders and nested tags</li>
</ul>

<h2>Contributing</h2>

<p>
  Contributions are welcome. Fork the repository, create a feature branch, commit your changes, and open a pull request.
</p>

<h2>License</h2>

<p>Distributed under the MIT License.</p>

<h2>Contact</h2>

<p>
  Project Repository: <a href="https://github.com/Samson1231-Ds/Curiotab">https://github.com/Samson1231-Ds/Curiotab</a>
</p>

<h2>Acknowledgments</h2>

<ul>
  <li><a href="https://tauri.app/">Tauri</a> for lightweight Rust-powered desktop packaging</li>
  <li><a href="https://lucide.dev/">Lucide Icons</a> for crisp vector iconography</li>
  <li><a href="https://raindrop.io/">Raindrop.io</a> for sidebar and bookmark management inspiration</li>
</ul>

[contributors-shield]: https://img.shields.io/github/contributors/Samson1231-Ds/Curiotab.svg?style=for-the-badge
[contributors-url]: https://github.com/Samson1231-Ds/Curiotab/graphs/contributors
[forks-shield]: https://img.shields.io/github/forks/Samson1231-Ds/Curiotab.svg?style=for-the-badge
[forks-url]: https://github.com/Samson1231-Ds/Curiotab/network/members
[stars-shield]: https://img.shields.io/github/stars/Samson1231-Ds/Curiotab.svg?style=for-the-badge
[stars-url]: https://github.com/Samson1231-Ds/Curiotab/stargazers
[issues-shield]: https://img.shields.io/github/issues/Samson1231-Ds/Curiotab.svg?style=for-the-badge
[issues-url]: https://github.com/Samson1231-Ds/Curiotab/issues

[React-badge]: https://img.shields.io/badge/React-20232A?style=for-the-badge&logo=react&logoColor=61DAFB
[React-url]: https://react.dev/
[TypeScript-badge]: https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white
[TypeScript-url]: https://www.typescriptlang.org/
[Vite-badge]: https://img.shields.io/badge/Vite-646CFF?style=for-the-badge&logo=vite&logoColor=white
[Vite-url]: https://vitejs.dev/
[Tailwind-badge]: https://img.shields.io/badge/Tailwind_CSS-38B2AC?style=for-the-badge&logo=tailwind-css&logoColor=white
[Tailwind-url]: https://tailwindcss.com/
[Tauri-badge]: https://img.shields.io/badge/Tauri-24C8D8?style=for-the-badge&logo=tauri&logoColor=white
[Tauri-url]: https://tauri.app/
[Rust-badge]: https://img.shields.io/badge/Rust-000000?style=for-the-badge&logo=rust&logoColor=white
[Rust-url]: https://www.rust-lang.org/
