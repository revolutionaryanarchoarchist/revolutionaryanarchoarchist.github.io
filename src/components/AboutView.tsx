import { useMemo } from 'react';
import { compileLatexMarkdown } from '../lib/latexMarkdown';
import { siteConfig } from '../siteConfig';
import { MathContent } from './MathContent';

const MACROS_DEMO_MD = `
The built-in KaTeX renderer preloads standard blackboard bold, operator, and differential macros so your Markdown stays as concise as native LaTeX:

| Macro | Expands To | Example |
| :--- | :--- | :--- |
| \`\\R\`, \`\\C\`, \`\\N\`, \`\\Z\` | $\\mathbb{R}, \\mathbb{C}, \\mathbb{N}, \\mathbb{Z}$ | $f : \\R^n \\to \\C$ |
| \`\\E\`, \`\\P\`, \`\\Var\`, \`\\Cov\` | $\\mathbb{E}, \\mathbb{P}, \\operatorname{Var}, \\operatorname{Cov}$ | $\\E[X^2] - (\\E[X])^2 = \\Var(X)$ |
| \`\\norm{x}\`, \`\\abs{x}\`, \`\\inner{x}{y}\` | Norms & inner products | $\\abs{\\inner{u}{v}} \\le \\norm{u}\\norm{v}$ |
| \`\\dd{x}\`, \`\\pdv{f}{x}\`, \`\\dv{y}{t}\` | Differentials & derivatives | $\\int \\pdv{L}{q}\\dd{t}$ |
| \`\\argmax\`, \`\\argmin\`, \`\\tr\`, \`\\rank\` | Mathematical operators | $\\theta^\\star = \\argmin_\\theta \\norm{A\\theta - b}_2$ |
`;

export function AboutView() {
  const macroDemo = useMemo(() => compileLatexMarkdown(MACROS_DEMO_MD, 'macros'), []);

  return (
    <main className="mx-auto max-w-[68ch] px-4 py-10 sm:px-8 sm:py-14">
      <header className="border-b border-[#D6CEBE] pb-6 dark:border-[#322E28]">
        <p className="text-xs font-medium uppercase tracking-widest text-[#57534E] dark:text-[#A8A29E]">
          Colophon &amp; Publishing Guide
        </p>
        <h1 className="font-latex-serif mt-2 text-4xl font-semibold text-[#1C1917] dark:text-[#F5F2EB]">
          About {siteConfig.title}
        </h1>
        <p className="font-latex-serif mt-3 text-lg leading-relaxed text-[#44403C] dark:text-[#C7C1B6]">
          {siteConfig.colophonAbstract}
        </p>
      </header>

      <section className="mt-10 space-y-5 font-latex-serif text-[1.125rem] leading-relaxed text-[#1C1917] dark:text-[#E7E3DC]">
        <h2 className="border-b border-[#E7E2D8] pb-2 text-2xl font-semibold dark:border-[#2C2925]">
          1. Platform Architecture
        </h2>
        <p>
          {siteConfig.title} operates as a Git-backed static publication: articles live as plain Markdown files alongside their media assets in the repository, while a lightweight edge gateway handles browser submissions from{' '}
          <a href="#/compose" className="text-[#1E3A8A] underline underline-offset-3 dark:text-[#93C5FD]">
            Compose
          </a>
          . There is no runtime database or application server.
        </p>
        <ul className="ml-6 list-disc space-y-3 text-base">
          <li>
            <strong>Static Frontend &amp; Typesetting Engine:</strong> Built as a React and Vite single-page application using hash routing (<code className="font-latex-mono text-xs">#/post/…</code>). All <code className="font-latex-mono text-xs">src/posts/*.md</code> files are discovered at build time, compiled through a custom LaTeX-first pipeline (extracting math for <strong>KaTeX</strong> before Markdown parsing and <strong>DOMPurify</strong> sanitization), and rendered identically in both published articles and the live Compose preview.
          </li>
          <li>
            <strong>Edge Publishing Gateway:</strong> When an author publishes a new article or saves edits from Compose, the request goes to a Cloudflare Worker (<code className="font-latex-mono text-xs">/api/publish</code> and <code className="font-latex-mono text-xs">/api/edit</code>). Each article stores its own salted edit password hash alongside the repository content so only someone with that article's password can modify it. The Worker validates inputs, commits attached media to <code className="font-latex-mono text-xs">public/media/</code> and the article source to <code className="font-latex-mono text-xs">src/posts/</code> on <code className="font-latex-mono text-xs">main</code>, and dispatches the deployment workflow.
          </li>
          <li>
            <strong>Automated Build &amp; Static Delivery:</strong> GitHub Actions (<code className="font-latex-mono text-xs">deploy.yml</code>) bundles the updated posts, KaTeX stylesheets, and media assets into static files and deploys them directly to GitHub Pages, keeping every published note versioned in Git history.
          </li>
        </ul>

        <h2 className="mt-10 border-b border-[#E7E2D8] pb-2 text-2xl font-semibold dark:border-[#2C2925]">
          2. Supported LaTeX Syntax &amp; Environments
        </h2>
        <p>
          Mathematical expressions are compiled via <strong>KaTeX</strong> before Markdown parsing so underscores, asterisks, and matrices remain untouched:
        </p>
        <ul className="ml-6 list-disc space-y-2 text-base">
          <li>
            <strong>Inline math:</strong> <code className="font-latex-mono text-xs">$...$</code> or <code className="font-latex-mono text-xs">\(...\)</code>
          </li>
          <li>
            <strong>Display math:</strong> <code className="font-latex-mono text-xs">$$...$$</code>, <code className="font-latex-mono text-xs">\[...\]</code>, <code className="font-latex-mono text-xs">\begin&#123;equation&#125;</code>, <code className="font-latex-mono text-xs">\begin&#123;align&#125;</code>, and <code className="font-latex-mono text-xs">\begin&#123;gather&#125;</code> (with automatic numbering and <code className="font-latex-mono text-xs">\label&#123;...&#125;</code> / <code className="font-latex-mono text-xs">\eqref&#123;...&#125;</code> cross-references).
          </li>
          <li>
            <strong>Theorem blocks:</strong> Fenced environments <code className="font-latex-mono text-xs">:::theorem Title</code>, <code className="font-latex-mono text-xs">:::lemma</code>, <code className="font-latex-mono text-xs">:::proposition</code>, <code className="font-latex-mono text-xs">:::definition</code>, <code className="font-latex-mono text-xs">:::remark</code>, and <code className="font-latex-mono text-xs">:::proof</code> (rendered with a right-aligned QED marker ∎).
          </li>
          <li>
            <strong>Animations, GIFs &amp; Figures:</strong> Paste or drop GIFs, images, or MP4/WebM videos directly into the Compose editor (<code className="font-latex-mono text-xs">![Caption](./media/clip.gif)</code>), or embed <code className="font-latex-mono text-xs">&lt;figure class="latex-figure"&gt;</code> SVG diagrams and <code className="font-latex-mono text-xs">[^1]</code> footnotes.
          </li>
        </ul>

        <div className="mt-6">
          <MathContent html={macroDemo.html} dropCap={false} />
        </div>
      </section>
    </main>
  );
}
