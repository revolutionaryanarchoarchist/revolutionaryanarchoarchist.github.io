import { ArrowLeft, ArrowRight, Check, Code2, Copy, FileText, Pencil, Printer, Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { BlogPostEntry, formatAcademicDate } from '../lib/posts';
import { MathContent } from './MathContent';

interface ArticleViewProps {
  post: BlogPostEntry;
  prevPost?: BlogPostEntry;
  nextPost?: BlogPostEntry;
  onNavigate: (hash: string) => void;
  onEditPost?: (slug: string) => void;
  onDeleteLocalPost?: (slug: string) => void;
}

export function ArticleView({
  post,
  prevPost,
  nextPost,
  onNavigate,
  onEditPost,
  onDeleteLocalPost,
}: ArticleViewProps) {
  const [viewMode, setViewMode] = useState<'typeset' | 'source'>('typeset');
  const [copiedSource, setCopiedSource] = useState(false);
  const isRtl = post.meta.dir === 'rtl';

  useEffect(() => {
    setViewMode('typeset');
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [post.meta.slug]);

  const handleCopyMarkdown = () => {
    navigator.clipboard?.writeText(post.rawSource).then(() => {
      setCopiedSource(true);
      window.setTimeout(() => setCopiedSource(false), 1800);
    });
  };

  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-8 sm:py-12">
      {/* Return Link */}
      <div className="no-print mb-8">
        <a
          href="#/"
          onClick={(e) => {
            e.preventDefault();
            onNavigate('#/');
          }}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[#57534E] transition-colors hover:text-[#1C1917] dark:text-[#A8A29E] dark:hover:text-[#F5F2EB]"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Return to Contents</span>
        </a>
      </div>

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
                {/* LaTeX Document Title Block */}
                <header
                  dir={isRtl ? 'rtl' : 'ltr'}
                  lang={post.meta.lang}
                  className="article-title-block mx-auto max-w-[68ch] border-b border-[#D6CEBE] pb-8 text-center dark:border-[#322E28] print:max-w-none print:border-b print:border-[#1c1917] print:pb-5"
                >
                  <div className="flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-xs text-[#57534E] dark:text-[#A8A29E] print:text-[#44403c]">
                    {post.isLocalDraft && (
                      <>
                        <span className="no-print font-medium text-[#1E3A8A] dark:text-[#93C5FD]">Local Draft</span>
                        <span className="no-print" aria-hidden="true">·</span>
                      </>
                    )}
                    {post.meta.paperNumber && (
                      <>
                        <span className="font-latex-mono">{post.meta.paperNumber}</span>
                        <span aria-hidden="true">·</span>
                      </>
                    )}
                    {post.meta.topic && (
                      <>
                        <span className={isRtl ? 'font-persian' : ''}>{post.meta.topic}</span>
                        <span aria-hidden="true">·</span>
                      </>
                    )}
                    <time className={isRtl ? 'font-persian' : ''} dateTime={post.meta.date}>
                      {formatAcademicDate(post.meta.date, post.meta.lang)}
                    </time>
                  </div>

                  <h1
                    className={`${isRtl ? 'font-persian' : 'font-latex-serif'} mt-4 text-[clamp(1.95rem,3.8vw,2.85rem)] font-semibold leading-[1.2] tracking-tight text-[#1C1917] dark:text-[#F5F2EB] print:mt-3 print:text-[21pt] print:leading-[1.25] print:text-black`}
                    style={{ textWrap: 'balance' }}
                  >
                    {post.meta.title}
                  </h1>

                  {post.meta.subtitle && (
                    <p
                      className={`${isRtl ? 'font-persian' : 'font-latex-serif italic'} mt-3 text-lg leading-snug text-[#57534E] dark:text-[#C7C1B6] print:mt-2 print:text-[12pt] print:text-[#333333]`}
                    >
                      {post.meta.subtitle}
                    </p>
                  )}

                  <p
                    className={`${isRtl ? 'font-persian' : 'font-latex-serif'} mt-5 text-base text-[#292524] dark:text-[#D6D3CD] print:mt-3.5 print:text-[11pt] print:text-black`}
                  >
                    {post.meta.author}
                    <span className="no-print mx-2 text-[#A8A29E]" aria-hidden="true">
                      ·
                    </span>
                    <span className="no-print font-latex-sans text-sm text-[#57534E] tabular-nums dark:text-[#A8A29E]">
                      {post.readingMinutes} min read · {post.equationCount} display equations
                    </span>
                  </p>

                  {/* Formal LaTeX Abstract */}
                  {post.meta.abstract && (
                    <div
                      className={`mt-7 border-t border-[#E7E2D8] pt-5 ${
                        isRtl ? 'text-right' : 'text-left'
                      } dark:border-[#2C2925] print:mt-4 print:border-[#d6cebe] print:pt-3.5`}
                    >
                      <p
                        className={`${isRtl ? 'font-persian leading-loose' : 'font-latex-serif leading-relaxed'} text-[1.02rem] text-[#292524] dark:text-[#D6D3CD] print:text-[10pt] print:leading-[1.6] print:text-black print:text-justify`}
                      >
                        <span
                          className={`${
                            isRtl
                              ? 'font-persian ml-2 font-bold'
                              : 'font-latex-sans mr-2 text-xs font-semibold uppercase tracking-wider'
                          } text-[#1C1917] dark:text-[#F5F2EB] print:text-black`}
                        >
                          {isRtl ? 'چکیده:' : 'Abstract.'}
                        </span>
                        {post.meta.abstract}
                      </p>
                    </div>
                  )}

        {/* Document Toolbar (Below Abstract, never in top bar) */}
        <div dir="ltr" className="no-print mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[#E7E2D8] pt-4 text-left dark:border-[#2C2925]">
          <div className="flex items-center gap-1 rounded-md bg-[#F2EDE3] p-1 dark:bg-[#1E1C18]">
            <button
              type="button"
              onClick={() => setViewMode('typeset')}
              className={`inline-flex items-center gap-1.5 rounded px-2.5 py-1 text-xs font-medium transition-colors ${
                viewMode === 'typeset'
                  ? 'bg-[#FBF9F5] text-[#1C1917] shadow-xs dark:bg-[#2C2924] dark:text-[#F5F2EB]'
                  : 'text-[#57534E] hover:text-[#1C1917] dark:text-[#A8A29E] dark:hover:text-[#F5F2EB]'
              }`}
            >
              <FileText className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Typeset</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('source')}
              className={`inline-flex items-center gap-1.5 rounded px-2.5 py-1 text-xs font-medium transition-colors ${
                viewMode === 'source'
                  ? 'bg-[#FBF9F5] text-[#1C1917] shadow-xs dark:bg-[#2C2924] dark:text-[#F5F2EB]'
                  : 'text-[#57534E] hover:text-[#1C1917] dark:text-[#A8A29E] dark:hover:text-[#F5F2EB]'
              }`}
            >
              <Code2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>TeX / Markdown</span>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {onEditPost && (
              <button
                type="button"
                onClick={() => onEditPost(post.meta.slug)}
                className="inline-flex items-center gap-1.5 rounded-md border border-[#1E3A8A]/40 bg-[#FBF9F5] px-3 py-1.5 text-xs font-medium text-[#1E3A8A] transition-colors hover:bg-[#EFF6FF] dark:border-[#93C5FD]/40 dark:bg-[#1B1916] dark:text-[#93C5FD] dark:hover:bg-[#1E293B]"
              >
                <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Edit</span>
              </button>
            )}

            {post.isLocalDraft && onDeleteLocalPost && (
              <button
                type="button"
                onClick={() => onDeleteLocalPost(post.meta.slug)}
                className="inline-flex items-center gap-1.5 rounded-md border border-[#D6CEBE] bg-[#FBF9F5] px-3 py-1.5 text-xs font-medium text-[#9A3412] transition-colors hover:bg-[#EFEAE0] dark:border-[#36322C] dark:bg-[#1B1916] dark:text-[#FCA5A5] dark:hover:bg-[#26231F]"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Remove Draft</span>
              </button>
            )}

            <button
              type="button"
              onClick={handleCopyMarkdown}
              className="inline-flex items-center gap-1.5 rounded-md border border-[#D6CEBE] bg-[#FBF9F5] px-3 py-1.5 text-xs font-medium text-[#292524] transition-colors hover:bg-[#EFEAE0] dark:border-[#36322C] dark:bg-[#1B1916] dark:text-[#EAE6DF] dark:hover:bg-[#26231F]"
            >
              {copiedSource ? (
                <>
                  <Check className="h-3.5 w-3.5 text-[#14532D] dark:text-[#86EFAC]" aria-hidden="true" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Copy Source</span>
                </>
              )}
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
      </header>

      {/* Responsive Reading Grid: 68ch Document Column + Right Margin Contents */}
      <div className="mt-10 lg:grid lg:grid-cols-[minmax(0,68ch)_230px] lg:justify-center lg:gap-12 print:mt-6 print:block">
        <div className="mx-auto w-full max-w-[68ch] lg:mx-0 print:max-w-none">
          {/* Mobile Collapsible Table of Contents */}
          {viewMode === 'typeset' && post.toc.length > 0 && (
            <details
              dir={isRtl ? 'rtl' : 'ltr'}
              className="no-print mb-8 rounded-md border border-[#E2DCCF] bg-[#F7F4EE] px-4 py-3 lg:hidden dark:border-[#2E2A24] dark:bg-[#191714]"
            >
              <summary className="cursor-pointer text-xs font-semibold uppercase tracking-wider text-[#44403C] dark:text-[#C7C1B6]">
                {isRtl ? `فهرست مطالب (${post.toc.length})` : `Section Contents (${post.toc.length})`}
              </summary>
              <nav aria-label="Article sections" className="mt-3 space-y-1.5 border-t border-[#E7E2D8] pt-2.5 dark:border-[#2C2925]">
                {post.toc.map((heading) => (
                  <button
                    key={heading.id}
                    type="button"
                    onClick={() => scrollToSection(heading.id)}
                    className={`block w-full ${
                      isRtl ? 'text-right font-persian' : 'text-left font-latex-serif'
                    } text-sm text-[#292524] hover:text-[#1E3A8A] dark:text-[#D6D3CD] dark:hover:text-[#93C5FD] ${
                      heading.level === 3 ? (isRtl ? 'pr-4 text-xs' : 'pl-4 text-xs') : ''
                    }`}
                  >
                    <span dangerouslySetInnerHTML={{ __html: heading.html }} />
                  </button>
                ))}
              </nav>
            </details>
          )}

          {viewMode === 'typeset' ? (
            <MathContent html={post.html} dropCap dir={isRtl ? 'rtl' : 'ltr'} lang={post.meta.lang} />
          ) : (
            <div className="rounded-md border border-[#E2DCCF] bg-[#F4F0E8] p-4 sm:p-6 dark:border-[#2E2A24] dark:bg-[#1A1815]">
              <div className="mb-3 flex items-center justify-between border-b border-[#E2DCCF] pb-2 dark:border-[#2E2A24]">
                <span className="font-latex-mono text-xs text-[#57534E] dark:text-[#A8A29E]">
                  {post.sourceFilePath || `src/posts/${post.meta.slug}.md`}
                </span>
                <span className="text-xs text-[#57534E] dark:text-[#A8A29E]">Markdown + LaTeX</span>
              </div>
              <pre
                dir={isRtl ? 'rtl' : 'ltr'}
                style={{ unicodeBidi: 'plaintext' }}
                className={`overflow-x-auto ${
                  isRtl ? 'font-persian-editor' : 'font-latex-mono'
                } text-xs leading-relaxed text-[#1C1917] whitespace-pre-wrap break-words dark:text-[#E7E3DC]`}
              >
                {post.rawSource}
              </pre>
            </div>
          )}

          {/* Previous / Next Monograph Navigation */}
          <nav
            aria-label="Adjacent monographs"
            className="no-print mt-14 grid grid-cols-1 gap-4 border-t border-[#D6CEBE] pt-8 sm:grid-cols-2 dark:border-[#322E28]"
          >
            <div>
              {prevPost && (
                <a
                  href={`#/post/${prevPost.meta.slug}`}
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate(`#/post/${prevPost.meta.slug}`);
                  }}
                  className="group block rounded-md border border-transparent p-3 transition-colors hover:border-[#E2DCCF] hover:bg-[#F7F4EE] dark:hover:border-[#2E2A24] dark:hover:bg-[#191714]"
                >
                  <span className="inline-flex items-center gap-1 text-xs text-[#57534E] dark:text-[#A8A29E]">
                    <ArrowLeft className="h-3 w-3" aria-hidden="true" />
                    <span>Newer Paper</span>
                  </span>
                  <p className="font-latex-serif mt-1 text-base font-semibold text-[#1C1917] group-hover:text-[#1E3A8A] dark:text-[#EAE6DF] dark:group-hover:text-[#93C5FD]">
                    {prevPost.meta.title}
                  </p>
                </a>
              )}
            </div>

            <div className="sm:text-right">
              {nextPost && (
                <a
                  href={`#/post/${nextPost.meta.slug}`}
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate(`#/post/${nextPost.meta.slug}`);
                  }}
                  className="group block rounded-md border border-transparent p-3 transition-colors hover:border-[#E2DCCF] hover:bg-[#F7F4EE] dark:hover:border-[#2E2A24] dark:hover:bg-[#191714]"
                >
                  <span className="inline-flex items-center gap-1 text-xs text-[#57534E] dark:text-[#A8A29E]">
                    <span>Earlier Paper</span>
                    <ArrowRight className="h-3 w-3" aria-hidden="true" />
                  </span>
                  <p className="font-latex-serif mt-1 text-base font-semibold text-[#1C1917] group-hover:text-[#1E3A8A] dark:text-[#EAE6DF] dark:group-hover:text-[#93C5FD]">
                    {nextPost.meta.title}
                  </p>
                </a>
              )}
            </div>
          </nav>
        </div>

        {/* Desktop Sticky Marginalia & Contents Rail */}
        <aside dir={isRtl ? 'rtl' : 'ltr'} className="no-print hidden lg:block">
          <div className="sticky top-24 space-y-8 border-t border-[#E7E2D8] pt-4 dark:border-[#2C2925]">
            {post.toc.length > 0 && (
              <div>
                <h2 className="text-xs font-semibold uppercase tracking-widest text-[#57534E] dark:text-[#A8A29E]">
                  {isRtl ? 'فهرست مطالب' : 'Contents'}
                </h2>
                <nav aria-label="Section contents" className="mt-3 space-y-2">
                  {post.toc.map((heading) => (
                    <button
                      key={heading.id}
                      type="button"
                      onClick={() => scrollToSection(heading.id)}
                      className={`block w-full ${
                        isRtl ? 'text-right font-persian' : 'text-left font-latex-serif'
                      } text-sm leading-snug text-[#44403C] transition-colors hover:text-[#1E3A8A] dark:text-[#C7C1B6] dark:hover:text-[#93C5FD] ${
                        heading.level === 3 ? (isRtl ? 'pr-3 text-xs' : 'pl-3 text-xs') : ''
                      }`}
                    >
                      <span dangerouslySetInnerHTML={{ __html: heading.html }} />
                    </button>
                  ))}
                </nav>
              </div>
            )}

            {post.meta.keywords.length > 0 && (
              <div className="border-t border-[#E7E2D8] pt-4 dark:border-[#2C2925]">
                <h2 className="text-xs font-semibold uppercase tracking-widest text-[#57534E] dark:text-[#A8A29E]">
                  {isRtl ? 'کلیدواژه‌ها' : 'Subjects'}
                </h2>
                <p
                  className={`${
                    isRtl ? 'font-persian' : 'font-latex-serif'
                  } mt-2 text-sm leading-relaxed text-[#44403C] dark:text-[#C7C1B6]`}
                >
                  {post.meta.keywords.join(' · ')}
                </p>
              </div>
            )}

            <div className="border-t border-[#E7E2D8] pt-4 dark:border-[#2C2925]">
              <h2 className="text-xs font-semibold uppercase tracking-widest text-[#57534E] dark:text-[#A8A29E]">
                Tip
              </h2>
              <p className="mt-2 text-xs leading-relaxed text-[#57534E] dark:text-[#A8A29E]">
                Hover any display equation to copy its raw LaTeX source, or click equation numbers like (1) to jump to definitions.
              </p>
            </div>
          </div>
        </aside>
      </div>
              </div>
            </td>
          </tr>
        </tbody>
      </table>
    </main>
  );
}
