import { siteConfig } from '../siteConfig';
import { MathContent } from './MathContent';
import { compileLatexMarkdown } from '../lib/latexMarkdown';
import { useMemo } from 'react';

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
          1. Publishing to GitHub Pages
        </h2>
        <p>
          This repository is configured as a zero-backend static site using relative asset paths (<code className="font-latex-mono text-sm">base: './'</code>) and hash-based routing (<code className="font-latex-mono text-sm">#/post/slug</code>), ensuring that deep links and page refreshes never produce 404 errors on GitHub Pages—whether hosted at a user root or a project subpath.
        </p>
        <ol className="ml-6 list-decimal space-y-2.5 text-base">
          <li>
            <strong>Add a new article:</strong> Write a post in the{' '}
            <a href="#/compose" className="text-[#1E3A8A] underline underline-offset-3 dark:text-[#93C5FD]">
              Compose Workbench
            </a>{' '}
            (where any author can set their name, choose an existing topic or create a new one, and preview locally) or save a Markdown file directly into <code className="font-latex-mono text-xs">src/posts/my-paper.md</code>. Every <code className="font-latex-mono text-xs">.md</code> file in that folder is automatically discovered and compiled at build time.
          </li>
          <li>
            <strong>Configure platform title:</strong> Update the publication title and masthead description in <code className="font-latex-mono text-xs">src/siteConfig.ts</code>.
          </li>
          <li>
            <strong>Deploy automatically:</strong> Push to the <code className="font-latex-mono text-xs">main</code> branch on GitHub and enable <em>Settings → Pages → Source: GitHub Actions</em>. The included workflow (<code className="font-latex-mono text-xs">.github/workflows/deploy.yml</code>) runs <code className="font-latex-mono text-xs">npm run build</code> and publishes <code className="font-latex-mono text-xs">dist/</code>.
          </li>
        </ol>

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
            <strong>Footnotes &amp; Figures:</strong> Standard <code className="font-latex-mono text-xs">[^1]</code> footnotes and responsive <code className="font-latex-mono text-xs">&lt;figure class="latex-figure"&gt;</code> SVG diagrams.
          </li>
        </ul>

        <div className="mt-6">
          <MathContent html={macroDemo.html} dropCap={false} />
        </div>
      </section>
    </main>
  );
}
