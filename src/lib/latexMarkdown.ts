import DOMPurify from 'dompurify';
import katex from 'katex';
import { marked, Renderer } from 'marked';

export interface PostMeta {
  slug: string;
  title: string;
  subtitle?: string;
  author: string;
  date: string;
  topic?: string;
  abstract: string;
  keywords: string[];
  paperNumber?: string;
  dir: 'ltr' | 'rtl';
  lang: string;
}

export interface TocHeading {
  id: string;
  text: string;
  html: string;
  level: 2 | 3;
}

export interface CompiledPost {
  meta: PostMeta;
  html: string;
  toc: TocHeading[];
  readingMinutes: number;
  equationCount: number;
  rawSource: string;
}

export interface MediaPreviewEntry {
  url: string;
  mimeType: string;
}

export type MediaPreviewMap = Record<string, MediaPreviewEntry>;

const KATEX_MACROS: Record<string, string> = {
  '\\R': '\\mathbb{R}',
  '\\C': '\\mathbb{C}',
  '\\N': '\\mathbb{N}',
  '\\Z': '\\mathbb{Z}',
  '\\Q': '\\mathbb{Q}',
  '\\F': '\\mathbb{F}',
  '\\E': '\\mathbb{E}',
  '\\P': '\\mathbb{P}',
  '\\H': '\\mathcal{H}',
  '\\L': '\\mathcal{L}',
  '\\O': '\\mathcal{O}',
  '\\Var': '\\operatorname{Var}',
  '\\Cov': '\\operatorname{Cov}',
  '\\tr': '\\operatorname{tr}',
  '\\rank': '\\operatorname{rank}',
  '\\supp': '\\operatorname{supp}',
  '\\argmax': '\\operatorname*{arg\\,max}',
  '\\argmin': '\\operatorname*{arg\\,min}',
  '\\norm': '\\left\\lVert #1 \\right\\rVert',
  '\\abs': '\\left\\lvert #1 \\right\\rvert',
  '\\inner': '\\left\\langle #1, #2 \\right\\rangle',
  '\\dd': '\\,\\mathrm{d}#1',
  '\\pdv': '\\frac{\\partial #1}{\\partial #2}',
  '\\dv': '\\frac{\\mathrm{d} #1}{\\mathrm{d} #2}',
};

interface MathSlot {
  tex: string;
  display: boolean;
  html: string;
  eqNumber?: number;
  eqId?: string;
}

function renderKatex(tex: string, displayMode: boolean): string {
  try {
    return katex.renderToString(tex.trim(), {
      displayMode,
      throwOnError: false,
      strict: false,
      trust: false,
      macros: KATEX_MACROS,
    });
  } catch {
    const escaped = tex
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
    return `<code class="text-red-700 dark:text-red-400">${escaped}</code>`;
  }
}

const PERSIAN_SCRIPT_RE = /[\u0600-\u06FF\uFB50-\uFDFF\uFE70-\uFEFF]/g;
const LATIN_LETTER_RE = /[A-Za-z]/g;

