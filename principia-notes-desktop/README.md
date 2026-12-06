# Principia Notes Desktop

**Principia Notes Desktop** is a standalone Linux desktop application built with **Tauri v2**, **React**, **Vite**, **Tailwind CSS**, and **KaTeX** for opening, reading, writing, and printing local Markdown + LaTeX documents.

It focuses strictly on local files: a top bar for opening/creating/saving files, a collapsible **Files** sidebar, a toggleable **Editor / View Only** mode (`Ctrl+E`), and a **Settings** menu (`Ctrl+,`).

---

## Features

- **Top File Bar & Files Workspace**
  - Open one or multiple `.md`, `.markdown`, `.tex`, or `.txt` files (`Ctrl+O`), drag and drop files onto the window, or reopen items from **Recent Files**.
  - Create new documents (`Ctrl+N`) pre-populated with YAML frontmatter and equation scaffolding.
  - Save (`Ctrl+S`) or **Save As…** (`Ctrl+Shift+S`) directly to disk with unsaved indicators (`●`).
- **Toggleable Editor & View-Only Reader (`Ctrl+E`)**
  - When you open or create a file, the split-pane LaTeX/Markdown editor pops up beside the live KaTeX preview.
  - Turn the editor **Off** (**View Only**) anytime to read or inspect documents in a distraction-free typeset layout with an optional section outline.
- **LaTeX-First Mathematical Typesetting (`KaTeX`)**
  - Supports `$...$`, `\(...\)`, `$$...$$`, `\[...\]`, `equation`, `align`, `gather`, automatic display equation numbering, `\label{...}` anchors, clickable `\eqref{...}` / `\ref{...}`, and one-click **Copy TeX**.
  - Includes theorem-like environments (`:::theorem`, `:::lemma`, `:::proposition`, `:::corollary`, `:::definition`, `:::remark`, `:::example`, `:::proof`), booktabs tables, and `[^1]` footnotes.
  - Preloaded macros: `\R`, `\C`, `\N`, `\Z`, `\Q`, `\F`, `\E`, `\P`, `\H`, `\L`, `\O`, `\Var`, `\Cov`, `\tr`, `\rank`, `\supp`, `\argmax`, `\argmin`, `\norm{x}`, `\abs{x}`, `\inner{x}{y}`, `\dd{x}`, `\pdv{f}{x}`, `\dv{y}{t}`.
- **GIF, Image & Video Support**
  - Paste (`Ctrl+V`), drag-and-drop, or attach **GIF**, **PNG**, **JPG**, **WebP**, **MP4**, and **WebM** files (up to 8 MB each). Pasted media is automatically saved to a `./media/` directory beside your `.md` file when saving.
- **Settings Menu (`Ctrl+,`)**
  - Switch between **Paper** (light) and **Dark** themes.
  - Choose whether opening a file launches in **Pop up Editor** or **View Only** mode by default.
  - Configure default author name for new files, reader width (`68ch`, `82ch`, or full width), editor/reader font sizes, drop caps, and section outline visibility.
- **Typeset Print / PDF Export**
  - Clean `@media print` stylesheet with zeroed browser headers/footers, consistent margins across pages, and page-break protection around equations, proofs, and figures.

---

## Keyboard Shortcuts

| Shortcut | Action |
| :--- | :--- |
| `Ctrl+O` | Open files from disk |
| `Ctrl+N` | Create a new file |
| `Ctrl+S` | Save active file |
| `Ctrl+Shift+S` | Save As… |
| `Ctrl+E` | Toggle **Editor** / **View Only** |
| `Ctrl+,` | Open or close **Settings** |

---

## Repository Structure

```text
.
├── src/
│   ├── components/
│   │   └── MathContent.tsx       # Copy TeX button & internal anchor scrolling
│   ├── lib/
│   │   ├── desktopFs.ts          # Tauri v2 file dialogs, disk read/write & ./media resolver
│   │   └── latexMarkdown.ts      # LaTeX-first Markdown compiler, KaTeX & DOMPurify
│   ├── App.tsx                   # Top bar, Files workspace, Settings menu & editor/viewer
│   ├── index.css                 # Tailwind CSS, academic serif styles & @media print rules
│   └── main.tsx                  # React entry point
├── src-tauri/
│   ├── capabilities/
│   │   └── default.json          # Tauri v2 dialog & filesystem scope permissions
│   ├── icons/                    # Application icons
│   ├── src/
│   │   ├── lib.rs                # Initializes dialog & fs plugins
│   │   └── main.rs               # Binary entry point
│   ├── Cargo.toml                # Rust crate & Tauri v2 dependencies
│   └── tauri.conf.json           # Window, build, & AppImage/deb bundle configuration
├── index.html
├── LICENSE                       # GNU General Public License v2.0
├── package.json
├── tsconfig.json
└── vite.config.ts
```

---

## Moving to Its Own Git Repository

If you copied this folder out of the website repository, initialize it as a standalone repository from inside `principia-notes-desktop/`:

```bash
mv principia-notes-desktop ../principia-notes-desktop
cd ../principia-notes-desktop
git init
git add .
git commit -m "Initial commit: Principia Notes Desktop"
git branch -M main
git remote add origin https://github.com/<your-username>/<your-desktop-repo>.git
git push -u origin main
```

---

## Linux Build Instructions

### 1. Prerequisites

1. **Node.js 20.19+ or 22 LTS** and **npm**
2. **Rust & Cargo** (install via [rustup.rs](https://rustup.rs/)):
   ```bash
   curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs | sh
   source "$HOME/.cargo/env"
   ```
3. **Tauri v2 Linux system libraries**:

   **Debian / Ubuntu:**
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

   **Fedora:**
   ```bash
   sudo dnf check-update
   sudo dnf install -y \
     webkit2gtk4.1-devel \
     openssl-devel \
     curl \
     wget \
     file \
     libappindicator-gtk3-devel \
     librsvg2-devel \
     libxdo-devel \
     @development-tools
   ```

   **Arch Linux:**
   ```bash
   sudo pacman -Syu --needed \
     webkit2gtk-4.1 \
     base-devel \
     curl \
     wget \
     file \
     openssl \
     appmenu-gtk-module \
     libappindicator-gtk3 \
     librsvg \
     xdotool
   ```

### 2. Install Dependencies

Run from the root of `principia-notes-desktop/`:

```bash
npm install
```

### 3. Run in Development Mode

```bash
npm run tauri:dev
```

This starts the Vite dev server on `http://localhost:3000` and launches the native Tauri desktop window with hot reload.

### 4. Build Release Installers (`.AppImage` & `.deb`)

```bash
npm run tauri:build
```

Compiled binaries and Linux installers are written to:

- Binary: `src-tauri/target/release/principia-notes`
- `.AppImage`: `src-tauri/target/release/bundle/appimage/`
- `.deb`: `src-tauri/target/release/bundle/deb/`

---

## License

This project is licensed under the **GNU General Public License v2.0** (`GPL-2.0`). See [`LICENSE`](./LICENSE) for the full license text.
