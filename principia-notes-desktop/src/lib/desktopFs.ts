import { isTauri } from '@tauri-apps/api/core';
import { open as tauriOpenDialog, save as tauriSaveDialog } from '@tauri-apps/plugin-dialog';
import { mkdir, readFile, readTextFile, writeFile, writeTextFile } from '@tauri-apps/plugin-fs';
import { MediaPreviewMap } from './latexMarkdown';

export interface OpenedDiskFile {
  name: string;
  path?: string;
  content: string;
  mediaPreviews?: MediaPreviewMap;
  browserHandle?: FileSystemFileHandle;
}

export interface PendingMediaAttachment {
  filename: string;
  bytes: Uint8Array;
  mimeType: string;
  previewUrl: string;
  byteSize: number;
}

const MIME_BY_EXT: Record<string, string> = {
  gif: 'image/gif',
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  webp: 'image/webp',
  svg: 'image/svg+xml',
  mp4: 'video/mp4',
  webm: 'video/webm',
  mov: 'video/quicktime',
};

export function isDesktopTauri(): boolean {
  try {
    return typeof window !== 'undefined' && isTauri();
  } catch {
    return false;
  }
}

export function getParentDir(filePath: string): string {
  const idx = Math.max(filePath.lastIndexOf('/'), filePath.lastIndexOf('\\'));
  return idx >= 0 ? filePath.slice(0, idx) : '';
}

export function joinPath(dir: string, rel: string): string {
  const sep = dir.includes('\\') ? '\\' : '/';
  const cleanDir = dir.replace(/[/\\]+$/, '');
  const cleanRel = rel.replace(/^\.[\\/]/, '').replace(/^[/\\]+/, '');
  return cleanDir ? `${cleanDir}${sep}${cleanRel}` : cleanRel;
}

export function getFileName(filePath: string): string {
  const parts = filePath.split(/[/\\]/);
  return parts[parts.length - 1] || 'untitled.md';
}

