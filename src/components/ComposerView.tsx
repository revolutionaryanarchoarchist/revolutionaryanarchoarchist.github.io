import {
  ArrowLeft,
  BookOpenCheck,
  Check,
  CloudUpload,
  Copy,
  Download,
  Eye,
  EyeOff,
  Film,
  Lock,
  RotateCcw,
  Save,
  Settings2,
  X,
} from 'lucide-react';
import { ClipboardEvent, DragEvent, FormEvent, useEffect, useMemo, useRef, useState } from 'react';
import { compileLatexMarkdown, MediaPreviewMap } from '../lib/latexMarkdown';
import { BlogPostEntry, formatAcademicDate } from '../lib/posts';
import { siteConfig } from '../siteConfig';
import { MathContent } from './MathContent';

const DEFAULT_DRAFT = `---
title: "Stirling's Approximation via Laplace's Method"
subtitle: "Asymptotic analysis of the Gamma integral"
author: "Contributing Author"
date: "2026-11-30"
abstract: "We derive Stirling's asymptotic formula for $n!$ by localizing the Euler Gamma integral around its stationary point and expanding the exponent to quadratic order."
keywords: ["Asymptotics", "Gamma Function", "Laplace Method"]
---

## 1. Integral Representation

For every positive integer $n \\ge 1$, Euler's Gamma integral gives

\\begin{equation}
n! = \\Gamma(n+1) = \\int_0^\\infty t^n e^{-t}\\dd{t}.
\\label{eq:gamma}
\\end{equation}

Substituting $t = n u$ centers the peak of the integrand at $u = 1$:

\\begin{align}
n! &= n^{n+1} \\int_0^\\infty e^{n(\\log u - u)}\\dd{u} \\nonumber \\\\
&= n^{n+1} e^{-n} \\int_{-1}^\\infty \\exp\\!\\Bigl(n\\bigl[\\log(1+s) - s\\bigr]\\Bigr)\\dd{s}.
\\label{eq:shifted}
\\end{align}

## 2. Quadratic Expansion and Gaussian Limit

:::theorem Stirling's Formula
As $n \\to \\infty$, the factorial satisfies
$$
n! \\sim \\sqrt{2\\pi n}\\left(\\frac{n}{e}\\right)^n.
$$
:::

:::proof
Near $s = 0$, Taylor's theorem yields $\\log(1 + s) - s = -\\frac{s^2}{2} + \\O(s^3)$. Rescaling $s = v / \\sqrt{n}$ in \\eqref{eq:shifted} transforms the integral into
$$
\\int_{-\\sqrt{n}}^\\infty \\exp\\!\\left(-\\frac{v^2}{2} + \\O\\!\\left(\\frac{v^3}{\\sqrt{n}}\\right)\\right) \\frac{\\mathrm{d}v}{\\sqrt{n}} \\sim \\frac{1}{\\sqrt{n}} \\int_{-\\infty}^\\infty e^{-v^2/2}\\dd{v} = \\sqrt{\\frac{2\\pi}{n}}.
$$
Multiplying by the prefactor $n^{n+1} e^{-n}$ from \\eqref{eq:shifted} completes the derivation.[^1]
:::

[^1]: Careful domination on $[-1, \\infty)$ justifies exchanging the limit $n \\to \\infty$ with the integral via Lebesgue's dominated convergence theorem.
`;

const PERSIAN_DRAFT = `---
title: "تقریب استرلینگ با روش لاپلاس"
subtitle: "تحلیل مجانبی انتگرال گاما"
author: "نویسنده مهمان"
date: "2026-11-30"
dir: "rtl"
lang: "fa"
abstract: "در این یادداشت، فرمول مجانبی استرلینگ را برای $n!$ با جای‌گزینی نقطهٔ مانا در انتگرال گامای اویلر و بسط مرتبهٔ دوم به‌دست می‌آوریم."
keywords: ["تحلیل مجانبی", "تابع گاما", "روش لاپلاس"]
---

## ۱. نمایش انتگرالی

برای هر عدد صحیح مثبت $n \\ge 1$، انتگرال گامای اویلر به صورت زیر است:

\\begin{equation}
n! = \\Gamma(n+1) = \\int_0^\\infty t^n e^{-t}\\dd{t}.
\\label{eq:gamma-fa}
\\end{equation}

با تغییر متغیر $t = n u$، قلهٔ انتگرال‌ده در نقطهٔ $u = 1$ متمرکز می‌شود:

\\begin{align}
n! &= n^{n+1} \\int_0^\\infty e^{n(\\log u - u)}\\dd{u} \\nonumber \\\\
&= n^{n+1} e^{-n} \\int_{-1}^\\infty \\exp\\!\\Bigl(n\\bigl[\\log(1+s) - s\\bigr]\\Bigr)\\dd{s}.
\\label{eq:shifted-fa}
\\end{align}

## ۲. بسط درجه‌دوم و حد گوسی

:::theorem فرمول استرلینگ
وقتی $n \\to \\infty$، فاکتوریل در رابطهٔ مجانبی زیر صدق می‌کند:
$$
n! \\sim \\sqrt{2\\pi n}\\left(\\frac{n}{e}\\right)^n.
$$
:::

:::proof
در همسایگی $s = 0$، بسط تیلور می‌دهد $\\log(1 + s) - s = -\\frac{s^2}{2} + \\O(s^3)$. با تغییر مقیاس $s = v / \\sqrt{n}$ در \\eqref{eq:shifted-fa} خواهیم داشت:
$$
\\int_{-\\sqrt{n}}^\\infty \\exp\\!\\left(-\\frac{v^2}{2} + \\O\\!\\left(\\frac{v^3}{\\sqrt{n}}\\right)\\right) \\frac{\\mathrm{d}v}{\\sqrt{n}} \\sim \\frac{1}{\\sqrt{n}} \\int_{-\\infty}^\\infty e^{-v^2/2}\\dd{v} = \\sqrt{\\frac{2\\pi}{n}}.
$$
با ضرب کردن عامل پیشین $n^{n+1} e^{-n}$ از \\eqref{eq:shifted-fa}، اثبات کامل می‌شود.[^1]
:::

[^1]: کران‌دار بودن یکنواخت انتگرال‌ده روی $[-1, \\infty)$ جایگزینی حد و انتگرال را با قضیهٔ همگرایی مغلوب لبگ توجیه می‌کند.
`;

