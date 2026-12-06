import {
  Clock,
  Eye,
  FilePlus,
  FileText,
  Film,
  FolderOpen,
  PanelLeftClose,
  PanelLeftOpen,
  Pencil,
  Printer,
  Save,
  Trash2,
  X,
} from 'lucide-react';
import { ClipboardEvent, DragEvent, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  isDesktopTauri,
  OpenedDiskFile,
  openMarkdownFilesFromDisk,
  openPathInTauri,
  PendingMediaAttachment,
  saveMarkdownFileToDisk,
} from '../lib/desktopFs';
import { compileLatexMarkdown, MediaPreviewMap } from '../lib/latexMarkdown';
import { BlogPostEntry, formatAcademicDate } from '../lib/posts';
import { MathContent } from './MathContent';

const RECENT_FILES_KEY = 'principia-desktop-recent-v1';
const MAX_MEDIA_BYTES = 8 * 1024 * 1024;

const MIME_TO_EXT: Record<string, string> = {
  'image/gif': 'gif',
  'image/png': 'png',
  'image/jpeg': 'jpg',
  'image/webp': 'webp',
  'video/mp4': 'mp4',
  'video/webm': 'webm',
};

interface RecentFileEntry {
  name: string;
  path: string;
  openedAt: string;
}

interface WorkspaceDoc {
  id: string;
  name: string;
  path?: string;
  browserHandle?: FileSystemFileHandle;
  content: string;
  savedContent: string;
  diskMediaPreviews: MediaPreviewMap;
  pendingMedia: PendingMediaAttachment[];
}

function createNewDocumentTemplate(index: number): string {
  const today = new Date().toISOString().slice(0, 10);
  const title = index > 1 ? `Untitled Monograph ${index}` : 'Untitled Monograph';
  return `---
title: "${title}"
subtitle: ""
author: "Author"
date: "${today}"
abstract: ""
keywords: []
---

## 1. Introduction

Write your exposition here using Markdown and $\\LaTeX$ math:

\\begin{equation}
\\int_{-\\infty}^{\\infty} e^{-x^2}\\dd{x} = \\sqrt{\\pi}
\\label{eq:gaussian}
\\end{equation}
`;
}

function readRecentFiles(): RecentFileEntry[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(RECENT_FILES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (x): x is RecentFileEntry =>
        typeof x === 'object' &&
        x !== null &&
        typeof x.name === 'string' &&
        typeof x.path === 'string'
    );
  } catch {
    return [];
  }
}

function writeRecentFiles(entries: RecentFileEntry[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(RECENT_FILES_KEY, JSON.stringify(entries.slice(0, 8)));
  } catch {
    // ignore storage quota errors
  }
}

function buildSafeMediaFilename(file: File): string | null {
  const extFromName = file.name.split('.').pop()?.toLowerCase() || '';
  const validExts = new Set(['gif', 'png', 'jpg', 'jpeg', 'webp', 'mp4', 'webm']);
  const ext = MIME_TO_EXT[file.type] || (validExts.has(extFromName) ? extFromName : '');
  if (!ext) return null;

  const rawBase = file.name.replace(/\.[^.]+$/, '') || 'animation';
  const safeBase =
    rawBase
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 42) || 'media';
  const stamp = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const suffix = Math.random().toString(36).slice(2, 6);
  return `${stamp}-${safeBase}-${suffix}.${ext}`;
}

function updateFrontmatterField(rawSource: string, key: string, value: string): string {
  const normalized = rawSource.replace(/\r\n/g, '\n');
  const match = normalized.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);
  const escapedVal = value.replace(/"/g, '\\"');
  const trimmedVal = value.trim();

  if (!match) {
    if (!trimmedVal) return normalized;
    return `---\n${key}: "${escapedVal}"\n---\n\n${normalized}`;
  }

  const lines = match[1].split('\n');
  const body = match[2];
  const keyRegex = new RegExp(`^${key}:\\s*.*$`);
  const existingIdx = lines.findIndex((line) => keyRegex.test(line));

  if (!trimmedVal) {
    if (existingIdx !== -1) {
      lines.splice(existingIdx, 1);
    }
  } else if (existingIdx !== -1) {
    lines[existingIdx] = `${key}: "${escapedVal}"`;
  } else {
    lines.push(`${key}: "${escapedVal}"`);
  }

  return `---\n${lines.join('\n')}\n---\n${body}`;
}

function revokeDocObjectUrls(doc: WorkspaceDoc): void {
  for (const entry of Object.values(doc.diskMediaPreviews)) {
    if (entry.url.startsWith('blob:')) URL.revokeObjectURL(entry.url);
  }
  for (const item of doc.pendingMedia) {
    if (item.previewUrl.startsWith('blob:')) URL.revokeObjectURL(item.previewUrl);
  }
}

interface WorkspaceViewProps {
  bundledPosts?: BlogPostEntry[];
}

