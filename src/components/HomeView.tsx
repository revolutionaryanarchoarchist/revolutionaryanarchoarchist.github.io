import katex from 'katex';
import { ArrowRight, Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import { BlogPostEntry, formatAcademicDate } from '../lib/posts';
import { siteConfig } from '../siteConfig';

interface HomeViewProps {
  posts: BlogPostEntry[];
  topics: string[];
  onOpenPost: (slug: string) => void;
}

function extractFirstEquationHtml(rawSource: string): string | null {
  const eqMatch =
    rawSource.match(/\\begin\{equation\*?\}([\s\S]*?)\\end\{equation\*?\}/) ||
    rawSource.match(/\$\$([\s\S]*?)\$\$/);
  if (!eqMatch) return null;
  const cleanTex = eqMatch[1].replace(/\\label\{[^}]+\}/g, '').trim();
  try {
    return katex.renderToString(cleanTex, {
      displayMode: true,
      throwOnError: false,
      strict: false,
      macros: {
        '\\R': '\\mathbb{R}',
        '\\C': '\\mathbb{C}',
        '\\E': '\\mathbb{E}',
        '\\P': '\\mathbb{P}',
        '\\norm': '\\left\\lVert #1 \\right\\rVert',
        '\\abs': '\\left\\lvert #1 \\right\\rvert',
        '\\inner': '\\left\\langle #1, #2 \\right\\rangle',
        '\\dd': '\\,\\mathrm{d}#1',
      },
    });
  } catch {
    return null;
  }
}

