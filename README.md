<a id="readme-top"></a>

[![Contributors][contributors-shield]][contributors-url]
[![Forks][forks-shield]][forks-url]
[![Stargazers][stars-shield]][stars-url]
[![Issues][issues-shield]][issues-url]

<div align="center">
  <a href="https://github.com/Samson1231-Ds/Curiotab">
    <img src="public/logo.jpg" alt="CurioTab Logo" width="84" height="84">
  </a>

  <h1 align="center">CurioTab</h1>

  <p align="center">
    A local-first curated web directory and bookmark shelf built with React, TypeScript, and Tauri (Rust).
    <br />
    <a href="https://github.com/Samson1231-Ds/Curiotab/releases"><strong>Download Desktop App &raquo;</strong></a>
    <br />
    <br />
    <a href="https://github.com/Samson1231-Ds/Curiotab/issues/new?labels=bug">Report Bug</a>
    &middot;
    <a href="https://github.com/Samson1231-Ds/Curiotab/issues/new?labels=enhancement">Request Feature</a>
  </p>
</div>

<details>
  <summary>Table of Contents</summary>
  <ol>
    <li><a href="#about-the-project">About The Project</a></li>
    <li><a href="#built-with">Built With</a></li>
    <li><a href="#dependencies">Dependencies</a></li>
    <li><a href="#project-structure">Project Structure</a></li>
    <li><a href="#getting-started">Getting Started</a></li>
    <li><a href="#usage">Usage</a></li>
    <li><a href="#license">License</a></li>
  </ol>
</details>

## About The Project

CurioTab organizes useful corners of the web into a fast, searchable desktop bookmark manager and curated directory. Built on Tauri v2 and Rust with a frameless blended titlebar, it runs completely locally without cloud accounts or tracking.

### Key Features

- **Frameless Desktop Shell**: Custom blended topbar with window drag support and integrated minimize/maximize/close controls.
- **Raindrop-Inspired Sidebar & Indexing**: Collapsible sidebar with Library views (`All bookmarks`, `Saved shelf`, `Added by you`, `Untagged`, `Duplicates`), custom `+` category and tag creators, Collections, Price filters, and Domain index.
- **Batch Management**: Toggle **Manage** mode to select all, move items across categories, batch-tag, unsave, export JSON, or delete custom additions.
- **CSV & JSON Import / Export**: Upload `.csv` or `.json` files with automatic validation, hover **Format** guide, and one-click JSON/CSV export.
- **Fresh Start & Full Site Deletion**: Reset the workspace with a JSON backup prompt via **Fresh start**, or delete any entry completely from its **Inspect** view.
- **Memory & Cache Management**: Rust-level process-tree working-set trimming on idle/minimize, capped WebView2 disk cache, and automatic startup temp-cache pruning.
- **Persistent Preferences**: Theme (including Midnight Violet / Velvet Orchid dark mode), palette, sidebar state, view mode, sort order, and window dimensions persist across restarts.

<p align="right">(<a href="#readme-top">back to top</a>)</p>

## Built With

- [![React][React-badge]][React-url]
- [![TypeScript][TypeScript-badge]][TypeScript-url]
- [![Vite][Vite-badge]][Vite-url]
- [![TailwindCSS][Tailwind-badge]][Tailwind-url]
- [![Tauri][Tauri-badge]][Tauri-url]
- [![Rust][Rust-badge]][Rust-url]

## Dependencies

Build outputs and large binaries (`node_modules/`, `dist/`, `src-tauri/target/`, and installers) are excluded via `.gitignore`.

### Frontend (`package.json`)

- **Runtime**: `react` (`^19.0.0`), `react-dom` (`^19.0.0`), `react-router-dom` (`^7.5.0`), `lucide-react` (`^0.546.0`)
- **Build & Tooling**: `vite` (`^7.3.8`), `typescript` (`^5.8.2`), `tailwindcss` (`^4.1.0`), `@tailwindcss/vite` (`^4.1.0`), `@tauri-apps/cli` (`^2.x`), `vitest` (`^3.1.1`)

### Desktop Backend (`src-tauri/Cargo.toml`)

- **Runtime Crates**: `tauri` (`2`), `serde` (`1`), `serde_json` (`1`)
- **Build Crates**: `tauri-build` (`2`)

## Project Structure

```text
Curiotab/
├── .github/workflows/      Automated multi-platform Tauri release workflow
├── data/                   Curated default sites and category definitions
├── public/                 Static assets (logo.jpg, favicon.svg, robots.txt)
├── scripts/                Site validation and preview capture scripts
├── src/
│   ├── components/
│   │   ├── layout/         Header (with frameless window controls), Footer, Breadcrumbs
│   │   ├── search/         SearchBar, CategoryChips
│   │   ├── sites/          AddSiteModal, SiteCard, SiteGrid, SitePreviewBanner
│   │   └── ui/             FreshStartModal, ImportFormatTooltip, CurioLogoMark, Themes
│   ├── context/            BookTabContext (local state, preferences, import/export, bulk actions)
│   ├── hooks/              Custom React hooks (useDebouncedValue)
│   ├── lib/                Storage, CSV/JSON import-export, Tauri bridge, theme, URL, validation
│   ├── routes/             Home, About, CategoryPage, MyPage, SiteDetail, NotFound
│   ├── styles/             Design tokens and global Tailwind styles
│   └── types/              Shared TypeScript interfaces
├── src-tauri/              Rust backend, memory/cache manager, Tauri v2 config, icons
└── tests/                  Vitest unit test suite
```

## Getting Started

### Download Prebuilt Installer

Download the latest Windows installer (`.msi` or `-setup.exe`) from [GitHub Releases](https://github.com/Samson1231-Ds/Curiotab/releases).

### Build From Source

#### Prerequisites

- Node.js 20 or later
- Rust toolchain (`rustc` and `cargo`)
- Microsoft Edge WebView2 Runtime (pre-installed on Windows 10/11)

#### Steps

```sh
git clone https://github.com/Samson1231-Ds/Curiotab.git
cd Curiotab
npm install
npm run tauri:dev
```

To build a production desktop installer:

```sh
npm run tauri:build
```

## Usage

- **Import / Export**: Open **Add site** or **My page**, click **Upload CSV / JSON**, and hover **Format** to inspect the schema.
- **Bulk Manage**: Click **Manage** in the toolbar to select items, move categories, add tags, export JSON, or delete custom sites.
- **Inspect & Delete**: Click any card to inspect its preview, edit notes, or delete the site completely.
- **Shortcuts**: `/` or `f` (search), `g` / `c` / `l` (Gallery / Grid / List), `r` (shuffle), `b` (saved), `t` (light/dark).

## License

Distributed under the MIT License.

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