export function WorkspaceView({ bundledPosts = [] }: WorkspaceViewProps) {
  const isTauri = useMemo(() => isDesktopTauri(), []);
  const [docs, setDocs] = useState<WorkspaceDoc[]>([]);
  const [activeDocId, setActiveDocId] = useState<string | null>(null);
  const [editorOpen, setEditorOpen] = useState<boolean>(true);
  const [sidebarOpen, setSidebarOpen] = useState<boolean>(true);
  const [recentFiles, setRecentFiles] = useState<RecentFileEntry[]>(() => readRecentFiles());
  const [statusNotice, setStatusNotice] = useState<{
    kind: 'info' | 'success' | 'error';
    text: string;
  } | null>(null);
  const [isDraggingOverWindow, setIsDraggingOverWindow] = useState<boolean>(false);
  const [isDraggingMedia, setIsDraggingMedia] = useState<boolean>(false);

  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const mediaInputRef = useRef<HTMLInputElement>(null);
  const untitledCounterRef = useRef<number>(1);
  const docsRef = useRef<WorkspaceDoc[]>(docs);
  docsRef.current = docs;

  useEffect(() => {
    return () => {
      for (const doc of docsRef.current) {
        revokeDocObjectUrls(doc);
      }
    };
  }, []);

  const activeDoc = useMemo(
    () => docs.find((d) => d.id === activeDocId) || null,
    [docs, activeDocId]
  );

  const activeMediaMap = useMemo<MediaPreviewMap>(() => {
    if (!activeDoc) return {};
    const merged: MediaPreviewMap = { ...activeDoc.diskMediaPreviews };
    for (const item of activeDoc.pendingMedia) {
      merged[`media/${item.filename}`] = {
        url: item.previewUrl,
        mimeType: item.mimeType,
      };
    }
    return merged;
  }, [activeDoc]);

  const compiled = useMemo(() => {
    if (!activeDoc) return null;
    return compileLatexMarkdown(
      activeDoc.content,
      activeDoc.name.replace(/\.[^.]+$/, ''),
      activeMediaMap
    );
  }, [activeDoc, activeMediaMap]);

  const recordRecent = useCallback((files: { name: string; path?: string }[]) => {
    const withPaths = files.filter((f): f is { name: string; path: string } => Boolean(f.path));
    if (withPaths.length === 0) return;

    setRecentFiles((prev) => {
      let next = [...prev];
      const now = new Date().toISOString();
      for (const item of withPaths) {
        next = next.filter((r) => r.path !== item.path);
        next.unshift({ name: item.name, path: item.path, openedAt: now });
      }
      const trimmed = next.slice(0, 8);
      writeRecentFiles(trimmed);
      return trimmed;
    });
  }, []);

  const ingestOpenedFiles = useCallback(
    (opened: OpenedDiskFile[], openEditorMode?: boolean) => {
      if (opened.length === 0) return;

      const hadNoDocs = docsRef.current.length === 0;
      let firstTargetId: string | null = null;

      setDocs((prev) => {
        const next = [...prev];
        for (const item of opened) {
          const existing = item.path ? next.find((d) => d.path === item.path) : undefined;
          if (existing) {
            firstTargetId = firstTargetId || existing.id;
            continue;
          }
          const id = `doc-${crypto.randomUUID()}`;
          firstTargetId = firstTargetId || id;
          next.push({
            id,
            name: item.name,
            path: item.path,
            browserHandle: item.browserHandle,
            content: item.content,
            savedContent: item.content,
            diskMediaPreviews: item.mediaPreviews || {},
            pendingMedia: [],
          });
        }
        return next;
      });

      if (firstTargetId) {
        setActiveDocId(firstTargetId);
      }

      if (typeof openEditorMode === 'boolean') {
        setEditorOpen(openEditorMode);
      } else if (hadNoDocs) {
        setEditorOpen(true);
      }

      recordRecent(opened);
      setStatusNotice(null);
    },
    [recordRecent]
  );

  const handleOpenFiles = useCallback(
    async (forceEditorMode?: boolean) => {
      try {
        const files = await openMarkdownFilesFromDisk();
        if (files.length > 0) {
          ingestOpenedFiles(files, forceEditorMode);
        }
      } catch (err) {
        setStatusNotice({
          kind: 'error',
          text: err instanceof Error ? err.message : 'Unable to open file.',
        });
      }
    },
    [ingestOpenedFiles]
  );

  const handleOpenRecent = async (entry: RecentFileEntry) => {
    try {
      const opened = await openPathInTauri(entry.path);
      ingestOpenedFiles([opened]);
    } catch {
      setStatusNotice({
        kind: 'error',
        text: `Could not open "${entry.path}". It may have been moved or deleted.`,
      });
    }
  };

  const handleCreateNew = useCallback(() => {
    const idx = untitledCounterRef.current++;
    const content = createNewDocumentTemplate(idx);
    const id = `doc-${crypto.randomUUID()}`;
    const name = idx > 1 ? `untitled-${idx}.md` : 'untitled.md';

    setDocs((prev) => [
      ...prev,
      {
        id,
        name,
        content,
        savedContent: '',
        diskMediaPreviews: {},
        pendingMedia: [],
      },
    ]);
    setActiveDocId(id);
    setEditorOpen(true);
    setStatusNotice(null);

    window.requestAnimationFrame(() => {
      textareaRef.current?.focus();
    });
  }, []);

  const handleOpenBundledPost = (post: BlogPostEntry) => {
    const existing = docs.find((d) => d.name === `${post.meta.slug}.md`);
    if (existing) {
      setActiveDocId(existing.id);
      return;
    }
    const id = `doc-${crypto.randomUUID()}`;
    setDocs((prev) => [
      ...prev,
      {
        id,
        name: `${post.meta.slug}.md`,
        content: post.rawSource,
        savedContent: post.rawSource,
        diskMediaPreviews: {},
        pendingMedia: [],
      },
    ]);
    setActiveDocId(id);
    setStatusNotice(null);
  };

  const handleCloseDoc = (docId: string) => {
    const target = docs.find((d) => d.id === docId);
    if (target) {
      revokeDocObjectUrls(target);
    }
    setDocs((prev) => {
      const remaining = prev.filter((d) => d.id !== docId);
      if (activeDocId === docId) {
        setActiveDocId(remaining.length > 0 ? remaining[remaining.length - 1].id : null);
      }
      return remaining;
    });
  };

  const updateActiveContent = (updater: (prev: string) => string) => {
    if (!activeDocId) return;
    setDocs((prev) =>
      prev.map((d) => (d.id === activeDocId ? { ...d, content: updater(d.content) } : d))
    );
  };

  const handleSaveDoc = useCallback(
    async (forceSaveAs = false) => {
      if (!activeDoc) return;
      const slugBase =
        compiled?.meta.title
          .toLowerCase()
          .replace(/[^a-z0-9\s-]/g, '')
          .trim()
          .replace(/\s+/g, '-') || 'document';
      const suggestedName =
        activeDoc.name && !activeDoc.name.startsWith('untitled')
          ? activeDoc.name
          : `${slugBase}.md`;

      try {
        const result = await saveMarkdownFileToDisk({
          suggestedName,
          currentPath: activeDoc.path,
          browserHandle: activeDoc.browserHandle,
          content: activeDoc.content,
          pendingMedia: activeDoc.pendingMedia,
          forceSaveAs,
        });

        if (!result.saved) return;

        setDocs((prev) =>
          prev.map((d) =>
            d.id === activeDoc.id
              ? {
                  ...d,
                  name: result.name,
                  path: result.path ?? d.path,
                  browserHandle: result.browserHandle ?? d.browserHandle,
                  savedContent: d.content,
                }
              : d
          )
        );
        if (result.path) {
          recordRecent([{ name: result.name, path: result.path }]);
        }
        setStatusNotice({
          kind: 'success',
          text: result.path ? `Saved to ${result.path}` : `Saved "${result.name}"`,
        });
      } catch (err) {
        setStatusNotice({
          kind: 'error',
          text: err instanceof Error ? err.message : 'Failed to save document.',
        });
      }
    },
    [activeDoc, compiled?.meta.title, recordRecent]
  );

  // Global keyboard shortcuts (Ctrl+O, Ctrl+N, Ctrl+S, Ctrl+Shift+S, Ctrl+E)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const mod = e.ctrlKey || e.metaKey;
      if (!mod) return;
      const key = e.key.toLowerCase();

      if (key === 'o') {
        e.preventDefault();
        void handleOpenFiles();
      } else if (key === 'n') {
        e.preventDefault();
        handleCreateNew();
      } else if (key === 's' && activeDoc) {
        e.preventDefault();
        void handleSaveDoc(e.shiftKey);
      } else if (key === 'e' && activeDoc) {
        e.preventDefault();
        setEditorOpen((prev) => !prev);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeDoc, handleCreateNew, handleOpenFiles, handleSaveDoc]);

  const insertSnippet = (snippet: string) => {
    const textarea = textareaRef.current;
    if (!textarea) {
      updateActiveContent((prev) => `${prev}\n${snippet}`);
      return;
    }
    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    updateActiveContent((prev) => `${prev.slice(0, start)}${snippet}${prev.slice(end)}`);
    window.requestAnimationFrame(() => {
      textarea.focus();
      const cursor = start + snippet.length;
      textarea.setSelectionRange(cursor, cursor);
    });
  };

  const attachMediaFiles = async (files: File[]) => {
    if (!activeDoc) return;
    const added: PendingMediaAttachment[] = [];
    const snippets: string[] = [];

    for (const file of files) {
      const filename = buildSafeMediaFilename(file);
      if (!filename) {
        setStatusNotice({
          kind: 'error',
          text: `Unsupported media "${file.name}". Use GIF, PNG, JPG, WebP, MP4, or WebM.`,
        });
        continue;
      }
      if (file.size === 0 || file.size > MAX_MEDIA_BYTES) {
        setStatusNotice({
          kind: 'error',
          text: `"${file.name}" exceeds the 8 MB limit.`,
        });
        continue;
      }
      const bytes = new Uint8Array(await file.arrayBuffer());
      const previewUrl = URL.createObjectURL(file);
      const label = file.type.startsWith('video/') ? 'Video animation' : 'Animation';

      added.push({
        filename,
        bytes,
        mimeType: file.type || 'application/octet-stream',
        previewUrl,
        byteSize: file.size,
      });
      snippets.push(`\n![${label}](./media/${filename})\n`);
    }

    if (added.length > 0) {
      setDocs((prev) =>
        prev.map((d) =>
          d.id === activeDoc.id
            ? { ...d, pendingMedia: [...d.pendingMedia, ...added] }
            : d
        )
      );
      insertSnippet(snippets.join(''));
      setStatusNotice(null);
    }
  };

  const handleEditorPaste = (e: ClipboardEvent<HTMLTextAreaElement>) => {
    const files: File[] = [];
    if (e.clipboardData.files && e.clipboardData.files.length > 0) {
      files.push(...Array.from(e.clipboardData.files));
    } else if (e.clipboardData.items) {
      for (const item of Array.from(e.clipboardData.items)) {
        if (item.kind === 'file') {
          const f = item.getAsFile();
          if (f) files.push(f);
        }
      }
    }
    if (files.length > 0) {
      e.preventDefault();
      void attachMediaFiles(files);
    }
  };

  const handleWindowFileDrop = async (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDraggingOverWindow(false);
    const dropped = Array.from(e.dataTransfer.files || []);
    const markdownFiles = dropped.filter((f) => /\.(md|markdown|tex|txt)$/i.test(f.name));
    if (markdownFiles.length > 0) {
      const opened: OpenedDiskFile[] = [];
      for (const f of markdownFiles) {
        opened.push({ name: f.name, content: await f.text() });
      }
      ingestOpenedFiles(opened);
    }
  };

  const handleEditorMediaDrop = async (e: DragEvent<HTMLElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDraggingMedia(false);
    setIsDraggingOverWindow(false);
    const dropped = Array.from(e.dataTransfer.files || []);
    const mdFiles = dropped.filter((f) => /\.(md|markdown|tex|txt)$/i.test(f.name));
    const mediaFiles = dropped.filter((f) => !/\.(md|markdown|tex|txt)$/i.test(f.name));

    if (mdFiles.length > 0) {
      const opened: OpenedDiskFile[] = [];
      for (const f of mdFiles) {
        opened.push({ name: f.name, content: await f.text() });
      }
      ingestOpenedFiles(opened);
    }
    if (mediaFiles.length > 0) {
      void attachMediaFiles(mediaFiles);
    }
  };

  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const isDirty = Boolean(activeDoc && activeDoc.content !== activeDoc.savedContent);

  const snippets: { label: string; text: string }[] = [
    {
      label: 'Equation',
      text: '\n\\begin{equation}\n\\int_{-\\infty}^\\infty e^{-x^2}\\dd{x} = \\sqrt{\\pi}\n\\label{eq:gaussian}\n\\end{equation}\n',
    },
    {
      label: 'Align',
      text: '\n\\begin{align*}\nf(x) &= \\sum_{n=0}^\\infty a_n x^n \\\\\n&= a_0 + a_1 x + \\O(x^2)\n\\end{align*}\n',
    },
    {
      label: 'Theorem',
      text: '\n:::theorem Name of Result\nLet $X$ be a Banach space. Then...\n:::\n',
    },
    {
      label: 'Proof',
      text: '\n:::proof\nObserve first that...\n:::\n',
    },
  ];

  // 1. Launcher View when no files are open yet
  if (!activeDoc || !compiled) {
    return (
      <main
        onDragOver={(e) => {
          e.preventDefault();
          setIsDraggingOverWindow(true);
        }}
        onDragLeave={() => setIsDraggingOverWindow(false)}
        onDrop={handleWindowFileDrop}
        className="mx-auto max-w-4xl px-4 py-12 sm:px-8 sm:py-16"
      >
        <div
          className={`rounded-md border p-8 sm:p-12 transition-colors ${
            isDraggingOverWindow
              ? 'border-[#1E3A8A] bg-[#EFF6FF]/60 dark:border-[#93C5FD] dark:bg-[#1E293B]/40'
              : 'border-[#D6CEBE] bg-[#F7F4EE] dark:border-[#322E28] dark:bg-[#191714]'
          }`}
        >
          <p className="text-xs font-medium uppercase tracking-widest text-[#57534E] dark:text-[#A8A29E]">
            {isTauri ? 'Linux Desktop Workspace' : 'Local File Workspace'}
          </p>
          <h1 className="font-latex-serif mt-2.5 text-3xl font-semibold text-[#1C1917] sm:text-4xl dark:text-[#F5F2EB]">
            Open or Create a Document
          </h1>
          <p className="font-latex-serif mt-3 max-w-[60ch] text-base leading-relaxed text-[#44403C] dark:text-[#C7C1B6]">
            Open Markdown or LaTeX files from your computer, or start a new monograph. Toggle the editor on to write with live KaTeX preview, or turn it off anytime to view files cleanly.
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => void handleOpenFiles(true)}
              className="inline-flex items-center gap-2 rounded-md bg-[#1C1917] px-5 py-2.5 text-sm font-medium text-[#FBF9F5] transition-colors hover:bg-[#292524] dark:bg-[#EAE6DF] dark:text-[#141311] dark:hover:bg-[#F5F2EB]"
            >
              <FolderOpen className="h-4 w-4" aria-hidden="true" />
              <span>Open Files…</span>
              <span className="font-latex-mono ml-1 text-[11px] opacity-70">Ctrl+O</span>
            </button>

            <button
              type="button"
              onClick={handleCreateNew}
              className="inline-flex items-center gap-2 rounded-md bg-[#1E3A8A] px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#1E40AF] dark:bg-[#93C5FD] dark:text-[#141311] dark:hover:bg-[#BFDBFE]"
            >
              <FilePlus className="h-4 w-4" aria-hidden="true" />
              <span>Create New</span>
              <span className="font-latex-mono ml-1 text-[11px] opacity-80">Ctrl+N</span>
            </button>

            <button
              type="button"
              onClick={() => void handleOpenFiles(false)}
              className="inline-flex items-center gap-2 rounded-md border border-[#D6CEBE] bg-[#FBF9F5] px-4 py-2.5 text-sm font-medium text-[#292524] transition-colors hover:bg-[#EFEAE0] dark:border-[#36322C] dark:bg-[#1B1916] dark:text-[#EAE6DF] dark:hover:bg-[#26231F]"
            >
              <Eye className="h-4 w-4" aria-hidden="true" />
              <span>Open View-Only…</span>
            </button>
          </div>

          <p className="mt-4 text-xs text-[#78716C] dark:text-[#8C857B]">
            Tip: You can also drag and drop <code className="font-latex-mono">.md</code> or{' '}
            <code className="font-latex-mono">.tex</code> files directly onto this window.
          </p>

          {statusNotice && (
            <p
              role="status"
              className={`mt-4 rounded border px-3 py-2 text-xs ${
                statusNotice.kind === 'error'
                  ? 'border-[#9A3412]/35 bg-[#FEF2F2] text-[#9A3412] dark:border-[#F87171]/35 dark:bg-[#2A1515] dark:text-[#FCA5A5]'
                  : 'border-[#D6CEBE] bg-[#FBF9F5] text-[#292524] dark:border-[#36322C] dark:bg-[#141311] dark:text-[#EAE6DF]'
              }`}
            >
              {statusNotice.text}
            </p>
          )}
        </div>

        {/* Recent Files (Tauri) */}
        {recentFiles.length > 0 && (
          <section className="mt-8">
            <div className="flex items-center justify-between border-b border-[#E7E2D8] pb-2 dark:border-[#2C2925]">
              <h2 className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-[#57534E] dark:text-[#A8A29E]">
                <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Recent Files</span>
              </h2>
              <button
                type="button"
                onClick={() => {
                  setRecentFiles([]);
                  writeRecentFiles([]);
                }}
                className="text-xs text-[#78716C] hover:text-[#1C1917] dark:hover:text-[#EAE6DF]"
              >
                Clear
              </button>
            </div>
            <ul className="divide-y divide-[#E7E2D8] dark:divide-[#2C2925]">
              {recentFiles.map((entry) => (
                <li key={entry.path} className="flex items-center justify-between gap-4 py-2.5">
                  <button
                    type="button"
                    onClick={() => void handleOpenRecent(entry)}
                    className="flex min-w-0 flex-1 items-center gap-2.5 text-left hover:text-[#1E3A8A] dark:hover:text-[#93C5FD]"
                  >
                    <FileText className="h-4 w-4 shrink-0 text-[#78716C]" aria-hidden="true" />
                    <span className="font-latex-serif truncate text-base font-medium">
                      {entry.name}
                    </span>
                    <span className="font-latex-mono hidden truncate text-xs text-[#78716C] sm:inline">
                      {entry.path}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </section>
        )}

        {/* Bundled Repository Posts (handy quick-open) */}
        {bundledPosts.length > 0 && (
          <section className="mt-8">
            <h2 className="border-b border-[#E7E2D8] pb-2 text-xs font-semibold uppercase tracking-widest text-[#57534E] dark:border-[#2C2925] dark:text-[#A8A29E]">
              Site Articles ({bundledPosts.length})
            </h2>
            <ul className="divide-y divide-[#E7E2D8] dark:divide-[#2C2925]">
              {bundledPosts.map((post) => (
                <li key={post.meta.slug} className="flex items-center justify-between gap-4 py-2.5">
                  <button
                    type="button"
                    onClick={() => handleOpenBundledPost(post)}
                    className="flex min-w-0 flex-1 items-baseline justify-between gap-3 text-left hover:text-[#1E3A8A] dark:hover:text-[#93C5FD]"
                  >
                    <span className="font-latex-serif truncate text-base font-medium">
                      {post.meta.title}
                    </span>
                    <span className="font-latex-mono shrink-0 text-xs text-[#78716C]">
                      {post.meta.date}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </section>
        )}
      </main>
    );
  }

  // 2. Active Workspace (File Drawer + Toggleable Editor + Typeset Reader)
  return (
    <main
      onDragOver={(e) => {
        e.preventDefault();
        setIsDraggingOverWindow(true);
      }}
      onDragLeave={() => setIsDraggingOverWindow(false)}
      onDrop={handleWindowFileDrop}
      className="mx-auto max-w-[1440px] px-3 py-4 sm:px-6 sm:py-6 print:max-w-none print:p-0"
    >
      {/* Top Desktop Workspace Action Bar */}
      <div className="no-print flex flex-wrap items-center justify-between gap-3 border-b border-[#D6CEBE] pb-3.5 dark:border-[#322E28]">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setSidebarOpen((v) => !v)}
            title={sidebarOpen ? 'Hide files sidebar' : 'Show files sidebar'}
            aria-label={sidebarOpen ? 'Hide files sidebar' : 'Show files sidebar'}
            className="inline-flex items-center justify-center rounded-md border border-[#D6CEBE] bg-[#FBF9F5] p-2 text-[#44403C] transition-colors hover:bg-[#EFEAE0] dark:border-[#36322C] dark:bg-[#1B1916] dark:text-[#D6D3CD] dark:hover:bg-[#26231F]"
          >
            {sidebarOpen ? (
              <PanelLeftClose className="h-4 w-4" aria-hidden="true" />
            ) : (
              <PanelLeftOpen className="h-4 w-4" aria-hidden="true" />
            )}
          </button>

          <button
            type="button"
            onClick={() => void handleOpenFiles()}
            className="inline-flex items-center gap-1.5 rounded-md border border-[#D6CEBE] bg-[#FBF9F5] px-3 py-1.5 text-xs font-medium text-[#292524] transition-colors hover:bg-[#EFEAE0] dark:border-[#36322C] dark:bg-[#1B1916] dark:text-[#EAE6DF] dark:hover:bg-[#26231F]"
          >
            <FolderOpen className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Open…</span>
          </button>

          <button
            type="button"
            onClick={handleCreateNew}
            className="inline-flex items-center gap-1.5 rounded-md border border-[#D6CEBE] bg-[#FBF9F5] px-3 py-1.5 text-xs font-medium text-[#292524] transition-colors hover:bg-[#EFEAE0] dark:border-[#36322C] dark:bg-[#1B1916] dark:text-[#EAE6DF] dark:hover:bg-[#26231F]"
          >
            <FilePlus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>New</span>
          </button>

          <span className="hidden h-4 w-px bg-[#D6CEBE] sm:inline-block dark:bg-[#322E28]" />

          <div className="hidden min-w-0 items-center gap-2 sm:flex">
            <span className="font-latex-mono max-w-[260px] truncate text-xs text-[#44403C] dark:text-[#C7C1B6]">
              {activeDoc.path || activeDoc.name}
            </span>
            {isDirty && (
              <span className="text-[11px] font-medium text-[#9A3412] dark:text-[#FCA5A5]">
                ● Unsaved
              </span>
            )}
          </div>
        </div>

        {/* Right Controls: Editor On/Off Toggle + Save + Print */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Prominent Editor Toggle (Turns Editor On or Off for View-Only mode) */}
          <div
            role="group"
            aria-label="Editor visibility"
            className="inline-flex items-center rounded-md border border-[#D6CEBE] bg-[#F2EDE3] p-0.5 dark:border-[#36322C] dark:bg-[#1E1C18]"
          >
            <button
              type="button"
              onClick={() => setEditorOpen(false)}
              aria-pressed={!editorOpen}
              className={`inline-flex items-center gap-1.5 rounded px-2.5 py-1 text-xs font-medium transition-colors ${
                !editorOpen
                  ? 'bg-[#FBF9F5] text-[#1C1917] shadow-xs dark:bg-[#2C2924] dark:text-[#F5F2EB]'
                  : 'text-[#57534E] hover:text-[#1C1917] dark:text-[#A8A29E] dark:hover:text-[#F5F2EB]'
              }`}
            >
              <Eye className="h-3.5 w-3.5" aria-hidden="true" />
              <span>View Only</span>
            </button>
            <button
              type="button"
              onClick={() => setEditorOpen(true)}
              aria-pressed={editorOpen}
              className={`inline-flex items-center gap-1.5 rounded px-2.5 py-1 text-xs font-medium transition-colors ${
                editorOpen
                  ? 'bg-[#1E3A8A] text-white shadow-xs dark:bg-[#93C5FD] dark:text-[#141311]'
                  : 'text-[#57534E] hover:text-[#1C1917] dark:text-[#A8A29E] dark:hover:text-[#F5F2EB]'
              }`}
            >
              <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Editor</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => void handleSaveDoc(false)}
            className="inline-flex items-center gap-1.5 rounded-md border border-[#D6CEBE] bg-[#FBF9F5] px-3 py-1.5 text-xs font-medium text-[#292524] transition-colors hover:bg-[#EFEAE0] dark:border-[#36322C] dark:bg-[#1B1916] dark:text-[#EAE6DF] dark:hover:bg-[#26231F]"
          >
            <Save className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Save</span>
          </button>

          <button
            type="button"
            onClick={() => void handleSaveDoc(true)}
            className="hidden sm:inline-flex items-center gap-1.5 rounded-md border border-[#D6CEBE] bg-[#FBF9F5] px-3 py-1.5 text-xs font-medium text-[#292524] transition-colors hover:bg-[#EFEAE0] dark:border-[#36322C] dark:bg-[#1B1916] dark:text-[#EAE6DF] dark:hover:bg-[#26231F]"
          >
            <span>Save As…</span>
          </button>

          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-md border border-[#D6CEBE] bg-[#FBF9F5] px-3 py-1.5 text-xs font-medium text-[#292524] transition-colors hover:bg-[#EFEAE0] dark:border-[#36322C] dark:bg-[#1B1916] dark:text-[#EAE6DF] dark:hover:bg-[#26231F]"
          >
            <Printer className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Print / PDF</span>
          </button>
        </div>
      </div>

      {statusNotice && (
        <div
          role="status"
          className={`no-print mt-3 flex items-center justify-between gap-2 rounded-md border px-3.5 py-2 text-xs ${
            statusNotice.kind === 'error'
              ? 'border-[#9A3412]/35 bg-[#FEF2F2] text-[#9A3412] dark:border-[#F87171]/35 dark:bg-[#2A1515] dark:text-[#FCA5A5]'
              : 'border-[#14532D]/30 bg-[#F0FDF4] text-[#14532D] dark:border-[#4ADE80]/30 dark:bg-[#13261A] dark:text-[#86EFAC]'
          }`}
        >
          <span>{statusNotice.text}</span>
          <button
            type="button"
            onClick={() => setStatusNotice(null)}
            aria-label="Dismiss notification"
            className="opacity-70 hover:opacity-100"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      )}

      {/* Workspace Body: Optional Open Files Drawer + Editor/Viewer */}
      <div
        className={`mt-4 grid grid-cols-1 gap-5 ${
          sidebarOpen ? 'lg:grid-cols-[230px_1fr]' : 'lg:grid-cols-1'
        } print:mt-0 print:block`}
      >
        {/* Left: Open Files Drawer */}
        {sidebarOpen && (
          <aside className="no-print rounded-md border border-[#E2DCCF] bg-[#F7F4EE] p-3 dark:border-[#2E2A24] dark:bg-[#181613]">
            <div className="flex items-center justify-between border-b border-[#E2DCCF] pb-2 dark:border-[#2E2A24]">
              <span className="text-[11px] font-semibold uppercase tracking-widest text-[#57534E] dark:text-[#A8A29E]">
                Open Files ({docs.length})
              </span>
              <button
                type="button"
                onClick={handleCreateNew}
                title="Create new document"
                className="text-xs font-medium text-[#1E3A8A] hover:underline dark:text-[#93C5FD]"
              >
                + New
              </button>
            </div>

            <ul className="mt-2 space-y-1">
              {docs.map((doc) => {
                const isActive = doc.id === activeDoc.id;
                const docDirty = doc.content !== doc.savedContent;
                return (
                  <li key={doc.id} className="group flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => setActiveDocId(doc.id)}
                      className={`flex min-w-0 flex-1 items-center gap-2 rounded px-2.5 py-1.5 text-left text-xs transition-colors ${
                        isActive
                          ? 'bg-[#FBF9F5] font-medium text-[#1C1917] shadow-xs dark:bg-[#2C2924] dark:text-[#F5F2EB]'
                          : 'text-[#57534E] hover:bg-[#EFEAE0]/70 hover:text-[#1C1917] dark:text-[#A8A29E] dark:hover:bg-[#24211C] dark:hover:text-[#F5F2EB]'
                      }`}
                    >
                      <FileText className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span className="truncate">{doc.name}</span>
                      {docDirty && (
                        <span
                          className="ml-auto shrink-0 text-[#9A3412] dark:text-[#FCA5A5]"
                          title="Unsaved changes"
                        >
                          ●
                        </span>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleCloseDoc(doc.id)}
                      aria-label={`Close ${doc.name}`}
                      className="rounded p-1 text-[#78716C] opacity-0 transition-opacity group-hover:opacity-100 hover:text-[#9A3412] dark:hover:text-[#FCA5A5]"
                    >
                      <X className="h-3 w-3" aria-hidden="true" />
                    </button>
                  </li>
                );
              })}
            </ul>

            {activeDoc.pendingMedia.length > 0 && (
              <div className="mt-5 border-t border-[#E2DCCF] pt-3 dark:border-[#2E2A24]">
                <p className="text-[11px] font-semibold uppercase tracking-widest text-[#57534E] dark:text-[#A8A29E]">
                  Attached Media
                </p>
                <ul className="mt-2 space-y-1">
                  {activeDoc.pendingMedia.map((m) => (
                    <li
                      key={m.filename}
                      className="flex items-center justify-between gap-1 text-[11px] text-[#57534E] dark:text-[#A8A29E]"
                    >
                      <span className="font-latex-mono truncate">{m.filename}</span>
                      <button
                        type="button"
                        aria-label={`Remove ${m.filename}`}
                        onClick={() => {
                          URL.revokeObjectURL(m.previewUrl);
                          setDocs((prev) =>
                            prev.map((d) =>
                              d.id === activeDoc.id
                                ? {
                                    ...d,
                                    pendingMedia: d.pendingMedia.filter(
                                      (p) => p.filename !== m.filename
                                    ),
                                  }
                                : d
                            )
                          );
                        }}
                        className="text-[#78716C] hover:text-[#9A3412] dark:hover:text-[#FCA5A5]"
                      >
                        <Trash2 className="h-3 w-3" aria-hidden="true" />
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </aside>
        )}

        {/* Right: Either Pop-up Split Editor+Preview OR Clean View-Only Reader */}
        {editorOpen ? (
          <div className="grid grid-cols-1 gap-5 xl:grid-cols-2 print:block">
            {/* Popped-up Editor Pane */}
            <section
              aria-label="Document editor"
              onDragOver={(e) => {
                e.preventDefault();
                setIsDraggingMedia(true);
              }}
              onDragLeave={() => setIsDraggingMedia(false)}
              onDrop={(e) => void handleEditorMediaDrop(e)}
              className={`no-print flex flex-col rounded-md border transition-colors ${
                isDraggingMedia
                  ? 'border-[#1E3A8A] bg-[#EFF6FF]/60 dark:border-[#93C5FD] dark:bg-[#1E293B]/40'
                  : 'border-[#D6CEBE] bg-[#F7F4EE] dark:border-[#2E2A24] dark:bg-[#181613]'
              }`}
            >
              {/* Compact Metadata Inputs */}
              <div className="grid grid-cols-1 gap-2 border-b border-[#E2DCCF] p-3 sm:grid-cols-3 dark:border-[#2E2A24]">
                <input
                  type="text"
                  value={compiled.meta.title}
                  onChange={(e) =>
                    updateActiveContent((prev) =>
                      updateFrontmatterField(prev, 'title', e.target.value)
                    )
                  }
                  placeholder="Title"
                  aria-label="Document title"
                  className="rounded border border-[#D6CEBE] bg-[#FBF9F5] px-2.5 py-1.5 text-xs text-[#1C1917] focus:border-[#1E3A8A] focus:outline-none dark:border-[#36322C] dark:bg-[#141311] dark:text-[#EAE6DF] dark:focus:border-[#93C5FD]"
                />
                <input
                  type="text"
                  value={compiled.meta.author}
                  onChange={(e) =>
                    updateActiveContent((prev) =>
                      updateFrontmatterField(prev, 'author', e.target.value)
                    )
                  }
                  placeholder="Author"
                  aria-label="Document author"
                  className="rounded border border-[#D6CEBE] bg-[#FBF9F5] px-2.5 py-1.5 text-xs text-[#1C1917] focus:border-[#1E3A8A] focus:outline-none dark:border-[#36322C] dark:bg-[#141311] dark:text-[#EAE6DF] dark:focus:border-[#93C5FD]"
                />
                <input
                  type="text"
                  value={compiled.meta.topic || ''}
                  onChange={(e) =>
                    updateActiveContent((prev) =>
                      updateFrontmatterField(prev, 'topic', e.target.value)
                    )
                  }
                  placeholder="Topic (optional)"
                  aria-label="Document topic"
                  className="rounded border border-[#D6CEBE] bg-[#FBF9F5] px-2.5 py-1.5 text-xs text-[#1C1917] focus:border-[#1E3A8A] focus:outline-none dark:border-[#36322C] dark:bg-[#141311] dark:text-[#EAE6DF] dark:focus:border-[#93C5FD]"
                />
              </div>

              {/* LaTeX Snippet & Media Toolbar */}
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2DCCF] px-3 py-2 dark:border-[#2E2A24]">
                <div className="flex flex-wrap items-center gap-1.5">
                  {snippets.map((item) => (
                    <button
                      key={item.label}
                      type="button"
                      onClick={() => insertSnippet(item.text)}
                      className="rounded border border-[#D6CEBE] bg-[#FBF9F5] px-2 py-1 text-xs font-medium text-[#292524] transition-colors hover:bg-[#EFEAE0] dark:border-[#36322C] dark:bg-[#22201C] dark:text-[#EAE6DF] dark:hover:bg-[#2D2A25]"
                    >
                      + {item.label}
                    </button>
                  ))}

                  <button
                    type="button"
                    onClick={() => mediaInputRef.current?.click()}
                    className="inline-flex items-center gap-1 rounded border border-[#1E3A8A]/40 bg-[#FBF9F5] px-2 py-1 text-xs font-medium text-[#1E3A8A] transition-colors hover:bg-[#EFF6FF] dark:border-[#93C5FD]/40 dark:bg-[#22201C] dark:text-[#93C5FD] dark:hover:bg-[#1E293B]"
                  >
                    <Film className="h-3 w-3" aria-hidden="true" />
                    <span>+ GIF / Video</span>
                  </button>

                  <input
                    ref={mediaInputRef}
                    type="file"
                    accept="image/gif,image/png,image/jpeg,image/webp,video/mp4,video/webm"
                    multiple
                    className="hidden"
                    onChange={(e) => {
                      if (e.target.files && e.target.files.length > 0) {
                        void attachMediaFiles(Array.from(e.target.files));
                        e.target.value = '';
                      }
                    }}
                  />
                </div>

                <button
                  type="button"
                  onClick={() => setEditorOpen(false)}
                  title="Turn off editor to view document only (Ctrl+E)"
                  className="text-xs font-medium text-[#57534E] hover:text-[#1C1917] dark:text-[#A8A29E] dark:hover:text-[#F5F2EB]"
                >
                  Hide Editor
                </button>
              </div>

              <textarea
                ref={textareaRef}
                value={activeDoc.content}
                onChange={(e) => updateActiveContent(() => e.target.value)}
                onPaste={handleEditorPaste}
                spellCheck={false}
                aria-label="Markdown and LaTeX source editor"
                className="min-h-[540px] w-full flex-1 resize-y bg-transparent p-4 font-latex-mono text-xs leading-relaxed text-[#1C1917] focus:outline-none dark:text-[#E7E3DC]"
              />
            </section>

            {/* Live Typeset Document */}
            <section
              aria-label="Typeset preview"
              className="rounded-md border border-[#D6CEBE] bg-[#FBF9F5] p-6 sm:p-8 xl:max-h-[720px] xl:overflow-y-auto print:border-0 print:bg-white print:p-0 print:max-h-none print:overflow-visible dark:border-[#2E2A24] dark:bg-[#141311]"
            >
              <table className="print-layout-table" role="presentation">
                <thead className="print-layout-thead" aria-hidden="true">
                  <tr className="print-layout-tr">
                    <td className="print-layout-td-spacer">
                      <div className="print-page-spacer-top" />
                    </td>
                  </tr>
                </thead>
                <tfoot className="print-layout-tfoot" aria-hidden="true">
                  <tr className="print-layout-tr">
                    <td className="print-layout-td-spacer">
                      <div className="print-page-spacer-bottom" />
                    </td>
                  </tr>
                </tfoot>
                <tbody className="print-layout-tbody">
                  <tr className="print-layout-tr">
                    <td className="print-layout-td">
                      <div className="print-article-sheet">
                        <header className="border-b border-[#D6CEBE] pb-5 text-center dark:border-[#322E28] print:border-[#1c1917]">
                          <p className="text-xs text-[#57534E] dark:text-[#A8A29E] print:text-[#44403c]">
                            {compiled.meta.topic ? `${compiled.meta.topic} · ` : ''}
                            {formatAcademicDate(compiled.meta.date)}
                          </p>
                          <h1 className="font-latex-serif mt-2 text-3xl font-semibold text-[#1C1917] dark:text-[#F5F2EB] print:text-[21pt] print:text-black">
                            {compiled.meta.title}
                          </h1>
                          {compiled.meta.subtitle && (
                            <p className="font-latex-serif mt-1.5 text-base italic text-[#57534E] dark:text-[#C7C1B6] print:text-[#333333]">
                              {compiled.meta.subtitle}
                            </p>
                          )}
                          <p className="font-latex-serif mt-2.5 text-sm text-[#44403C] dark:text-[#D6D3CD] print:text-black">
                            {compiled.meta.author}
                            <span className="no-print">
                              {' '}
                              · {compiled.equationCount} display equations
                            </span>
                          </p>
                          {compiled.meta.abstract && (
                            <p className="font-latex-serif mt-4 border-t border-[#E7E2D8] pt-3 text-left text-sm leading-relaxed text-[#292524] dark:border-[#2C2925] dark:text-[#D6D3CD] print:text-black">
                              <span className="font-latex-sans mr-1.5 text-xs font-semibold uppercase tracking-wider">
                                Abstract.
                              </span>
                              {compiled.meta.abstract}
                            </p>
                          )}
                        </header>

                        <div className="mt-6">
                          <MathContent html={compiled.html} dropCap />
                        </div>
                      </div>
                    </td>
                  </tr>
                </tbody>
              </table>
            </section>
          </div>
        ) : (
          /* View-Only Reader Mode (Editor completely off) */
          <div className="rounded-md border border-[#E2DCCF] bg-[#FBF9F5] px-5 py-8 sm:px-10 sm:py-10 print:border-0 print:bg-white print:p-0 dark:border-[#2E2A24] dark:bg-[#141311]">
            <table className="print-layout-table" role="presentation">
              <thead className="print-layout-thead" aria-hidden="true">
                <tr className="print-layout-tr">
                  <td className="print-layout-td-spacer">
                    <div className="print-page-spacer-top" />
                  </td>
                </tr>
              </thead>
              <tfoot className="print-layout-tfoot" aria-hidden="true">
                <tr className="print-layout-tr">
                  <td className="print-layout-td-spacer">
                    <div className="print-page-spacer-bottom" />
                  </td>
                </tr>
              </tfoot>
              <tbody className="print-layout-tbody">
                <tr className="print-layout-tr">
                  <td className="print-layout-td">
                    <div className="print-article-sheet">
                      <header className="mx-auto max-w-[68ch] border-b border-[#D6CEBE] pb-7 text-center dark:border-[#322E28] print:max-w-none print:border-[#1c1917] print:pb-5">
                        <p className="text-xs text-[#57534E] dark:text-[#A8A29E] print:text-[#44403c]">
                          {compiled.meta.topic ? `${compiled.meta.topic} · ` : ''}
                          {formatAcademicDate(compiled.meta.date)}
                        </p>
                        <h1
                          className="font-latex-serif mt-3 text-[clamp(1.85rem,3.5vw,2.65rem)] font-semibold leading-[1.15] text-[#1C1917] dark:text-[#F5F2EB] print:text-[21pt] print:text-black"
                          style={{ textWrap: 'balance' }}
                        >
                          {compiled.meta.title}
                        </h1>
                        {compiled.meta.subtitle && (
                          <p className="font-latex-serif mt-2.5 text-lg italic text-[#57534E] dark:text-[#C7C1B6] print:text-[#333333]">
                            {compiled.meta.subtitle}
                          </p>
                        )}
                        <p className="font-latex-serif mt-4 text-base text-[#292524] dark:text-[#D6D3CD] print:text-black">
                          {compiled.meta.author}
                          <span className="no-print text-sm text-[#57534E] dark:text-[#A8A29E]">
                            {' '}
                            · {compiled.readingMinutes} min read · {compiled.equationCount} display equations
                          </span>
                        </p>
                        {compiled.meta.abstract && (
                          <div className="mt-6 border-t border-[#E7E2D8] pt-4 text-left dark:border-[#2C2925] print:border-[#d6cebe]">
                            <p className="font-latex-serif text-[1.02rem] leading-relaxed text-[#292524] dark:text-[#D6D3CD] print:text-black">
                              <span className="font-latex-sans mr-2 text-xs font-semibold uppercase tracking-wider">
                                Abstract.
                              </span>
                              {compiled.meta.abstract}
                            </p>
                          </div>
                        )}
                      </header>

                      <div className="mt-8 lg:grid lg:grid-cols-[minmax(0,68ch)_200px] lg:justify-center lg:gap-10 print:mt-6 print:block">
                        <div className="mx-auto w-full max-w-[68ch] lg:mx-0 print:max-w-none">
                          <MathContent html={compiled.html} dropCap />
                        </div>

                        {compiled.toc.length > 0 && (
                          <aside className="no-print hidden lg:block">
                            <div className="sticky top-24 border-t border-[#E7E2D8] pt-4 dark:border-[#2C2925]">
                              <h2 className="text-xs font-semibold uppercase tracking-widest text-[#57534E] dark:text-[#A8A29E]">
                                Contents
                              </h2>
                              <nav aria-label="Document sections" className="mt-3 space-y-2">
                                {compiled.toc.map((heading) => (
                                  <button
                                    key={heading.id}
                                    type="button"
                                    onClick={() => scrollToSection(heading.id)}
                                    className={`block w-full text-left font-latex-serif text-sm leading-snug text-[#44403C] transition-colors hover:text-[#1E3A8A] dark:text-[#C7C1B6] dark:hover:text-[#93C5FD] ${
                                      heading.level === 3 ? 'pl-3 text-xs' : ''
                                    }`}
                                  >
                                    <span dangerouslySetInnerHTML={{ __html: heading.html }} />
                                  </button>
                                ))}
                              </nav>
                            </div>
                          </aside>
                        )}
                      </div>
                    </div>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        )}
      </div>
    </main>
  );
}