function stripMathAndCodeForLangDetect(text: string): string {
  return text
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/`[^`\n]+`/g, ' ')
    .replace(/\$\$[\s\S]*?\$\$/g, ' ')
    .replace(/\\\[[\s\S]*?\\\]/g, ' ')
    .replace(/\\begin\{[^}]+\}[\s\S]*?\\end\{[^}]+\}/g, ' ')
    .replace(/\$[^$\n]+\$/g, ' ')
    .replace(/\\[A-Za-z]+/g, ' ');
}

function detectDirectionAndLang(
  explicitDir: string | undefined,
  explicitLang: string | undefined,
  explicitRtl: string | undefined,
  sampleText: string
): { dir: 'ltr' | 'rtl'; lang: string } {
  const cleanDir = explicitDir?.trim().toLowerCase();
  const cleanLang = explicitLang?.trim().toLowerCase();
  const cleanRtl = explicitRtl?.trim().toLowerCase();

  if (cleanDir === 'rtl') {
    return { dir: 'rtl', lang: cleanLang || 'fa' };
  }
  if (cleanDir === 'ltr') {
    return { dir: 'ltr', lang: cleanLang || 'en' };
  }
  if (cleanRtl === 'true') {
    return { dir: 'rtl', lang: cleanLang || 'fa' };
  }
  if (cleanLang && /^(fa|ar|ur|ps|ku)(-|$)/.test(cleanLang)) {
    return { dir: 'rtl', lang: cleanLang };
  }

  const proseOnly = stripMathAndCodeForLangDetect(sampleText);
  const persianCount = (proseOnly.match(PERSIAN_SCRIPT_RE) || []).length;
  const latinCount = (proseOnly.match(LATIN_LETTER_RE) || []).length;

  if (persianCount >= 10 && (persianCount >= latinCount || persianCount >= 40)) {
    return { dir: 'rtl', lang: cleanLang || 'fa' };
  }

  return { dir: 'ltr', lang: cleanLang || 'en' };
}

export function parseFrontmatter(raw: string, fallbackSlug = 'draft'): { meta: PostMeta; body: string } {
  const normalized = raw.replace(/\r\n/g, '\n');
  const match = normalized.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);

  const defaults: PostMeta = {
    slug: fallbackSlug,
    title: 'Untitled Monograph',
    author: 'Contributing Author',
    date: '2026-01-01',
    topic: undefined,
    abstract: '',
    keywords: [],
    dir: 'ltr',
    lang: 'en',
  };

  if (!match) {
    const detected = detectDirectionAndLang(undefined, undefined, undefined, normalized);
    return { meta: { ...defaults, ...detected }, body: normalized };
  }

  const yamlBlock = match[1];
  const body = match[2];
  const parsed: Record<string, string> = {};

  let currentKey: string | null = null;
  for (const line of yamlBlock.split('\n')) {
    const kv = line.match(/^([A-Za-z0-9_]+):\s*(.*)$/);
    if (kv) {
      currentKey = kv[1].trim();
      let val = kv[2].trim();
      if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
        val = val.slice(1, -1);
      }
      parsed[currentKey] = val;
    } else if (currentKey && /^\s+/.test(line)) {
      parsed[currentKey] = `${parsed[currentKey]} ${line.trim()}`.trim();
    }
  }

  const keywordsRaw = parsed.keywords || '';
  const keywords = keywordsRaw
    .replace(/^\[|\]$/g, '')
    .split(',')
    .map((s) => s.trim().replace(/^["']|["']$/g, ''))
    .filter(Boolean);

  const cleanTopic = parsed.topic?.trim();
  const titleVal = parsed.title || defaults.title;
  const abstractVal = parsed.abstract || '';
  const detected = detectDirectionAndLang(
    parsed.dir,
    parsed.lang,
    parsed.rtl,
    `${titleVal} ${abstractVal} ${body}`
  );

  return {
    meta: {
      slug: parsed.slug || fallbackSlug,
      title: titleVal,
      subtitle: parsed.subtitle || undefined,
      author: parsed.author || defaults.author,
      date: parsed.date || defaults.date,
      topic: cleanTopic ? cleanTopic : undefined,
      abstract: abstractVal,
      keywords,
      paperNumber: parsed.paperNumber || undefined,
      dir: detected.dir,
      lang: detected.lang,
    },
    body,
  };
}

function slugifyHeading(text: string): string {
  return text
    .toLowerCase()
    .replace(/<[^>]+>/g, '')
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-') || 'section';
}

function escapeHtmlAttr(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function normalizeMediaKey(href: string): string {
  return href.trim().replace(/^\.\//, '');
}

export function compileLatexMarkdown(
  raw: string,
  fallbackSlug = 'draft',
  mediaPreviews?: MediaPreviewMap
): CompiledPost {
  const { meta, body } = parseFrontmatter(raw, fallbackSlug);

  // 1. Protect fenced code blocks and inline code so math extraction never touches code examples
  const codeSlots: string[] = [];
  let working = body.replace(/```[\s\S]*?```|`[^`\n]+`/g, (match) => {
    const idx = codeSlots.length;
    codeSlots.push(match);
    return `@@CODE_SLOT_${idx}@@`;
  });

  // 2. Extract math blocks & inline math FIRST (so footnotes and theorems both support math)
  const mathSlots: MathSlot[] = [];
  const labelMap = new Map<string, { num: number; eqId: string }>();
  let eqCounter = 0;

  const registerDisplayMath = (rawTex: string, numbered: boolean): string => {
    let cleanTex = rawTex.trim();
    let label: string | undefined;

    const labelMatch = cleanTex.match(/\\label\{([^}]+)\}/);
    if (labelMatch) {
      label = labelMatch[1].trim();
      cleanTex = cleanTex.replace(/\\label\{[^}]+\}/g, '').trim();
    }

    let eqNumber: number | undefined;
    let eqId: string | undefined;
    if (numbered || label) {
      eqCounter += 1;
      eqNumber = eqCounter;
      eqId = label ? `eq-${label.replace(/[^a-zA-Z0-9_-]/g, '-')}` : `eq-${eqNumber}`;
      if (label) {
        labelMap.set(label, { num: eqNumber, eqId });
      }
    }

    const idx = mathSlots.length;
    mathSlots.push({
      tex: cleanTex,
      display: true,
      html: renderKatex(cleanTex, true),
      eqNumber,
      eqId,
    });
    return `\n\n<div data-math-block="${idx}"></div>\n\n`;
  };

  // 2a. Named LaTeX display environments: equation, equation*, align, align*, gather, gather*
  working = working.replace(
    /\\begin\{(equation\*?|align\*?|gather\*?)\}([\s\S]*?)\\end\{\1\}/g,
    (_, env: string, inner: string) => {
      const isStarred = env.endsWith('*');
      const baseEnv = env.replace('*', '');
      if (baseEnv === 'equation') {
        return registerDisplayMath(inner, !isStarred);
      }
      if (!isStarred && /\\label\{[^}]+\}/.test(inner)) {
        const innerEnv = baseEnv === 'align' ? 'aligned' : 'gathered';
        return registerDisplayMath(`\\begin{${innerEnv}}\n${inner}\n\\end{${innerEnv}}`, true);
      }
      return registerDisplayMath(`\\begin{${env}}\n${inner}\n\\end{${env}}`, false);
    }
  );

  // 2b. \[ ... \] display math
  working = working.replace(/\\\[([\s\S]*?)\\\]/g, (_, inner: string) => {
    const hasLabel = /\\label\{[^}]+\}/.test(inner);
    return registerDisplayMath(inner, hasLabel);
  });

  // 2c. $$ ... $$ display math (optionally followed by {#eq:label})
  working = working.replace(/\$\$([\s\S]*?)\$\$(?:\s*\{#([^}]+)\})?/g, (_, inner: string, hashLabel?: string) => {
    let tex = inner;
    if (hashLabel && !/\\label\{/.test(tex)) {
      tex = `${tex}\n\\label{${hashLabel}}`;
    }
    const hasLabel = /\\label\{[^}]+\}/.test(tex);
    return registerDisplayMath(tex, hasLabel);
  });

  // 2d. \( ... \) inline math
  working = working.replace(/\\\(([\s\S]*?)\\\)/g, (_, inner: string) => {
    const idx = mathSlots.length;
    mathSlots.push({
      tex: inner.trim(),
      display: false,
      html: renderKatex(inner, false),
    });
    return `<span data-math-inline="${idx}"></span>`;
  });

  // 2e. $ ... $ inline math (avoiding currency like "$50" or escaped \$)
  working = working.replace(/(?<!\\)\$(?!\s)((?:\\\$|[^$\n])+?)(?<!\s|\\)\$/g, (full, inner: string) => {
    if (/^\d+(?:[.,]\d+)?$/.test(inner.trim())) {
      return full;
    }
    const idx = mathSlots.length;
    mathSlots.push({
      tex: inner.trim(),
      display: false,
      html: renderKatex(inner, false),
    });
    return `<span data-math-inline="${idx}"></span>`;
  });

  // 3. Extract footnote definitions [^id]: text
  const footnotes = new Map<string, string>();
  const footnoteOrder: string[] = [];
  working = working.replace(
    /^\[\^([A-Za-z0-9_-]+)\]:\s*(.+(?:\n(?: {2,}|\t).+)*)$/gm,
    (_, id: string, text: string) => {
      const cleaned = text.replace(/\n(?: {2,}|\t)/g, ' ').trim();
      footnotes.set(id, cleaned);
      return '';
    }
  );

  // 4. Process LaTeX theorem-like fenced blocks (:::theorem [Title] ... :::)
  const isPersian = meta.dir === 'rtl' && meta.lang.startsWith('fa');
  const envCounters: Record<string, number> = {};
  const envLabels: Record<string, { label: string; italic: boolean }> = isPersian
    ? {
        theorem: { label: 'قضیه', italic: false },
        lemma: { label: 'لم', italic: false },
        proposition: { label: 'گزاره', italic: false },
        corollary: { label: 'نتیجه', italic: false },
        definition: { label: 'تعریف', italic: false },
        remark: { label: 'تذکر', italic: false },
        example: { label: 'مثال', italic: false },
      }
    : {
        theorem: { label: 'Theorem', italic: true },
        lemma: { label: 'Lemma', italic: true },
        proposition: { label: 'Proposition', italic: true },
        corollary: { label: 'Corollary', italic: true },
        definition: { label: 'Definition', italic: false },
        remark: { label: 'Remark', italic: false },
        example: { label: 'Example', italic: false },
      };

  const envSlots: string[] = [];
  working = working.replace(
    /^:::(theorem|lemma|proposition|corollary|definition|remark|example|proof)(?:[ \t]+(.+))?\n([\s\S]*?)\n:::[ \t]*$/gm,
    (_, kind: string, rawTitle: string | undefined, innerMd: string) => {
      const idx = envSlots.length;
      const cleanTitle = rawTitle ? rawTitle.trim() : '';

      const innerHtml = marked.parse(innerMd.trim(), { async: false }) as string;

      if (kind === 'proof') {
        const proofLabel = isPersian
          ? cleanTitle
            ? `اثبات (${cleanTitle}).`
            : 'اثبات.'
          : cleanTitle
            ? `Proof (${cleanTitle}).`
            : 'Proof.';
        envSlots.push(
          `<div class="latex-proof"><span class="latex-proof-label">${proofLabel}</span><div class="latex-proof-body">${innerHtml}</div><span class="latex-qed" title="Q.E.D.">∎</span></div>`
        );
      } else {
        envCounters[kind] = (envCounters[kind] || 0) + 1;
        const cfg = envLabels[kind];
        const titlePart = cleanTitle ? ` <span class="latex-env-title">(${cleanTitle})</span>` : '';
        envSlots.push(
          `<section class="latex-env ${cfg.italic ? 'latex-env--italic' : ''}"><span class="latex-env-header">${cfg.label} ${envCounters[kind]}${titlePart}.</span><div class="latex-env-body">${innerHtml}</div></section>`
        );
      }

      return `\n\n@@ENV_SLOT_${idx}@@\n\n`;
    }
  );

  // 5. Restore code slots before marked runs
  working = working.replace(/@@CODE_SLOT_(\d+)@@/g, (_, idxStr: string) => codeSlots[Number(idxStr)]);

  // 6. Configure marked renderer to capture TOC headings and wrap tables cleanly
  const toc: TocHeading[] = [];
  const usedIds = new Set<string>();

  const renderer = new Renderer();
  renderer.heading = ({ tokens, depth }) => {
    const renderedText = marked.Parser.parseInline(tokens);
    const plainText = renderedText.replace(/<[^>]+>/g, '').trim() || 'Section';
    if (depth === 2 || depth === 3) {
      let id = slugifyHeading(plainText);
      let suffix = 2;
      while (usedIds.has(id)) {
        id = `${slugifyHeading(plainText)}-${suffix++}`;
      }
      usedIds.add(id);
      toc.push({ id, text: plainText, html: renderedText, level: depth });
      return `<h${depth} id="${id}">${renderedText}</h${depth}>\n`;
    }
    return `<h${depth}>${renderedText}</h${depth}>\n`;
  };

  renderer.table = function (token) {
    const headerCells = token.header
      .map((cell, i) => {
        const align = token.align[i] ? ` style="text-align:${token.align[i]}"` : '';
        return `<th${align}>${this.parser.parseInline(cell.tokens)}</th>`;
      })
      .join('');
    const bodyRows = token.rows
      .map((row) => {
        const cells = row
          .map((cell, i) => {
            const align = token.align[i] ? ` style="text-align:${token.align[i]}"` : '';
            return `<td${align}>${this.parser.parseInline(cell.tokens)}</td>`;
          })
          .join('');
        return `<tr>${cells}</tr>`;
      })
      .join('');
    return `<div class="table-wrap"><table><thead><tr>${headerCells}</tr></thead><tbody>${bodyRows}</tbody></table></div>\n`;
  };

  renderer.image = ({ href, title, text }) => {
    const cleanHref = (href || '').trim();
    if (!cleanHref) return '';
    const mediaKey = normalizeMediaKey(cleanHref);
    const preview = mediaPreviews?.[mediaKey];
    const cleanPath = cleanHref.split(/[?#]/)[0].toLowerCase();
    const isVideo =
      Boolean(preview?.mimeType.startsWith('video/')) ||
      /\.(mp4|webm|mov|ogg)$/.test(cleanPath);

    const altText = (text || '').trim();
    const captionText = (title || altText).trim();
    const safeHref = escapeHtmlAttr(cleanHref);
    const safeAlt = escapeHtmlAttr(altText || 'Figure');
    const safeCaption = captionText ? `<figcaption>${escapeHtmlAttr(captionText)}</figcaption>` : '';

    if (isVideo) {
      return `<figure class="latex-figure"><video src="${safeHref}" controls loop muted playsinline preload="metadata"></video>${safeCaption}</figure>\n`;
    }

    return `<figure class="latex-figure"><img src="${safeHref}" alt="${safeAlt}" loading="lazy" />${safeCaption}</figure>\n`;
  };

  let html = marked.parse(working, {
    renderer,
    gfm: true,
    breaks: false,
    async: false,
  }) as string;

  html = html.replace(/<p>\s*(<figure class="latex-figure">[\s\S]*?<\/figure>)\s*<\/p>/g, '$1');

  // 7. Restore theorem/proof environment slots
  html = html.replace(/(?:<p>)?@@ENV_SLOT_(\d+)@@(?:<\/p>)?/g, (_, idxStr: string) => envSlots[Number(idxStr)]);

  // 8. Resolve inline footnote references [^id]
  html = html.replace(/\[\^([A-Za-z0-9_-]+)\]/g, (full, id: string) => {
    if (!footnotes.has(id)) return full;
    let orderIdx = footnoteOrder.indexOf(id);
    if (orderIdx === -1) {
      footnoteOrder.push(id);
      orderIdx = footnoteOrder.length - 1;
    }
    const num = orderIdx + 1;
    return `<a href="#fn-${id}" id="fnref-${id}" class="footnote-ref" aria-label="Footnote ${num}">[${num}]</a>`;
  });

  // Append footnotes block if any were referenced
  if (footnoteOrder.length > 0) {
    const items = footnoteOrder
      .map((id, i) => {
        const rawNote = footnotes.get(id) || '';
        const noteHtml = marked.parseInline(rawNote, { async: false }) as string;
        return `<li id="fn-${id}"><span class="font-sans text-xs text-stone-500 dark:text-stone-400 mr-1.5 tabular-nums">[${i + 1}]</span>${noteHtml} <a href="#fnref-${id}" class="footnote-backref font-sans text-xs ml-1" aria-label="Back to reference">↩</a></li>`;
      })
      .join('\n');
    const footnotesTitle = isPersian ? 'یادداشت‌ها و مراجع' : 'Notes &amp; References';
    html += `\n<section class="latex-footnotes" aria-label="Footnotes"><h2>${footnotesTitle}</h2><ol class="list-none !ml-0 !pl-0">${items}</ol></section>`;
  }

  // 9. Resolve \eqref{label} and \ref{label} in prose
  html = html.replace(/\\(eq)?ref\{([^}]+)\}/g, (full, isEq: string | undefined, label: string) => {
    const entry = labelMap.get(label.trim());
    if (!entry) return full;
    const text = isEq ? `(${entry.num})` : `${entry.num}`;
    return `<a href="#${entry.eqId}" class="eq-ref">${text}</a>`;
  });

  // 9b. Sanitize Markdown HTML before hydrating KaTeX slots and local blob previews
  if (typeof window !== 'undefined') {
    html = DOMPurify.sanitize(html, {
      USE_PROFILES: { html: true, svg: true },
      ADD_TAGS: ['figure', 'figcaption', 'marker', 'defs', 'video', 'source'],
      ADD_ATTR: [
        'data-math-block',
        'data-math-inline',
        'marker-end',
        'marker-mid',
        'refX',
        'refY',
        'markerWidth',
        'markerHeight',
        'orient',
        'role',
        'aria-label',
        'aria-hidden',
        'controls',
        'loop',
        'muted',
        'playsinline',
        'autoplay',
        'preload',
        'poster',
        'loading',
      ],
      FORBID_TAGS: ['script', 'style', 'iframe', 'object', 'embed', 'foreignObject'],
    });
  }

  // 9c. Resolve attached local media previews (./media/<file> -> trusted blob: URL in Composer)
  if (mediaPreviews) {
    html = html.replace(
      /(<(?:img|video)\b[^>]*\bsrc=")([^"]+)(")/g,
      (full, prefix: string, srcVal: string, suffix: string) => {
        const key = normalizeMediaKey(srcVal);
        const preview = mediaPreviews[key];
        if (!preview || !preview.url.startsWith('blob:')) return full;
        return `${prefix}${escapeHtmlAttr(preview.url)}${suffix}`;
      }
    );
  }

  // 10. Hydrate math slots (including inside TOC labels if any heading had inline math!)
  const hydrateMath = (input: string): string => {
    let out = input.replace(/(?:<p>)?<div data-math-block="(\d+)"><\/div>(?:<\/p>)?/g, (_, idxStr: string) => {
      const slot = mathSlots[Number(idxStr)];
      if (!slot) return '';
      const idAttr = slot.eqId ? ` id="${slot.eqId}"` : '';
      const numSpan = slot.eqNumber ? `<span class="eq-num">(${slot.eqNumber})</span>` : '';
      const encodedTex = encodeURIComponent(slot.tex);
      return `<div class="eq-row"${idAttr}><div class="eq-math">${slot.html}</div>${numSpan}<button type="button" class="eq-copy-btn" data-copy-tex="${encodedTex}" aria-label="Copy LaTeX source">Copy TeX</button></div>`;
    });

    out = out.replace(/<span data-math-inline="(\d+)"><\/span>/g, (_, idxStr: string) => {
      const slot = mathSlots[Number(idxStr)];
      return slot ? slot.html : '';
    });

    return out;
  };

  html = hydrateMath(html);

  // Hydrate TOC heading HTML so headings containing $...$ display crisp KaTeX
  const hydratedToc = toc.map((item) => {
    const safeHeadingHtml =
      typeof window !== 'undefined'
        ? DOMPurify.sanitize(item.html, {
            USE_PROFILES: { html: true },
            ADD_ATTR: ['data-math-inline'],
            FORBID_TAGS: ['script', 'style', 'iframe', 'object', 'embed'],
          })
        : item.html;
    return {
      ...item,
      text: item.text.trim(),
      html: hydrateMath(safeHeadingHtml),
    };
  });

  // 11. Reading time estimate
  const wordCount = body
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/\$\$[\s\S]*?\$\$/g, ' equation ')
    .replace(/\$[^$\n]+\$/g, ' math ')
    .split(/\s+/)
    .filter(Boolean).length;
  const readingMinutes = Math.max(2, Math.round(wordCount / 185));

  return {
    meta,
    html,
    toc: hydratedToc,
    readingMinutes,
    equationCount: mathSlots.filter((m) => m.display).length,
    rawSource: raw,
  };
}
