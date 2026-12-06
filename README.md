# Principia Notes

**Principia Notes** is a Git-backed, LaTeX-typeset academic publishing platform built with React, Vite, Tailwind CSS, and KaTeX, designed for static hosting on **GitHub Pages** with direct browser-based publishing and per-article password-protected editing via a **Cloudflare Worker**.

---

## Features

- **LaTeX-First Typesetting (`KaTeX`)**
  - Extracts inline (`$...$`, `\(...\)`) and display math (`$$...$$`, `\[...\]`, `equation`, `align`, `gather`) *before* Markdown parsing so underscores, asterisks, and matrices are preserved untouched.
  - Supports automatic display equation numbering, `\label{...}` anchors, clickable `\eqref{...}` / `\ref{...}` cross-references, and one-click TeX copying on hover.
  - Preloads standard blackboard bold, operator, norm, and differential macros (`\R`, `\C`, `\E`, `\norm`, `\dd`, `\pdv`, etc.).
- **Academic Document Elements**
  - Fenced theorem-like environments: `:::theorem`, `:::lemma`, `:::proposition`, `:::corollary`, `:::definition`, `:::remark`, `:::example`, and `:::proof` (with right-aligned QED marker `∎`).
  - Booktabs-styled tables, `[^1]` footnotes with backlinks, SVG figures (`<figure class="latex-figure">`), and automatic section Table of Contents.
- **Live Compose & Edit Workbench**
  - Split-pane Markdown + KaTeX editor with live preview, metadata controls, and dynamic topic selection/creation.
  - Paste, drag-and-drop, or upload **GIF**, **PNG**, **JPG**, **WebP**, **MP4**, and **WebM** animations/images (up to 8 MB per asset) directly into articles.
  - Save local browser drafts (`localStorage`), export `.md` files, or publish straight to GitHub.
- **Per-Article Edit Password Locks**
  - Each published article is protected by its own author-chosen edit password (hashed on the Cloudflare Worker using salted PBKDF2-SHA256 with 100,000 iterations and stored in `.edit-locks/`).
  - Any article can be edited from its toolbar via **Edit** once unlocked with that article's password, committing updates in place and triggering a site rebuild.
- **Print & PDF Typesetting**
  - Dedicated `@media print` stylesheet with zeroed browser headers/footers, consistent page margins across multi-page output, clean black-on-white ink, and page-break protection around equations, theorems, figures, and table rows.
- **Paper & Night Modes**
  - Warm archival paper light theme and low-glare dark mode toggle persisted in browser preferences.
- **Linux Desktop App (`Tauri v2`)**
  - Standalone Linux desktop workspace (`desktop.html` + `src/DesktopApp.tsx`, packaged via `src-tauri/`) with a dedicated top bar for opening/creating/saving files (`Ctrl+O`, `Ctrl+N`, `Ctrl+S`, `Ctrl+Shift+S`), a **Settings** menu (`Ctrl+,`), a Files sidebar, recent-file tracking, drag-and-drop loading, and an instant **View Only / Editor** toggle (`Ctrl+E`).

---

## Architecture

Principia Notes runs without a database or application server:

1. **Static Frontend (`src/`)**: A React + Vite single-page application using hash routing (`#/`, `#/post/:slug`, `#/edit/:slug`, `#/archive`, `#/compose`, `#/about`). All `src/posts/*.md` files are discovered at build time via `import.meta.glob`, compiled with KaTeX + `marked`, and sanitized with `DOMPurify`.
2. **Edge Publishing Gateway (`cloudflare-worker/src/index.js`)**: Handles three `POST` endpoints:
   - `/api/publish`: Validates Markdown, frontmatter, media attachments (<= 8 files, <= 8 MB each), and the author's per-article edit password; uploads media to `public/media/`, stores the PBKDF2-SHA256 lock record in `.edit-locks/`, commits the article to `src/posts/` on `main`, and dispatches `deploy.yml`.
   - `/api/verify-edit`: Verifies an entered password against the target article's lock file in `.edit-locks/`.
   - `/api/edit`: Re-verifies the article's password, optionally rotates it (`newEditPassword`), uploads any new media, updates the `.md` file in place using its GitHub SHA, and dispatches `deploy.yml`.
3. **CI/CD & Hosting (`.github/workflows/deploy.yml`)**: Runs on push to `main` or `workflow_dispatch`, builds the static bundle (`dist/`) with `VITE_PUBLISH_WORKER_URL`, and deploys to **GitHub Pages**.