const CUSTOM_WORKER_KEY = 'principia-custom-worker-url';
const MAX_MEDIA_BYTES = 8 * 1024 * 1024;
const MIME_TO_EXT: Record<string, string> = {
  'image/gif': 'gif',
  'image/png': 'png',
  'image/jpeg': 'jpg',
  'image/webp': 'webp',
  'video/mp4': 'mp4',
  'video/webm': 'webm',
};

interface AttachedMedia {
  filename: string;
  contentBase64: string;
  mimeType: string;
  previewUrl: string;
  byteSize: number;
}

function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  const chunkSize = 0x8000;
  let binary = '';
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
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

function isValidWorkerOrigin(urlStr: string): boolean {
  try {
    const parsed = new URL(urlStr);
    return (
      parsed.protocol === 'https:' ||
      (parsed.protocol === 'http:' &&
        (parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1'))
    );
  } catch {
    return false;
  }
}

interface ComposerViewProps {
  existingTopics: string[];
  onPublishLocal: (slug: string, rawSource: string) => void;
  editingPost?: BlogPostEntry;
  editPassword?: string | null;
  onUnlockEdit?: (password: string) => void;
  onLockEdit?: () => void;
  onCancelEdit?: () => void;
}

export function ComposerView({
  existingTopics,
  onPublishLocal,
  editingPost,
  editPassword,
  onUnlockEdit,
  onLockEdit,
  onCancelEdit,
}: ComposerViewProps) {
  const [source, setSource] = useState<string>(() => editingPost?.rawSource || DEFAULT_DRAFT);
  const [mobileTab, setMobileTab] = useState<'edit' | 'preview'>('edit');
  const [copied, setCopied] = useState<boolean>(false);
  const [creatingTopic, setCreatingTopic] = useState<boolean>(false);
  const [attachedMedia, setAttachedMedia] = useState<AttachedMedia[]>([]);
  const [isDragging, setIsDragging] = useState<boolean>(false);

  const [passwordInput, setPasswordInput] = useState<string>('');
  const [showPassword, setShowPassword] = useState<boolean>(false);
  const [verifyingPassword, setVerifyingPassword] = useState<boolean>(false);
  const [authError, setAuthError] = useState<string>('');
  const [articlePassword, setArticlePassword] = useState<string>('');
  const [showArticlePassword, setShowArticlePassword] = useState<boolean>(false);

  const [customWorkerUrl, setCustomWorkerUrl] = useState<string>(() => {
    if (typeof window === 'undefined') return '';
    return window.localStorage.getItem(CUSTOM_WORKER_KEY) || '';
  });
  const [showWorkerConfig, setShowWorkerConfig] = useState<boolean>(false);
  const [publishState, setPublishState] = useState<{
    status: 'idle' | 'submitting' | 'success' | 'error';
    message?: string;
  }>({ status: 'idle' });

  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const attachedMediaRef = useRef<AttachedMedia[]>(attachedMedia);
  attachedMediaRef.current = attachedMedia;

  useEffect(() => {
    for (const item of attachedMediaRef.current) {
      URL.revokeObjectURL(item.previewUrl);
    }
    setAttachedMedia([]);
    setCreatingTopic(false);
    setPublishState({ status: 'idle' });
    setAuthError('');
    setPasswordInput('');
    setArticlePassword('');
    setSource(editingPost?.rawSource || DEFAULT_DRAFT);
  }, [editingPost?.meta.slug, editingPost?.rawSource]);

  useEffect(() => {
    return () => {
      for (const item of attachedMediaRef.current) {
        URL.revokeObjectURL(item.previewUrl);
      }
    };
  }, []);

  const mediaPreviewMap = useMemo<MediaPreviewMap>(() => {
    const map: MediaPreviewMap = {};
    for (const item of attachedMedia) {
      map[`media/${item.filename}`] = {
        url: item.previewUrl,
        mimeType: item.mimeType,
      };
    }
    return map;
  }, [attachedMedia]);

  const compiled = useMemo(
    () => compileLatexMarkdown(source, 'custom-draft', mediaPreviewMap),
    [source, mediaPreviewMap]
  );
  const currentTopic = compiled.meta.topic || '';
  const isRtl = compiled.meta.dir === 'rtl';

  const handleDirectionSwitch = (targetDir: 'ltr' | 'rtl') => {
    if (targetDir === 'rtl') {
      if (source.trim() === DEFAULT_DRAFT.trim()) {
        setSource(PERSIAN_DRAFT);
        return;
      }
      setSource((prev) => {
        const withDir = updateFrontmatterField(prev, 'dir', 'rtl');
        return updateFrontmatterField(withDir, 'lang', 'fa');
      });
    } else {
      if (source.trim() === PERSIAN_DRAFT.trim()) {
        setSource(DEFAULT_DRAFT);
        return;
      }
      setSource((prev) => {
        const withDir = updateFrontmatterField(prev, 'dir', 'ltr');
        return updateFrontmatterField(withDir, 'lang', 'en');
      });
    }
  };

  const effectiveWorkerUrl = (siteConfig.publishWorkerUrl || customWorkerUrl).replace(/\/+$/, '');

  const selectValue = creatingTopic
    ? '__new__'
    : currentTopic && existingTopics.includes(currentTopic)
      ? currentTopic
      : currentTopic
        ? '__new__'
        : '';

  const handleTopicSelect = (val: string) => {
    if (val === '__new__') {
      setCreatingTopic(true);
      return;
    }
    setCreatingTopic(false);
    setSource((prev) => updateFrontmatterField(prev, 'topic', val));
  };

  const handleCustomTopicChange = (val: string) => {
    setSource((prev) => updateFrontmatterField(prev, 'topic', val));
  };

  const insertSnippet = (snippet: string) => {
    const textarea = textareaRef.current;
    if (!textarea) {
      setSource((prev) => `${prev}\n${snippet}`);
      return;
    }
    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    setSource((prev) => `${prev.slice(0, start)}${snippet}${prev.slice(end)}`);
    window.requestAnimationFrame(() => {
      textarea.focus();
      const cursor = start + snippet.length;
      textarea.setSelectionRange(cursor, cursor);
    });
  };

  const processMediaFiles = async (files: File[]) => {
    const snippets: string[] = [];
    const added: AttachedMedia[] = [];

    for (const file of files) {
      const filename = buildSafeMediaFilename(file);
      if (!filename) {
        setPublishState({
          status: 'error',
          message: `Unsupported file "${file.name}". Use GIF, PNG, JPG, WebP, MP4, or WebM.`,
        });
        continue;
      }
      if (file.size === 0 || file.size > MAX_MEDIA_BYTES) {
        setPublishState({
          status: 'error',
          message: `"${file.name}" exceeds the 8 MB upload limit.`,
        });
        continue;
      }

      const buffer = await file.arrayBuffer();
      const contentBase64 = arrayBufferToBase64(buffer);
      const previewUrl = URL.createObjectURL(file);
      const label = file.type.startsWith('video/') ? 'Video animation' : 'Animation';

      added.push({
        filename,
        contentBase64,
        mimeType: file.type || 'application/octet-stream',
        previewUrl,
        byteSize: file.size,
      });
      snippets.push(`\n![${label}](./media/${filename})\n`);
    }

    if (added.length > 0) {
      setAttachedMedia((prev) => [...prev, ...added]);
      insertSnippet(snippets.join(''));
      setPublishState({ status: 'idle' });
    }
  };

  const handlePaste = (e: ClipboardEvent<HTMLTextAreaElement>) => {
    const clipboardFiles: File[] = [];
    if (e.clipboardData.files && e.clipboardData.files.length > 0) {
      clipboardFiles.push(...Array.from(e.clipboardData.files));
    } else if (e.clipboardData.items) {
      for (const item of Array.from(e.clipboardData.items)) {
        if (item.kind === 'file') {
          const file = item.getAsFile();
          if (file) clipboardFiles.push(file);
        }
      }
    }

    if (clipboardFiles.length > 0) {
      e.preventDefault();
      void processMediaFiles(clipboardFiles);
      return;
    }

    // If the user pastes a direct GIF/video/image URL, format it as a figure automatically
    const pastedText = e.clipboardData.getData('text/plain').trim();
    if (/^https?:\/\/\S+\.(gif|mp4|webm|png|jpe?g|webp)(\?\S*)?$/i.test(pastedText)) {
      const textarea = textareaRef.current;
      const before = textarea ? source.slice(Math.max(0, textarea.selectionStart - 2), textarea.selectionStart) : '';
      if (!before.endsWith('](') && !before.endsWith('src="')) {
        e.preventDefault();
        const isVid = /\.(mp4|webm)(\?\S*)?$/i.test(pastedText);
        insertSnippet(`![${isVid ? 'Video animation' : 'Animation'}](${pastedText})`);
      }
    }
  };

  const handleDrop = (e: DragEvent<HTMLElement>) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      void processMediaFiles(Array.from(e.dataTransfer.files));
    }
  };

  const removeMedia = (filename: string) => {
    setAttachedMedia((prev) => {
      const target = prev.find((m) => m.filename === filename);
      if (target) URL.revokeObjectURL(target.previewUrl);
      return prev.filter((m) => m.filename !== filename);
    });
  };

  const getSlug = () =>
    compiled.meta.title
      .toLowerCase()
      .replace(/[^a-z0-9\s-]/g, '')
      .trim()
      .replace(/\s+/g, '-') || 'new-article';

  const handleDownload = () => {
    const safeSlug = getSlug();
    const blob = new Blob([source], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${safeSlug}.md`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleCopy = () => {
    navigator.clipboard?.writeText(source).then(() => {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    });
  };

  const handlePublishLocally = () => {
    const targetSlug = editingPost?.isLocalDraft ? editingPost.meta.slug : getSlug();
    onPublishLocal(targetSlug, source);
  };

  const handleUnlockSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setAuthError('');

    if (!effectiveWorkerUrl) {
      setAuthError('Enter your deployed Cloudflare Worker URL to verify the edit password.');
      return;
    }
    if (!isValidWorkerOrigin(effectiveWorkerUrl)) {
      setAuthError('Worker URL must begin with https:// (or http://localhost for local dev).');
      return;
    }
    if (!passwordInput) {
      setAuthError('Please enter the edit password.');
      return;
    }

    if (!editingPost?.sourceFilePath) {
      setAuthError('Missing repository file path for this article.');
      return;
    }

    setVerifyingPassword(true);
    try {
      const res = await fetch(`${effectiveWorkerUrl}/api/verify-edit`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          filePath: editingPost.sourceFilePath,
          password: passwordInput,
        }),
      });

      if (res.status === 404) {
        throw new Error(
          'Your Cloudflare Worker does not have /api/verify-edit yet. Update it with the latest cloudflare-worker/src/index.js.'
        );
      }

      const data = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) {
        throw new Error(data.error || `Verification failed with status ${res.status}`);
      }

      onUnlockEdit?.(passwordInput);
      setPasswordInput('');
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Unable to verify password.');
    } finally {
      setVerifyingPassword(false);
    }
  };

  const isEditingPublished = Boolean(editingPost && !editingPost.isLocalDraft);

  const handleWorkerPublish = async () => {
    if (!effectiveWorkerUrl) {
      setShowWorkerConfig(true);
      setPublishState({
        status: 'error',
        message: 'Enter your deployed Cloudflare Worker URL below to submit articles.',
      });
      return;
    }

    if (!isValidWorkerOrigin(effectiveWorkerUrl)) {
      setShowWorkerConfig(true);
      setPublishState({
        status: 'error',
        message: 'Worker URL must begin with https:// (or http://localhost for local dev).',
      });
      return;
    }

    if (isEditingPublished && !editingPost?.sourceFilePath) {
      setPublishState({
        status: 'error',
        message: 'Could not determine the repository file path for this article.',
      });
      return;
    }

    if (!isEditingPublished && articlePassword.length < 6) {
      setPublishState({
        status: 'error',
        message: 'Set an Article Edit Password (at least 6 characters) before publishing so only you can edit this article later.',
      });
      return;
    }

    if (isEditingPublished && articlePassword.length > 0 && articlePassword.length < 6) {
      setPublishState({
        status: 'error',
        message: 'New edit password must be at least 6 characters (or leave blank to keep the current password).',
      });
      return;
    }

    const referencedMedia = attachedMedia
      .filter((m) => source.includes(m.filename))
      .map((m) => ({
        filename: m.filename,
        contentBase64: m.contentBase64,
      }));

    setPublishState({
      status: 'submitting',
      message: isEditingPublished
        ? referencedMedia.length > 0
          ? `Uploading ${referencedMedia.length} media file(s) and saving changes...`
          : 'Saving changes to GitHub...'
        : referencedMedia.length > 0
          ? `Uploading ${referencedMedia.length} media file(s) and publishing article...`
          : 'Publishing article to GitHub...',
    });

    try {
      const endpoint = isEditingPublished ? `${effectiveWorkerUrl}/api/edit` : `${effectiveWorkerUrl}/api/publish`;
      const bodyPayload = isEditingPublished
        ? {
            password: editPassword,
            filePath: editingPost?.sourceFilePath,
            markdown: source,
            media: referencedMedia,
            ...(articlePassword ? { newEditPassword: articlePassword } : {}),
          }
        : {
            slug: getSlug(),
            markdown: source,
            media: referencedMedia,
            editPassword: articlePassword,
          };

      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(bodyPayload),
      });
      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        filePath?: string;
        branch?: string;
        passwordUpdated?: boolean;
        workflowDispatched?: boolean;
        dispatchStatus?: number;
        error?: string;
      };

      if (res.status === 401 && isEditingPublished) {
        onLockEdit?.();
        setAuthError(data.error || 'Incorrect password for this article. Please re-enter it.');
        return;
      }

      if (!res.ok || !data.ok) {
        throw new Error(data.error || `Upload failed with status ${res.status}`);
      }

      if (isEditingPublished && data.passwordUpdated && articlePassword) {
        onUnlockEdit?.(articlePassword);
      }
      setArticlePassword('');

      const verb = isEditingPublished ? 'Saved changes to' : 'Published to';
      setPublishState({
        status: 'success',
        message: data.workflowDispatched
          ? `${verb} ${data.branch || 'main'} (${data.filePath}) and triggered deploy.yml. Your site will update in about a minute.`
          : `${verb} ${data.branch || 'main'} (${data.filePath}), but deploy.yml dispatch returned ${data.dispatchStatus || 'error'}. Ensure GITHUB_TOKEN has Actions: Read and write permission.`,
      });
    } catch (err) {
      setPublishState({
        status: 'error',
        message: err instanceof Error ? err.message : 'Unable to reach publishing Worker.',
      });
    }
  };

  const handleSaveWorkerUrl = (val: string) => {
    setCustomWorkerUrl(val);
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(CUSTOM_WORKER_KEY, val.trim());
    }
  };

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
      label: 'Matrix',
      text: '\n$$\nA = \\begin{bmatrix}\n\\lambda_1 & 0 \\\\\n0 & \\lambda_2\n\\end{bmatrix}\n$$\n',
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

  if (editingPost && !editPassword) {
    return (
      <main className="mx-auto max-w-lg px-4 py-14 sm:px-8 sm:py-20">
        <div className="rounded-md border border-[#D6CEBE] bg-[#F7F4EE] p-6 sm:p-8 dark:border-[#322E28] dark:bg-[#191714]">
          <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-widest text-[#57534E] dark:text-[#A8A29E]">
            <Lock className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Password Required</span>
          </div>

          <h1 className="font-latex-serif mt-2.5 text-2xl font-semibold text-[#1C1917] dark:text-[#F5F2EB]">
            Unlock Article Editor
          </h1>
          <p className="mt-1.5 text-sm leading-relaxed text-[#57534E] dark:text-[#A8A29E]">
            Enter the edit password created for{' '}
            <span className="font-medium text-[#1C1917] dark:text-[#EAE6DF]">
              {editingPost.meta.title}
            </span>{' '}
            to unlock editing for this article.
          </p>
          {editingPost.sourceFilePath && (
            <p className="font-latex-mono mt-1 text-xs text-[#78716C] dark:text-[#8C857B]">
              {editingPost.sourceFilePath}
            </p>
          )}

          <form onSubmit={handleUnlockSubmit} className="mt-6 space-y-4">
            {!siteConfig.publishWorkerUrl && (
              <div>
                <label
                  htmlFor="edit-worker-url"
                  className="block text-xs font-medium text-[#292524] dark:text-[#EAE6DF]"
                >
                  Cloudflare Worker URL
                </label>
                <input
                  id="edit-worker-url"
                  type="url"
                  value={customWorkerUrl}
                  onChange={(e) => handleSaveWorkerUrl(e.target.value)}
                  placeholder="https://principia-publish-worker.your-subdomain.workers.dev"
                  className="mt-1.5 w-full rounded-md border border-[#D6CEBE] bg-[#FBF9F5] px-3 py-2 font-latex-mono text-xs text-[#1C1917] focus:border-[#1E3A8A] focus:outline-none dark:border-[#36322C] dark:bg-[#141311] dark:text-[#EAE6DF] dark:focus:border-[#93C5FD]"
                />
              </div>
            )}

            <div>
              <label
                htmlFor="edit-password-input"
                className="block text-xs font-medium text-[#292524] dark:text-[#EAE6DF]"
              >
                Edit Password
              </label>
              <div className="relative mt-1.5">
                <input
                  id="edit-password-input"
                  type={showPassword ? 'text' : 'password'}
                  value={passwordInput}
                  onChange={(e) => setPasswordInput(e.target.value)}
                  autoComplete="current-password"
                  autoFocus
                  placeholder="Enter edit password"
                  className="w-full rounded-md border border-[#D6CEBE] bg-[#FBF9F5] py-2 pr-10 pl-3 text-sm text-[#1C1917] focus:border-[#1E3A8A] focus:outline-none dark:border-[#36322C] dark:bg-[#141311] dark:text-[#EAE6DF] dark:focus:border-[#93C5FD]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute top-1/2 right-2.5 -translate-y-1/2 text-[#78716C] hover:text-[#1C1917] dark:hover:text-[#EAE6DF]"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <Eye className="h-4 w-4" aria-hidden="true" />
                  )}
                </button>
              </div>
            </div>

            {authError && (
              <p
                role="alert"
                className="rounded-md border border-[#9A3412]/35 bg-[#FEF2F2] px-3 py-2 text-xs text-[#9A3412] dark:border-[#F87171]/35 dark:bg-[#2A1515] dark:text-[#FCA5A5]"
              >
                {authError}
              </p>
            )}

            <div className="flex items-center justify-between gap-3 pt-2">
              <button
                type="button"
                onClick={onCancelEdit}
                className="inline-flex items-center gap-1.5 rounded-md border border-[#D6CEBE] bg-[#FBF9F5] px-3.5 py-2 text-xs font-medium text-[#292524] transition-colors hover:bg-[#EFEAE0] dark:border-[#36322C] dark:bg-[#1B1916] dark:text-[#EAE6DF] dark:hover:bg-[#26231F]"
              >
                <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Back to Article</span>
              </button>

              <button
                type="submit"
                disabled={verifyingPassword}
                className="inline-flex items-center gap-1.5 rounded-md bg-[#1E3A8A] px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-[#1E40AF] disabled:opacity-60 dark:bg-[#93C5FD] dark:text-[#141311] dark:hover:bg-[#BFDBFE]"
              >
                <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{verifyingPassword ? 'Verifying...' : 'Unlock Editor'}</span>
              </button>
            </div>
          </form>
        </div>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-7xl px-4 py-8 sm:px-8 sm:py-10">
      {/* Header & Export Actions */}
      <div className="flex flex-col gap-4 border-b border-[#D6CEBE] pb-5 lg:flex-row lg:items-end lg:justify-between dark:border-[#322E28]">
        <div>
          <p className="text-xs font-medium uppercase tracking-widest text-[#57534E] dark:text-[#A8A29E]">
            {editingPost
              ? `Editing · ${editingPost.sourceFilePath || 'Local Draft'}`
              : 'Live Markdown & KaTeX Workbench'}
          </p>
          <h1 className="font-latex-serif mt-1.5 text-3xl font-semibold text-[#1C1917] dark:text-[#F5F2EB]">
            {editingPost ? 'Edit Article' : 'Compose Article'}
          </h1>
          <p className="mt-1 text-sm text-[#57534E] dark:text-[#A8A29E]">
            {editingPost
              ? 'Update the Markdown, LaTeX equations, or attached media below, then save changes back to the repository.'
              : 'Write with LaTeX equations, paste or drop GIFs and MP4/WebM animations directly into the editor, and publish straight to GitHub Pages.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {editingPost && onCancelEdit && (
            <button
              type="button"
              onClick={onCancelEdit}
              className="inline-flex items-center gap-1.5 rounded-md border border-[#D6CEBE] bg-[#FBF9F5] px-3 py-2 text-xs font-medium text-[#292524] transition-colors hover:bg-[#EFEAE0] dark:border-[#36322C] dark:bg-[#1B1916] dark:text-[#EAE6DF] dark:hover:bg-[#26231F]"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Back</span>
            </button>
          )}

          {isEditingPublished && onLockEdit && (
            <button
              type="button"
              onClick={onLockEdit}
              title="Lock editor and clear this article's password from memory"
              className="inline-flex items-center gap-1.5 rounded-md border border-[#D6CEBE] bg-[#FBF9F5] px-3 py-2 text-xs font-medium text-[#292524] transition-colors hover:bg-[#EFEAE0] dark:border-[#36322C] dark:bg-[#1B1916] dark:text-[#EAE6DF] dark:hover:bg-[#26231F]"
            >
              <Lock className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Lock</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              setCreatingTopic(false);
              setSource(editingPost?.rawSource || DEFAULT_DRAFT);
              setPublishState({ status: 'idle' });
            }}
            className="inline-flex items-center gap-1.5 rounded-md border border-[#D6CEBE] bg-[#FBF9F5] px-3 py-2 text-xs font-medium text-[#292524] transition-colors hover:bg-[#EFEAE0] dark:border-[#36322C] dark:bg-[#1B1916] dark:text-[#EAE6DF] dark:hover:bg-[#26231F]"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Reset</span>
          </button>

          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 rounded-md border border-[#D6CEBE] bg-[#FBF9F5] px-3 py-2 text-xs font-medium text-[#292524] transition-colors hover:bg-[#EFEAE0] dark:border-[#36322C] dark:bg-[#1B1916] dark:text-[#EAE6DF] dark:hover:bg-[#26231F]"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5 text-[#14532D] dark:text-[#86EFAC]" aria-hidden="true" />
                <span>Copied</span>
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Copy</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleDownload}
            className="inline-flex items-center gap-1.5 rounded-md border border-[#D6CEBE] bg-[#FBF9F5] px-3 py-2 text-xs font-medium text-[#292524] transition-colors hover:bg-[#EFEAE0] dark:border-[#36322C] dark:bg-[#1B1916] dark:text-[#EAE6DF] dark:hover:bg-[#26231F]"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Download .md</span>
          </button>

          {(!editingPost || editingPost.isLocalDraft) && (
            <button
              type="button"
              onClick={handlePublishLocally}
              className="inline-flex items-center gap-1.5 rounded-md border border-[#D6CEBE] bg-[#FBF9F5] px-3 py-2 text-xs font-medium text-[#292524] transition-colors hover:bg-[#EFEAE0] dark:border-[#36322C] dark:bg-[#1B1916] dark:text-[#EAE6DF] dark:hover:bg-[#26231F]"
            >
              <BookOpenCheck className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{editingPost?.isLocalDraft ? 'Save Draft' : 'Preview Locally'}</span>
            </button>
          )}

          <button
            type="button"
            onClick={handleWorkerPublish}
            disabled={publishState.status === 'submitting'}
            className="inline-flex items-center gap-1.5 rounded-md bg-[#1E3A8A] px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-[#1E40AF] disabled:opacity-60 dark:bg-[#93C5FD] dark:text-[#141311] dark:hover:bg-[#BFDBFE]"
          >
            {isEditingPublished ? (
              <Save className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <CloudUpload className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            <span>
              {publishState.status === 'submitting'
                ? isEditingPublished
                  ? 'Saving...'
                  : 'Publishing...'
                : isEditingPublished
                  ? 'Save Changes'
                  : 'Publish to Site'}
            </span>
          </button>

          {!siteConfig.publishWorkerUrl && (
            <button
              type="button"
              onClick={() => setShowWorkerConfig((v) => !v)}
              aria-label="Configure Cloudflare Worker endpoint"
              title="Configure Worker URL"
              className="inline-flex items-center justify-center rounded-md border border-[#D6CEBE] bg-[#FBF9F5] p-2 text-[#57534E] transition-colors hover:bg-[#EFEAE0] dark:border-[#36322C] dark:bg-[#1B1916] dark:text-[#A8A29E] dark:hover:bg-[#26231F]"
            >
              <Settings2 className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      {/* Worker URL Override Panel (if VITE_PUBLISH_WORKER_URL is not set at build time) */}
      {showWorkerConfig && !siteConfig.publishWorkerUrl && (
        <div className="mt-4 rounded-md border border-[#D6CEBE] bg-[#F7F4EE] p-4 dark:border-[#322E28] dark:bg-[#191714]">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <label htmlFor="worker-url-input" className="text-xs font-medium text-[#292524] dark:text-[#EAE6DF]">
              Cloudflare Worker URL (or set <code className="font-latex-mono">PUBLISH_WORKER_URL</code> in GitHub Repository Variables)
            </label>
            <a
              href="#/about"
              className="text-xs font-medium text-[#1E3A8A] hover:underline dark:text-[#93C5FD]"
            >
              View Worker setup guide
            </a>
          </div>
          <input
            id="worker-url-input"
            type="url"
            value={customWorkerUrl}
            onChange={(e) => handleSaveWorkerUrl(e.target.value)}
            placeholder="https://principia-publish-worker.your-subdomain.workers.dev"
            className="mt-2 w-full rounded-md border border-[#D6CEBE] bg-[#FBF9F5] px-3 py-2 font-latex-mono text-xs text-[#1C1917] focus:border-[#1E3A8A] focus:outline-none dark:border-[#36322C] dark:bg-[#141311] dark:text-[#EAE6DF] dark:focus:border-[#93C5FD]"
          />
        </div>
      )}

      {/* Submission Feedback Banner */}
      {publishState.status !== 'idle' && publishState.message && (
        <div
          role="status"
          className={`mt-4 rounded-md border px-4 py-2.5 text-xs ${
            publishState.status === 'error'
              ? 'border-[#9A3412]/35 bg-[#FEF2F2] text-[#9A3412] dark:border-[#F87171]/35 dark:bg-[#2A1515] dark:text-[#FCA5A5]'
              : publishState.status === 'success'
                ? 'border-[#14532D]/30 bg-[#F0FDF4] text-[#14532D] dark:border-[#4ADE80]/30 dark:bg-[#13261A] dark:text-[#86EFAC]'
                : 'border-[#D6CEBE] bg-[#F7F4EE] text-[#292524] dark:border-[#322E28] dark:bg-[#191714] dark:text-[#EAE6DF]'
          }`}
        >
          {publishState.message}
        </div>
      )}

      {/* Article Metadata Bar (Title, Author, Dynamic Topic, Per-Article Edit Password) */}
      <section
        aria-label="Article metadata"
        className="mt-5 grid grid-cols-1 gap-4 rounded-md border border-[#E2DCCF] bg-[#F7F4EE] p-4 sm:grid-cols-2 lg:grid-cols-4 dark:border-[#2E2A24] dark:bg-[#191714]"
      >
        <div>
          <label
            htmlFor="compose-title"
            className="block text-xs font-medium text-[#57534E] dark:text-[#A8A29E]"
          >
            Article Title
          </label>
          <input
            id="compose-title"
            type="text"
            dir={isRtl ? 'rtl' : 'ltr'}
            value={compiled.meta.title}
            onChange={(e) => setSource((prev) => updateFrontmatterField(prev, 'title', e.target.value))}
            placeholder={isRtl ? 'عنوان مقاله' : 'Title of paper'}
            className={`mt-1.5 w-full rounded-md border border-[#D6CEBE] bg-[#FBF9F5] px-3 py-2 text-sm text-[#1C1917] focus:border-[#1E3A8A] focus:outline-none dark:border-[#36322C] dark:bg-[#141311] dark:text-[#EAE6DF] dark:focus:border-[#93C5FD] ${isRtl ? 'font-persian' : ''}`}
          />
        </div>

        <div>
          <label
            htmlFor="compose-author"
            className="block text-xs font-medium text-[#57534E] dark:text-[#A8A29E]"
          >
            Author
          </label>
          <input
            id="compose-author"
            type="text"
            dir={isRtl ? 'rtl' : 'ltr'}
            value={compiled.meta.author}
            onChange={(e) => setSource((prev) => updateFrontmatterField(prev, 'author', e.target.value))}
            placeholder={isRtl ? 'نام نویسنده' : 'Author name'}
            className={`mt-1.5 w-full rounded-md border border-[#D6CEBE] bg-[#FBF9F5] px-3 py-2 text-sm text-[#1C1917] focus:border-[#1E3A8A] focus:outline-none dark:border-[#36322C] dark:bg-[#141311] dark:text-[#EAE6DF] dark:focus:border-[#93C5FD] ${isRtl ? 'font-persian' : ''}`}
          />
        </div>

        <div>
          <label
            htmlFor="compose-topic-select"
            className="block text-xs font-medium text-[#57534E] dark:text-[#A8A29E]"
          >
            Topic (choose or create)
          </label>
          <div className="mt-1.5 flex gap-2">
            <select
              id="compose-topic-select"
              value={selectValue}
              onChange={(e) => handleTopicSelect(e.target.value)}
              className={`w-full rounded-md border border-[#D6CEBE] bg-[#FBF9F5] px-3 py-2 text-sm text-[#1C1917] focus:border-[#1E3A8A] focus:outline-none dark:border-[#36322C] dark:bg-[#141311] dark:text-[#EAE6DF] dark:focus:border-[#93C5FD] ${isRtl ? 'font-persian' : ''}`}
            >
              <option value="">No topic</option>
              {existingTopics.map((topic) => (
                <option key={topic} value={topic}>
                  {topic}
                </option>
              ))}
              <option value="__new__">+ Create new topic...</option>
            </select>

            {(creatingTopic || selectValue === '__new__') && (
              <input
                type="text"
                dir={isRtl ? 'rtl' : 'ltr'}
                value={currentTopic}
                onChange={(e) => handleCustomTopicChange(e.target.value)}
                placeholder={isRtl ? 'نام موضوع جدید' : 'New topic name'}
                aria-label="New topic name"
                autoFocus
                className={`w-full rounded-md border border-[#1E3A8A] bg-[#FBF9F5] px-3 py-2 text-sm text-[#1C1917] focus:outline-none dark:border-[#93C5FD] dark:bg-[#141311] dark:text-[#EAE6DF] ${isRtl ? 'font-persian' : ''}`}
              />
            )}
          </div>
        </div>

        <div>
          <label
            htmlFor="compose-article-password"
            className="block text-xs font-medium text-[#57534E] dark:text-[#A8A29E]"
          >
            {isEditingPublished ? 'New Edit Password (optional)' : 'Article Edit Password'}
          </label>
          <div className="relative mt-1.5">
            <input
              id="compose-article-password"
              type={showArticlePassword ? 'text' : 'password'}
              value={articlePassword}
              onChange={(e) => setArticlePassword(e.target.value)}
              autoComplete="new-password"
              placeholder={
                isEditingPublished ? 'Leave blank to keep current' : 'Min 6 chars (for this doc only)'
              }
              className="w-full rounded-md border border-[#D6CEBE] bg-[#FBF9F5] py-2 pr-9 pl-3 text-sm text-[#1C1917] focus:border-[#1E3A8A] focus:outline-none dark:border-[#36322C] dark:bg-[#141311] dark:text-[#EAE6DF] dark:focus:border-[#93C5FD]"
            />
            <button
              type="button"
              onClick={() => setShowArticlePassword((v) => !v)}
              aria-label={showArticlePassword ? 'Hide password' : 'Show password'}
              className="absolute top-1/2 right-2.5 -translate-y-1/2 text-[#78716C] hover:text-[#1C1917] dark:hover:text-[#EAE6DF]"
            >
              {showArticlePassword ? (
                <EyeOff className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Eye className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>
      </section>

      {/* Mobile Edit/Preview Tabs */}
      <div className="mt-4 flex items-center gap-1 rounded-lg bg-[#F2EDE3] p-1 lg:hidden dark:bg-[#1E1C18]">
        <button
          type="button"
          onClick={() => setMobileTab('edit')}
          className={`flex-1 rounded-md py-2 text-xs font-medium transition-colors ${
            mobileTab === 'edit'
              ? 'bg-[#FBF9F5] text-[#1C1917] shadow-xs dark:bg-[#2C2924] dark:text-[#F5F2EB]'
              : 'text-[#57534E] dark:text-[#A8A29E]'
          }`}
        >
          Markdown + TeX Source
        </button>
        <button
          type="button"
          onClick={() => setMobileTab('preview')}
          className={`flex-1 rounded-md py-2 text-xs font-medium transition-colors ${
            mobileTab === 'preview'
              ? 'bg-[#FBF9F5] text-[#1C1917] shadow-xs dark:bg-[#2C2924] dark:text-[#F5F2EB]'
              : 'text-[#57534E] dark:text-[#A8A29E]'
          }`}
        >
          Typeset Preview
        </button>
      </div>

      {/* Split Editor & Typeset Preview */}
      <div className="mt-5 grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Left: Source Editor */}
        <section
          aria-label="Markdown and LaTeX editor"
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={handleDrop}
          className={`${mobileTab === 'edit' ? 'flex' : 'hidden'} flex-col rounded-md border transition-colors lg:flex ${
            isDragging
              ? 'border-[#1E3A8A] bg-[#EFF6FF]/60 dark:border-[#93C5FD] dark:bg-[#1E293B]/40'
              : 'border-[#D6CEBE] bg-[#F7F4EE] dark:border-[#2E2A24] dark:bg-[#181613]'
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2DCCF] px-3 py-2 dark:border-[#2E2A24]">
            <div className="flex items-center gap-2">
              <span className="text-xs font-medium text-[#57534E] dark:text-[#A8A29E]">
                Insert:
              </span>
              <div
                role="group"
                aria-label="Text direction and script"
                className="inline-flex rounded border border-[#D6CEBE] bg-[#EFEAE0] p-0.5 dark:border-[#36322C] dark:bg-[#22201C]"
              >
                <button
                  type="button"
                  onClick={() => handleDirectionSwitch('ltr')}
                  className={`rounded-sm px-2 py-0.5 text-[11px] font-medium transition-colors ${
                    !isRtl
                      ? 'bg-[#FBF9F5] text-[#1C1917] shadow-2xs dark:bg-[#322E28] dark:text-[#F5F2EB]'
                      : 'text-[#57534E] hover:text-[#1C1917] dark:text-[#A8A29E] dark:hover:text-[#EAE6DF]'
                  }`}
                >
                  EN · LTR
                </button>
                <button
                  type="button"
                  onClick={() => handleDirectionSwitch('rtl')}
                  className={`font-persian rounded-sm px-2 py-0.5 text-[11px] font-medium transition-colors ${
                    isRtl
                      ? 'bg-[#FBF9F5] text-[#1C1917] shadow-2xs dark:bg-[#322E28] dark:text-[#F5F2EB]'
                      : 'text-[#57534E] hover:text-[#1C1917] dark:text-[#A8A29E] dark:hover:text-[#EAE6DF]'
                  }`}
                >
                  فارسی · RTL
                </button>
              </div>
            </div>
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
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1 rounded border border-[#1E3A8A]/40 bg-[#FBF9F5] px-2 py-1 text-xs font-medium text-[#1E3A8A] transition-colors hover:bg-[#EFF6FF] dark:border-[#93C5FD]/40 dark:bg-[#22201C] dark:text-[#93C5FD] dark:hover:bg-[#1E293B]"
              >
                <Film className="h-3 w-3" aria-hidden="true" />
                <span>+ GIF / Video</span>
              </button>

              <input
                ref={fileInputRef}
                type="file"
                accept="image/gif,image/png,image/jpeg,image/webp,video/mp4,video/webm"
                multiple
                className="hidden"
                onChange={(e) => {
                  if (e.target.files && e.target.files.length > 0) {
                    void processMediaFiles(Array.from(e.target.files));
                    e.target.value = '';
                  }
                }}
              />
            </div>
          </div>

          <textarea
            ref={textareaRef}
            dir={isRtl ? 'rtl' : 'ltr'}
            lang={compiled.meta.lang}
            style={{ unicodeBidi: 'plaintext' }}
            value={source}
            onChange={(e) => setSource(e.target.value)}
            onPaste={handlePaste}
            spellCheck={false}
            aria-label="Markdown and LaTeX source code"
            className={`min-h-[520px] w-full flex-1 resize-y bg-transparent p-4 leading-relaxed text-[#1C1917] focus:outline-none dark:text-[#E7E3DC] ${
              isRtl ? 'font-persian-editor text-sm' : 'font-latex-mono text-xs'
            }`}
          />

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#E2DCCF] px-3 py-2 text-xs text-[#57534E] dark:border-[#2E2A24] dark:text-[#A8A29E]">
            <span>Paste or drop a GIF, PNG/JPG, or MP4/WebM file (max 8 MB) directly into the text above.</span>
            {attachedMedia.length > 0 && (
              <span className="font-medium tabular-nums">
                {attachedMedia.length} attached
              </span>
            )}
          </div>

          {attachedMedia.length > 0 && (
            <div className="flex flex-wrap gap-2 border-t border-[#E2DCCF] px-3 py-2.5 dark:border-[#2E2A24]">
              {attachedMedia.map((media) => (
                <div
                  key={media.filename}
                  className="inline-flex items-center gap-2 rounded border border-[#D6CEBE] bg-[#FBF9F5] px-2.5 py-1 text-xs text-[#292524] dark:border-[#36322C] dark:bg-[#22201C] dark:text-[#EAE6DF]"
                >
                  <span className="font-latex-mono max-w-[180px] truncate">{media.filename}</span>
                  <span className="text-[#78716C] tabular-nums">
                    {Math.max(1, Math.round(media.byteSize / 1024))} KB
                  </span>
                  <button
                    type="button"
                    onClick={() => removeMedia(media.filename)}
                    aria-label={`Remove ${media.filename}`}
                    className="text-[#78716C] hover:text-[#9A3412] dark:hover:text-[#FCA5A5]"
                  >
                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Right: Live Typeset Preview */}
        <section
          aria-label="Live LaTeX preview"
          dir={isRtl ? 'rtl' : 'ltr'}
          lang={compiled.meta.lang}
          className={`${mobileTab === 'preview' ? 'block' : 'hidden'} rounded-md border border-[#D6CEBE] bg-[#FBF9F5] p-6 sm:p-8 lg:block lg:max-h-[680px] lg:overflow-y-auto dark:border-[#2E2A24] dark:bg-[#141311] ${isRtl ? 'font-persian' : ''}`}
        >
          <div className="border-b border-[#D6CEBE] pb-5 text-center dark:border-[#322E28]">
            <p className="text-xs text-[#57534E] dark:text-[#A8A29E]">
              {compiled.meta.topic ? `${compiled.meta.topic} · ` : ''}
              {formatAcademicDate(compiled.meta.date, compiled.meta.lang)}
            </p>
            <h2 className={`mt-2 text-2xl font-semibold text-[#1C1917] dark:text-[#F5F2EB] ${isRtl ? 'font-persian' : 'font-latex-serif'}`}>
              {compiled.meta.title}
            </h2>
            {compiled.meta.subtitle && (
              <p className={`mt-1 text-base italic text-[#57534E] dark:text-[#C7C1B6] ${isRtl ? 'font-persian' : 'font-latex-serif'}`}>
                {compiled.meta.subtitle}
              </p>
            )}
            <p className={`mt-2 text-sm text-[#44403C] dark:text-[#D6D3CD] ${isRtl ? 'font-persian' : 'font-latex-serif'}`}>
              {compiled.meta.author} ·{' '}
              {isRtl ? `${compiled.equationCount} معادله` : `${compiled.equationCount} display equations`}
            </p>
            {compiled.meta.abstract && (
              <p
                className={`mt-4 border-t border-[#E7E2D8] pt-3 text-sm leading-relaxed text-[#292524] dark:border-[#2C2925] dark:text-[#D6D3CD] ${
                  isRtl ? 'font-persian text-right' : 'font-latex-serif text-left'
                }`}
              >
                <span
                  className={`text-xs font-semibold ${
                    isRtl
                      ? 'font-persian ml-1.5'
                      : 'font-latex-sans mr-1.5 uppercase tracking-wider'
                  }`}
                >
                  {isRtl ? 'چکیده:' : 'Abstract.'}
                </span>
                {compiled.meta.abstract}
              </p>
            )}
          </div>

          <div className="mt-6">
            <MathContent
              html={compiled.html}
              dropCap
              dir={isRtl ? 'rtl' : 'ltr'}
              lang={compiled.meta.lang}
            />
          </div>
        </section>
      </div>
    </main>
  );
}