function extractRelativeMediaRefs(markdown: string): string[] {
  const refs = new Set<string>();
  const mdRegex = /!\[[^\]]*\]\(([^)\s]+)(?:\s+"[^"]*")?\)/g;
  const htmlRegex = /<(?:img|video)\b[^>]*\bsrc="([^"]+)"/g;

  for (const match of markdown.matchAll(mdRegex)) {
    const href = match[1].trim();
    if (href && !/^(?:https?:|data:|blob:|\/)/i.test(href)) {
      refs.add(href.replace(/^\.\//, ''));
    }
  }
  for (const match of markdown.matchAll(htmlRegex)) {
    const href = match[1].trim();
    if (href && !/^(?:https?:|data:|blob:|\/)/i.test(href)) {
      refs.add(href.replace(/^\.\//, ''));
    }
  }
  return Array.from(refs);
}

export async function resolveTauriMediaForFile(
  filePath: string,
  markdown: string
): Promise<MediaPreviewMap> {
  if (!isDesktopTauri()) return {};
  const dir = getParentDir(filePath);
  if (!dir) return {};

  const refs = extractRelativeMediaRefs(markdown);
  const map: MediaPreviewMap = {};

  for (const rel of refs) {
    if (rel.includes('..')) continue;
    const absPath = joinPath(dir, rel);
    try {
      const bytes = await readFile(absPath);
      const ext = rel.split('.').pop()?.toLowerCase() || '';
      const mimeType = MIME_BY_EXT[ext] || 'application/octet-stream';
      const blob = new Blob([bytes], { type: mimeType });
      map[rel] = {
        url: URL.createObjectURL(blob),
        mimeType,
      };
    } catch {
      // Asset may not exist locally; leave unresolved
    }
  }
  return map;
}

export async function openPathInTauri(filePath: string): Promise<OpenedDiskFile> {
  const content = await readTextFile(filePath);
  const mediaPreviews = await resolveTauriMediaForFile(filePath, content);
  return {
    name: getFileName(filePath),
    path: filePath,
    content,
    mediaPreviews,
  };
}

interface PickerWindow extends Window {
  showOpenFilePicker?: (opts?: unknown) => Promise<FileSystemFileHandle[]>;
  showSaveFilePicker?: (opts?: unknown) => Promise<FileSystemFileHandle>;
}

function browserFileInputOpen(): Promise<OpenedDiskFile[]> {
  return new Promise((resolve) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.md,.markdown,.tex,.txt';
    input.multiple = true;
    input.onchange = async () => {
      const files = Array.from(input.files || []);
      const results: OpenedDiskFile[] = [];
      for (const file of files) {
        const content = await file.text();
        results.push({ name: file.name, content });
      }
      resolve(results);
    };
    input.oncancel = () => resolve([]);
    input.click();
  });
}

export async function openMarkdownFilesFromDisk(): Promise<OpenedDiskFile[]> {
  if (isDesktopTauri()) {
    const selected = await tauriOpenDialog({
      multiple: true,
      directory: false,
      title: 'Open Markdown or LaTeX Document',
      filters: [
        {
          name: 'Markdown & LaTeX',
          extensions: ['md', 'markdown', 'tex', 'txt'],
        },
      ],
    });

    if (!selected) return [];
    const paths = Array.isArray(selected) ? selected : [selected];
    const results: OpenedDiskFile[] = [];
    for (const p of paths) {
      if (typeof p === 'string') {
        results.push(await openPathInTauri(p));
      }
    }
    return results;
  }

  const w = window as PickerWindow;
  if (typeof w.showOpenFilePicker === 'function') {
    try {
      const handles = await w.showOpenFilePicker({
        multiple: true,
        types: [
          {
            description: 'Markdown & LaTeX Documents',
            accept: {
              'text/markdown': ['.md', '.markdown'],
              'text/plain': ['.tex', '.txt'],
            },
          },
        ],
      });
      const results: OpenedDiskFile[] = [];
      for (const handle of handles) {
        const file = await handle.getFile();
        results.push({
          name: file.name,
          content: await file.text(),
          browserHandle: handle,
        });
      }
      return results;
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        return [];
      }
      // Fallback when iframe blocks File System Access API
      return browserFileInputOpen();
    }
  }

  return browserFileInputOpen();
}

export async function saveMarkdownFileToDisk(opts: {
  suggestedName: string;
  currentPath?: string;
  browserHandle?: FileSystemFileHandle;
  content: string;
  pendingMedia?: PendingMediaAttachment[];
  forceSaveAs?: boolean;
}): Promise<{
  saved: boolean;
  path?: string;
  name: string;
  browserHandle?: FileSystemFileHandle;
}> {
  const { suggestedName, currentPath, browserHandle, content, pendingMedia = [], forceSaveAs } =
    opts;

  if (isDesktopTauri()) {
    let targetPath = !forceSaveAs ? currentPath : undefined;
    if (!targetPath) {
      const chosen = await tauriSaveDialog({
        title: 'Save Document',
        defaultPath: currentPath || suggestedName,
        filters: [
          {
            name: 'Markdown Document',
            extensions: ['md', 'markdown', 'tex', 'txt'],
          },
        ],
      });
      if (!chosen) {
        return { saved: false, name: suggestedName };
      }
      targetPath = chosen;
    }

    await writeTextFile(targetPath, content);

    // Persist any pasted/dropped media referenced in this document to ./media/ next to the .md file
    const referenced = pendingMedia.filter((m) => content.includes(m.filename));
    if (referenced.length > 0) {
      const dir = getParentDir(targetPath);
      if (dir) {
        const mediaDir = joinPath(dir, 'media');
        await mkdir(mediaDir, { recursive: true });
        for (const item of referenced) {
          await writeFile(joinPath(mediaDir, item.filename), item.bytes);
        }
      }
    }

    return {
      saved: true,
      path: targetPath,
      name: getFileName(targetPath),
    };
  }

  // Browser File System Access API if handle already exists or supported outside restricted iframe
  const w = window as PickerWindow;
  if (browserHandle && !forceSaveAs) {
    const writable = await browserHandle.createWritable();
    await writable.write(content);
    await writable.close();
    return { saved: true, name: browserHandle.name, browserHandle };
  }

  if (typeof w.showSaveFilePicker === 'function') {
    try {
      const handle = await w.showSaveFilePicker({
        suggestedName,
        types: [
          {
            description: 'Markdown Document',
            accept: { 'text/markdown': ['.md'] },
          },
        ],
      });
      const writable = await handle.createWritable();
      await writable.write(content);
      await writable.close();
      return { saved: true, name: handle.name, browserHandle: handle };
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        return { saved: false, name: suggestedName };
      }
      // Fall through to standard browser download
    }
  }

  const blob = new Blob([content], { type: 'text/markdown;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = suggestedName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
  return { saved: true, name: suggestedName };
}