export function HomeView({ posts, topics, onOpenPost }: HomeViewProps) {
  const [selectedTopic, setSelectedTopic] = useState<string>('All');
  const [query, setQuery] = useState<string>('');

  const activeTopic =
    selectedTopic === 'All' || topics.includes(selectedTopic) ? selectedTopic : 'All';

  const filteredPosts = useMemo(() => {
    const q = query.trim().toLowerCase();
    return posts.filter((post) => {
      const matchesTopic = activeTopic === 'All' || post.meta.topic === activeTopic;
      if (!matchesTopic) return false;
      if (!q) return true;
      const hay = `${post.meta.title} ${post.meta.subtitle || ''} ${post.meta.author} ${post.meta.abstract} ${post.meta.topic || ''} ${post.meta.keywords.join(' ')}`.toLowerCase();
      return hay.includes(q);
    });
  }, [posts, activeTopic, query]);

  const showLead = activeTopic === 'All' && query.trim() === '' && filteredPosts.length > 0;
  const leadPost = showLead ? filteredPosts[0] : null;
  const listPosts = showLead ? filteredPosts.slice(1) : filteredPosts;

  const leadEquationHtml = useMemo(
    () => (leadPost ? extractFirstEquationHtml(leadPost.rawSource) : null),
    [leadPost]
  );

  return (
    <main className="mx-auto max-w-5xl px-4 py-10 sm:px-8 sm:py-14">
      {/* Academic Masthead / Journal Front Matter */}
      <section className="border-b border-[#D6CEBE] pb-10 dark:border-[#322E28]">
        <p className="text-xs font-medium tracking-widest uppercase text-[#57534E] dark:text-[#A8A29E]">
          Volume I · {siteConfig.year} · {siteConfig.affiliation}
        </p>

        <h1
          className="font-latex-serif mt-3 text-[clamp(2.25rem,4.5vw,3.5rem)] font-semibold leading-[1.1] tracking-tight text-[#1C1917] dark:text-[#F5F2EB]"
          style={{ textWrap: 'balance' }}
        >
          {siteConfig.subtitle}
        </h1>

        <div className="mt-7 max-w-[68ch] border-y border-[#E7E2D8] py-4 dark:border-[#2C2925]">
          <p className="font-latex-serif text-[1.0625rem] leading-relaxed text-[#292524] dark:text-[#D6D3CD]">
            <span className="font-semibold not-italic tracking-wide text-[#1C1917] dark:text-[#F5F2EB]">
              Abstract.{' '}
            </span>
            {siteConfig.colophonAbstract}
          </p>
        </div>
      </section>

      {/* Topic Filters (only shown once articles define topics) & Search */}
      <section
        aria-label="Filter monographs"
        className={`mt-8 flex flex-col gap-4 sm:flex-row sm:items-center ${
          topics.length > 0 ? 'sm:justify-between' : 'sm:justify-end'
        }`}
      >
        {topics.length > 0 && (
          <div className="flex flex-wrap items-center gap-1 rounded-lg bg-[#F2EDE3] p-1 dark:bg-[#1E1C18]">
            {['All', ...topics].map((topic) => {
              const active = activeTopic === topic;
              return (
                <button
                  key={topic}
                  type="button"
                  onClick={() => setSelectedTopic(topic)}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E3A8A] ${
                    active
                      ? 'bg-[#FBF9F5] text-[#1C1917] shadow-xs dark:bg-[#2C2924] dark:text-[#F5F2EB]'
                      : 'text-[#57534E] hover:text-[#1C1917] dark:text-[#A8A29E] dark:hover:text-[#F5F2EB]'
                  }`}
                >
                  {topic === 'All' ? 'All Papers' : topic}
                </button>
              );
            })}
          </div>
        )}

        <div className="relative w-full sm:w-64">
          <Search
            className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#78716C]"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search titles, authors..."
            aria-label="Search articles"
            className="w-full rounded-md border border-[#D6CEBE] bg-[#FBF9F5] py-2 pr-3 pl-9 text-sm text-[#1C1917] placeholder:text-[#78716C] focus:border-[#1E3A8A] focus:outline-none dark:border-[#36322C] dark:bg-[#1B1916] dark:text-[#EAE6DF] dark:placeholder:text-[#78716C] dark:focus:border-[#93C5FD]"
          />
        </div>
      </section>

      {/* Tier 1: Lead Monograph */}
      {leadPost && (
        <article
          dir={leadPost.meta.dir}
          lang={leadPost.meta.lang}
          className="mt-10 rounded-md border border-[#E2DCCF] bg-[#F7F4EE]/70 p-6 sm:p-9 dark:border-[#2E2A24] dark:bg-[#191714]"
        >
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#57534E] dark:text-[#A8A29E]">
            <span>{leadPost.isLocalDraft ? 'Local Draft' : 'Featured Monograph'}</span>
            {leadPost.meta.topic && (
              <>
                <span aria-hidden="true">·</span>
                <span className={leadPost.meta.dir === 'rtl' ? 'font-persian' : ''}>
                  {leadPost.meta.topic}
                </span>
              </>
            )}
            <span aria-hidden="true">·</span>
            <span className={leadPost.meta.dir === 'rtl' ? 'font-persian' : ''}>
              {leadPost.meta.author}
            </span>
            <span aria-hidden="true">·</span>
            <time className={leadPost.meta.dir === 'rtl' ? 'font-persian' : ''} dateTime={leadPost.meta.date}>
              {formatAcademicDate(leadPost.meta.date, leadPost.meta.lang)}
            </time>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">{leadPost.readingMinutes} min read</span>
          </div>

          <h2
            className={`${
              leadPost.meta.dir === 'rtl' ? 'font-persian' : 'font-latex-serif'
            } mt-3 text-[clamp(1.65rem,3vw,2.35rem)] font-semibold leading-tight text-[#1C1917] dark:text-[#F5F2EB]`}
            style={{ textWrap: 'balance' }}
          >
            <a
              href={`#/post/${leadPost.meta.slug}`}
              onClick={(e) => {
                e.preventDefault();
                onOpenPost(leadPost.meta.slug);
              }}
              className="hover:text-[#1E3A8A] transition-colors dark:hover:text-[#93C5FD]"
            >
              {leadPost.meta.title}
            </a>
          </h2>

          {leadPost.meta.subtitle && (
            <p
              className={`${
                leadPost.meta.dir === 'rtl' ? 'font-persian' : 'font-latex-serif italic'
              } mt-2 text-lg text-[#57534E] dark:text-[#C7C1B6]`}
            >
              {leadPost.meta.subtitle}
            </p>
          )}

          {leadPost.meta.abstract && (
            <p
              className={`${
                leadPost.meta.dir === 'rtl' ? 'font-persian leading-loose' : 'font-latex-serif leading-relaxed'
              } mt-4 max-w-[68ch] text-[1.0625rem] text-[#292524] dark:text-[#D6D3CD]`}
            >
              {leadPost.meta.abstract}
            </p>
          )}

          {leadEquationHtml && (
            <div
              className="mt-6 overflow-x-auto rounded-sm border border-[#E7E2D8] bg-[#FBF9F5] px-4 py-3 text-[#1C1917] dark:border-[#2C2925] dark:bg-[#141311] dark:text-[#EAE6DF]"
              dangerouslySetInnerHTML={{ __html: leadEquationHtml }}
            />
          )}

          <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-[#E7E2D8] pt-4 dark:border-[#2C2925]">
            <span className="text-xs text-[#57534E] tabular-nums dark:text-[#A8A29E]">
              {leadPost.equationCount} display equations · {leadPost.toc.length} sections
            </span>
            <button
              type="button"
              onClick={() => onOpenPost(leadPost.meta.slug)}
              className="inline-flex items-center gap-2 text-sm font-medium text-[#1E3A8A] hover:underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E3A8A] dark:text-[#93C5FD]"
            >
              <span>Read Monograph</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </article>
      )}

      {/* Tier 2/3: Journal Contents Index */}
      <section aria-label="Contents" className="mt-12">
        <div className="flex items-baseline justify-between border-b border-[#1C1917] pb-2.5 dark:border-[#EAE6DF]">
          <h2 className="font-latex-serif text-xl font-semibold text-[#1C1917] dark:text-[#F5F2EB]">
            {showLead ? 'Recent Notes & Papers' : 'Matching Papers'}
          </h2>
          <span className="text-xs text-[#57534E] tabular-nums dark:text-[#A8A29E]">
            {filteredPosts.length} {filteredPosts.length === 1 ? 'entry' : 'entries'}
          </span>
        </div>

        {posts.length === 0 ? (
          <div className="py-12 text-center">
            <p className="font-latex-serif text-lg text-[#57534E] dark:text-[#A8A29E]">
              No monographs have been published yet.
            </p>
            <a
              href="#/compose"
              className="mt-3 inline-block text-sm font-medium text-[#1E3A8A] hover:underline dark:text-[#93C5FD]"
            >
              Compose the first paper →
            </a>
          </div>
        ) : filteredPosts.length === 0 ? (
          <div className="py-12 text-center">
            <p className="font-latex-serif text-lg text-[#57534E] dark:text-[#A8A29E]">
              No monographs matched your filter criteria.
            </p>
            <button
              type="button"
              onClick={() => {
                setSelectedTopic('All');
                setQuery('');
              }}
              className="mt-3 text-sm font-medium text-[#1E3A8A] hover:underline dark:text-[#93C5FD]"
            >
              Reset filters
            </button>
          </div>
        ) : (
          <ul className="divide-y divide-[#E7E2D8] dark:divide-[#2C2925]">
            {listPosts.map((post, idx) => {
              const displayIndex = String(showLead ? idx + 2 : idx + 1).padStart(2, '0');
              return (
                <li key={post.meta.slug} className="py-7">
                  <article className="grid grid-cols-1 gap-3 sm:grid-cols-[44px_1fr]">
                    <span className="font-latex-mono text-xs text-[#78716C] tabular-nums sm:pt-1.5 dark:text-[#8C857B]">
                      {displayIndex}.
                    </span>

                    <div dir={post.meta.dir} lang={post.meta.lang}>
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#57534E] dark:text-[#A8A29E]">
                        {post.isLocalDraft && (
                          <>
                            <span className="font-medium text-[#1E3A8A] dark:text-[#93C5FD]">
                              Local Draft
                            </span>
                            <span aria-hidden="true">·</span>
                          </>
                        )}
                        {post.meta.topic && (
                          <>
                            <span className={post.meta.dir === 'rtl' ? 'font-persian' : ''}>
                              {post.meta.topic}
                            </span>
                            <span aria-hidden="true">·</span>
                          </>
                        )}
                        <span className={post.meta.dir === 'rtl' ? 'font-persian' : ''}>
                          {post.meta.author}
                        </span>
                        <span aria-hidden="true">·</span>
                        <time className={post.meta.dir === 'rtl' ? 'font-persian' : ''} dateTime={post.meta.date}>
                          {formatAcademicDate(post.meta.date, post.meta.lang)}
                        </time>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">{post.readingMinutes} min read</span>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">{post.equationCount} equations</span>
                      </div>

                      <h3
                        className={`${
                          post.meta.dir === 'rtl' ? 'font-persian' : 'font-latex-serif'
                        } mt-1.5 text-2xl font-semibold leading-snug text-[#1C1917] dark:text-[#F5F2EB]`}
                      >
                        <a
                          href={`#/post/${post.meta.slug}`}
                          onClick={(e) => {
                            e.preventDefault();
                            onOpenPost(post.meta.slug);
                          }}
                          className="transition-colors hover:text-[#1E3A8A] dark:hover:text-[#93C5FD]"
                        >
                          {post.meta.title}
                        </a>
                      </h3>

                      {post.meta.subtitle && (
                        <p
                          className={`${
                            post.meta.dir === 'rtl' ? 'font-persian' : 'font-latex-serif italic'
                          } mt-1 text-base text-[#57534E] dark:text-[#C7C1B6]`}
                        >
                          {post.meta.subtitle}
                        </p>
                      )}

                      {post.meta.abstract && (
                        <p
                          className={`${
                            post.meta.dir === 'rtl' ? 'font-persian leading-loose' : 'font-latex-serif leading-relaxed'
                          } mt-2.5 max-w-[68ch] text-base text-[#44403C] dark:text-[#C7C1B6]`}
                        >
                          {post.meta.abstract}
                        </p>
                      )}

                      <div className="mt-3">
                        <a
                          href={`#/post/${post.meta.slug}`}
                          onClick={(e) => {
                            e.preventDefault();
                            onOpenPost(post.meta.slug);
                          }}
                          className="inline-flex items-center gap-1.5 text-xs font-medium text-[#1E3A8A] hover:underline underline-offset-4 dark:text-[#93C5FD]"
                        >
                          <span>Read paper</span>
                          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                        </a>
                      </div>
                    </div>
                  </article>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </main>
  );
}
