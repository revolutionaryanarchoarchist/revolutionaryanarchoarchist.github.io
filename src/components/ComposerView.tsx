import { BookOpenCheck, Check, Copy, Download, RotateCcw } from 'lucide-react';
import { useMemo, useRef, useState } from 'react';
import { compileLatexMarkdown } from '../lib/latexMarkdown';
import { formatAcademicDate } from '../lib/posts';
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

interface ComposerViewProps {
  existingTopics: string[];
  onPublishLocal: (slug: string, rawSource: string) => void;
}

export function ComposerView({ existingTopics, onPublishLocal }: ComposerViewProps) {
  const [source, setSource] = useState<string>(DEFAULT_DRAFT);
  const [mobileTab, setMobileTab] = useState<'edit' | 'preview'>('edit');
  const [copied, setCopied] = useState<boolean>(false);
  const [creatingTopic, setCreatingTopic] = useState<boolean>(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const compiled = useMemo(() => compileLatexMarkdown(source, 'custom-draft'), [source]);
  const currentTopic = compiled.meta.topic || '';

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
    const next = `${source.slice(0, start)}${snippet}${source.slice(end)}`;
    setSource(next);
    window.requestAnimationFrame(() => {
      textarea.focus();
      const cursor = start + snippet.length;
      textarea.setSelectionRange(cursor, cursor);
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
    onPublishLocal(getSlug(), source);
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

  return (
    <main className="mx-auto max-w-7xl px-4 py-8 sm:px-8 sm:py-10">
      {/* Header & Export Actions */}
      <div className="flex flex-col gap-4 border-b border-[#D6CEBE] pb-5 sm:flex-row sm:items-end sm:justify-between dark:border-[#322E28]">
        <div>
          <p className="text-xs font-medium uppercase tracking-widest text-[#57534E] dark:text-[#A8A29E]">
            Live Markdown &amp; KaTeX Workbench
          </p>
          <h1 className="font-latex-serif mt-1.5 text-3xl font-semibold text-[#1C1917] dark:text-[#F5F2EB]">
            Compose Article
          </h1>
          <p className="mt-1 text-sm text-[#57534E] dark:text-[#A8A29E]">
            Author an essay with LaTeX equations, choose or create a topic, preview locally, or download the <code className="font-latex-mono text-xs">.md</code> file for GitHub Pages.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => {
              setCreatingTopic(false);
              setSource(DEFAULT_DRAFT);
            }}
            className="inline-flex items-center gap-1.5 rounded-md border border-[#D6CEBE] bg-[#FBF9F5] px-3 py-2 text-xs font-medium text-[#292524] transition-colors hover:bg-[#EFEAE0] dark:border-[#36322C] dark:bg-[#1B1916] dark:text-[#EAE6DF] dark:hover:bg-[#26231F]"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Reset Sample</span>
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
                <span>Copy Markdown</span>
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

          <button
            type="button"
            onClick={handlePublishLocally}
            className="inline-flex items-center gap-1.5 rounded-md bg-[#1E3A8A] px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-[#1E40AF] dark:bg-[#93C5FD] dark:text-[#141311] dark:hover:bg-[#BFDBFE]"
          >
            <BookOpenCheck className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Publish Draft</span>
          </button>
        </div>
      </div>

      {/* Article Metadata Bar (Author + Dynamic Topic Selector / Creator) */}
      <section
        aria-label="Article metadata"
        className="mt-5 grid grid-cols-1 gap-4 rounded-md border border-[#E2DCCF] bg-[#F7F4EE] p-4 sm:grid-cols-3 dark:border-[#2E2A24] dark:bg-[#191714]"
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
            value={compiled.meta.title}
            onChange={(e) => setSource((prev) => updateFrontmatterField(prev, 'title', e.target.value))}
            placeholder="Title of paper"
            className="mt-1.5 w-full rounded-md border border-[#D6CEBE] bg-[#FBF9F5] px-3 py-2 text-sm text-[#1C1917] focus:border-[#1E3A8A] focus:outline-none dark:border-[#36322C] dark:bg-[#141311] dark:text-[#EAE6DF] dark:focus:border-[#93C5FD]"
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
            value={compiled.meta.author}
            onChange={(e) => setSource((prev) => updateFrontmatterField(prev, 'author', e.target.value))}
            placeholder="Author name"
            className="mt-1.5 w-full rounded-md border border-[#D6CEBE] bg-[#FBF9F5] px-3 py-2 text-sm text-[#1C1917] focus:border-[#1E3A8A] focus:outline-none dark:border-[#36322C] dark:bg-[#141311] dark:text-[#EAE6DF] dark:focus:border-[#93C5FD]"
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
              className="w-full rounded-md border border-[#D6CEBE] bg-[#FBF9F5] px-3 py-2 text-sm text-[#1C1917] focus:border-[#1E3A8A] focus:outline-none dark:border-[#36322C] dark:bg-[#141311] dark:text-[#EAE6DF] dark:focus:border-[#93C5FD]"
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
                value={currentTopic}
                onChange={(e) => handleCustomTopicChange(e.target.value)}
                placeholder="New topic name"
                aria-label="New topic name"
                autoFocus
                className="w-full rounded-md border border-[#1E3A8A] bg-[#FBF9F5] px-3 py-2 text-sm text-[#1C1917] focus:outline-none dark:border-[#93C5FD] dark:bg-[#141311] dark:text-[#EAE6DF]"
              />
            )}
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
          className={`${mobileTab === 'edit' ? 'flex' : 'hidden'} flex-col rounded-md border border-[#D6CEBE] bg-[#F7F4EE] lg:flex dark:border-[#2E2A24] dark:bg-[#181613]`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2DCCF] px-3 py-2 dark:border-[#2E2A24]">
            <span className="text-xs font-medium text-[#57534E] dark:text-[#A8A29E]">
              Insert snippet:
            </span>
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
            </div>
          </div>

          <textarea
            ref={textareaRef}
            value={source}
            onChange={(e) => setSource(e.target.value)}
            spellCheck={false}
            aria-label="Markdown and LaTeX source code"
            className="min-h-[540px] w-full flex-1 resize-y bg-transparent p-4 font-latex-mono text-xs leading-relaxed text-[#1C1917] focus:outline-none dark:text-[#E7E3DC]"
          />
        </section>

        {/* Right: Live Typeset Preview */}
        <section
          aria-label="Live LaTeX preview"
          className={`${mobileTab === 'preview' ? 'block' : 'hidden'} rounded-md border border-[#D6CEBE] bg-[#FBF9F5] p-6 sm:p-8 lg:block lg:max-h-[680px] lg:overflow-y-auto dark:border-[#2E2A24] dark:bg-[#141311]`}
        >
          <div className="border-b border-[#D6CEBE] pb-5 text-center dark:border-[#322E28]">
            <p className="text-xs text-[#57534E] dark:text-[#A8A29E]">
              {compiled.meta.topic ? `${compiled.meta.topic} · ` : ''}
              {formatAcademicDate(compiled.meta.date)}
            </p>
            <h2 className="font-latex-serif mt-2 text-2xl font-semibold text-[#1C1917] dark:text-[#F5F2EB]">
              {compiled.meta.title}
            </h2>
            {compiled.meta.subtitle && (
              <p className="font-latex-serif mt-1 text-base italic text-[#57534E] dark:text-[#C7C1B6]">
                {compiled.meta.subtitle}
              </p>
            )}
            <p className="font-latex-serif mt-2 text-sm text-[#44403C] dark:text-[#D6D3CD]">
              {compiled.meta.author} · {compiled.equationCount} display equations
            </p>
            {compiled.meta.abstract && (
              <p className="font-latex-serif mt-4 border-t border-[#E7E2D8] pt-3 text-left text-sm leading-relaxed text-[#292524] dark:border-[#2C2925] dark:text-[#D6D3CD]">
                <span className="font-latex-sans mr-1.5 text-xs font-semibold uppercase tracking-wider">
                  Abstract.
                </span>
                {compiled.meta.abstract}
              </p>
            )}
          </div>

          <div className="mt-6">
            <MathContent html={compiled.html} dropCap />
          </div>
        </section>
      </div>
    </main>
  );
}