---

## Repository Structure

```text
.
├── .edit-locks/                  # Per-article PBKDF2-SHA256 password hashes (JSON)
├── .github/
│   └── workflows/
│       └── deploy.yml            # GitHub Actions build & GitHub Pages deployment
├── cloudflare-worker/
│   ├── src/
│   │   └── index.js              # Cloudflare Worker (ES Module) for publish/edit API
│   └── wrangler.toml             # Worker configuration template
├── public/
│   └── media/                    # Uploaded GIFs, images, and MP4/WebM videos
├── src-tauri/                    # Tauri v2 Linux desktop app (Rust, capabilities, AppImage/deb)
├── src/
│   ├── components/
│   │   ├── AboutView.tsx         # Architecture overview & LaTeX syntax reference
│   │   ├── ArchiveView.tsx       # Chronological bibliography & topic filter
│   │   ├── ArticleView.tsx       # Monograph reader, toolbar, TOC & print layout
│   │   ├── ComposerView.tsx      # Split-pane editor, media paste/drop & edit gate
│   │   ├── Footer.tsx            # Theme toggle & quick links
│   │   ├── Header.tsx            # Sticky navigation bar
│   │   ├── HomeView.tsx          # Masthead, search, topic filters & post index
│   │   └── MathContent.tsx       # Hydrated prose wrapper with Copy TeX & anchor scroll
│   ├── lib/
│   │   ├── desktopFs.ts          # Tauri v2 & browser file open/save + local media resolver
│   │   ├── latexMarkdown.ts      # LaTeX-first Markdown compiler, KaTeX & DOMPurify
│   │   └── posts.ts              # Build-time Markdown loader & local draft storage
│   ├── posts/                    # Published Markdown + LaTeX articles (*.md)
│   ├── App.tsx                   # Website hash router & application state
│   ├── DesktopApp.tsx            # Standalone Tauri desktop app (Files, top bar & Settings)
│   ├── desktop-main.tsx          # Desktop app React entry point
│   ├── index.css                 # Tailwind CSS, LaTeX book styles & print stylesheet
│   ├── main.tsx                  # Website React entry point
│   └── siteConfig.ts             # Site title, subtitle, affiliation & worker URL
├── .env.example
├── desktop.html                  # Desktop app HTML entry point
├── index.html                    # Website HTML entry point
├── LICENSE                       # GNU General Public License v2.0
├── metadata.json
├── package.json
├── tsconfig.json
├── vite.config.ts
└── vite.desktop.config.ts
```

---

## Local Development

### Prerequisites

- **Node.js** 22+ (or Bun)
- **npm**

### Setup & Commands

```bash
# Install dependencies (uses --legacy-peer-deps due to Vite/esbuild peer constraints)
npm install --legacy-peer-deps

# Start development server on http://localhost:3000
npm run dev

# Typecheck with TypeScript
npm run lint

# Build static production bundle into dist/
npm run build

# Preview production build locally
npm run preview
```

Optionally create a `.env` file based on `.env.example` to bake your publishing Worker endpoint into local builds:

```env
VITE_PUBLISH_WORKER_URL="https://principia-publish-worker.your-subdomain.workers.dev"
```

---

## Linux Desktop App (Tauri)

Principia Notes includes a dedicated **Linux desktop application** built with **Tauri v2** (`desktop.html` -> `src/DesktopApp.tsx`), kept completely separate from the static blog website. It includes only the **Files** workspace, a **top bar** for opening/creating/saving files, and a **Settings** menu.

### Desktop Workspace Shortcuts & Features

- `Ctrl+O` — Open one or more `.md` / `.markdown` / `.tex` files from disk
- `Ctrl+N` — Create a new file and pop open the editor
- `Ctrl+E` — Toggle between **Editor** (split-pane LaTeX/Markdown source + live preview) and **View Only** (distraction-free typeset reader)
- `Ctrl+S` / `Ctrl+Shift+S` — Save / Save As… (pasted GIFs, images, and videos are written to a `./media/` folder beside the `.md` file)
- `Ctrl+,` — Open or close the **Settings** menu (theme, default open mode, default author, typography sizes, reading width, drop caps, TOC)

### Linux Build Prerequisites

Install **Rust / Cargo** via `rustup` and the Tauri v2 GTK/WebKitGTK system packages (Debian / Ubuntu):

```bash
sudo apt update
sudo apt install -y \
  libwebkit2gtk-4.1-dev \
  build-essential \
  curl \
  wget \
  file \
  libxdo-dev \
  libssl-dev \
  libayatana-appindicator3-dev \
  librsvg2-dev \
  patchelf
```

### Run & Package on Linux

Run these commands from the **repository root** (not inside `src-tauri/`):

```bash
# Install Node dependencies (including @tauri-apps/cli)
npm install --legacy-peer-deps

# Run the desktop app in development mode (reloads frontend on port 3000)
npm run tauri:dev

# Build release Linux installers (.AppImage and .deb under src-tauri/target/release/bundle/)
npm run tauri:build
```

---

## Deployment Setup (GitHub Pages + Cloudflare Worker)

### 1. Create a GitHub Fine-Grained Token

In GitHub **Settings -> Developer settings -> Personal access tokens -> Fine-grained tokens**, create a token scoped to your repository with:

- **Contents:** Read and write
- **Actions:** Read and write

### 2. Deploy the Cloudflare Worker

Create a Worker in the Cloudflare Dashboard (or deploy with Wrangler from `cloudflare-worker/`):

1. Use `cloudflare-worker/src/index.js` as the Worker script.
2. Add **Text** environment variables:
   - `GITHUB_OWNER`: Your GitHub username or organization
   - `GITHUB_REPO`: Your repository name (e.g., `username.github.io`)
   - `GITHUB_BRANCH`: Target branch (default: `main`)
   - `ALLOWED_ORIGIN`: Comma-separated allowed origins (e.g., `https://username.github.io,http://localhost:3000`)
3. Add an encrypted **Secret**:
   - `GITHUB_TOKEN`: The fine-grained GitHub token created above

### 3. Configure GitHub Pages & Repository Variable

In your GitHub repository:

1. Go to **Settings -> Pages** and set **Source** to **GitHub Actions**.
2. Go to **Settings -> Secrets and variables -> Actions -> Variables** and add:
   - `PUBLISH_WORKER_URL`: Your deployed `https://...workers.dev` URL
3. Run the **Deploy to GitHub Pages** workflow (or push to `main`) so the built site embeds `VITE_PUBLISH_WORKER_URL`.

*(If `VITE_PUBLISH_WORKER_URL` is omitted at build time, authors can also supply a Worker URL directly via the gear icon in Compose.)*

---

## Authoring Format

Articles are standard Markdown files placed in `src/posts/` with YAML frontmatter:

```markdown
---
title: "Article Title"
subtitle: "Optional subtitle"
author: "Author Name"
date: "2026-12-01"
topic: "Optional Topic"
abstract: "Concise summary supporting inline $LaTeX$ math."
keywords: ["Keyword One", "Keyword Two"]
---

## 1. Section Heading

Inline math $f(x) = \int_0^x g(t)\dd{t}$ and numbered equations:

\begin{equation}
\norm{u}_2^2 = \inner{u}{u}
\label{eq:norm}
\end{equation}

:::theorem Main Result
Statement referencing \eqref{eq:norm}.
:::

:::proof
Proof details...
:::

![Animation caption](./media/example.gif)
```

### Preloaded KaTeX Macros

| Macro | Output |
| :--- | :--- |
| `\R`, `\C`, `\N`, `\Z`, `\Q`, `\F` | `\mathbb{R}`, `\mathbb{C}`, `\mathbb{N}`, `\mathbb{Z}`, `\mathbb{Q}`, `\mathbb{F}` |
| `\E`, `\P`, `\H`, `\L`, `\O` | `\mathbb{E}`, `\mathbb{P}`, `\mathcal{H}`, `\mathcal{L}`, `\mathcal{O}` |
| `\Var`, `\Cov`, `\tr`, `\rank`, `\supp`, `\argmax`, `\argmin` | Operator-formatted mathematical names |
| `\norm{x}`, `\abs{x}`, `\inner{x}{y}` | Auto-sized delimiters |
| `\dd{x}`, `\pdv{f}{x}`, `\dv{y}{t}` | Differentials and derivatives |

---

## License

This project is licensed under the **GNU General Public License v2.0** (`GPL-2.0`). See [`LICENSE`](./LICENSE) for the full license text.
