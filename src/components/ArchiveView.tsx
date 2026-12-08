import { useMemo, useState } from 'react';
import { BlogPostEntry } from '../lib/posts';

interface ArchiveViewProps {
  posts: BlogPostEntry[];
  topics: string[];
  onOpenPost: (slug: string) => void;
}

export function ArchiveView({ posts, topics, onOpenPost }: ArchiveViewProps) {
  const [topicFilter, setTopicFilter] = useState<string>('All');

  const activeTopic =
    topicFilter === 'All' || topics.includes(topicFilter) ? topicFilter : 'All';

  const groupedByYear = useMemo(() => {
    const filtered =
      activeTopic === 'All' ? posts : posts.filter((p) => p.meta.topic === activeTopic);

    const groups = new Map<string, BlogPostEntry[]>();
    for (const post of filtered) {
      const year = post.meta.date.slice(0, 4) || 'Undated';
      const arr = groups.get(year) || [];
      arr.push(post);
      groups.set(year, arr);
    }
    return Array.from(groups.entries()).sort((a, b) => b[0].localeCompare(a[0]));
  }, [posts, activeTopic]);

  return (
    <main className="mx-auto max-w-4xl px-4 py-10 sm:px-8 sm:py-14">
      <header className="border-b border-[#D6CEBE] pb-6 dark:border-[#322E28]">
        <p className="text-xs font-medium uppercase tracking-widest text-[#57534E] dark:text-[#A8A29E]">
          Chronological Bibliography
        </p>
        <h1 className="font-latex-serif mt-2 text-4xl font-semibold text-[#1C1917] dark:text-[#F5F2EB]">
          Archive
        </h1>
        <p className="font-latex-serif mt-2 text-base text-[#57534E] dark:text-[#C7C1B6]">
          Complete index of published notes, proofs, and expository monographs ordered by date.
        </p>

        {topics.length > 0 && (
          <div className="mt-6 flex flex-wrap items-center gap-1 rounded-lg bg-[#F2EDE3] p-1 w-fit dark:bg-[#1E1C18]">
            {['All', ...topics].map((topic) => {
              const active = activeTopic === topic;
              return (
                <button
                  key={topic}
                  type="button"
                  onClick={() => setTopicFilter(topic)}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                    active
                      ? 'bg-[#FBF9F5] text-[#1C1917] shadow-xs dark:bg-[#2C2924] dark:text-[#F5F2EB]'
                      : 'text-[#57534E] hover:text-[#1C1917] dark:text-[#A8A29E] dark:hover:text-[#F5F2EB]'
                  }`}
                >
                  {topic}
                </button>
              );
            })}
          </div>
        )}
      </header>

      <div className="mt-10 space-y-12">
        {groupedByYear.length === 0 ? (
          <div className="py-12 text-center">
            <p className="font-latex-serif text-lg text-[#57534E] dark:text-[#A8A29E]">
              The archive is currently empty.
            </p>
            <a
              href="#/compose"
              className="mt-3 inline-block text-sm font-medium text-[#1E3A8A] hover:underline dark:text-[#93C5FD]"
            >
              Compose a paper →
            </a>
          </div>
        ) : (
          groupedByYear.map(([year, yearPosts]) => (
            <section key={year} aria-labelledby={`year-${year}`}>
              <div className="flex items-baseline justify-between border-b border-[#1C1917] pb-2 dark:border-[#EAE6DF]">
                <h2
                  id={`year-${year}`}
                  className="font-latex-serif text-2xl font-semibold tabular-nums text-[#1C1917] dark:text-[#F5F2EB]"
                >
                  {year}
                </h2>
                <span className="text-xs text-[#57534E] tabular-nums dark:text-[#A8A29E]">
                  {yearPosts.length} {yearPosts.length === 1 ? 'paper' : 'papers'}
                </span>
              </div>

              <ul className="divide-y divide-[#E7E2D8] dark:divide-[#2C2925]">
                {yearPosts.map((post) => (
                  <li key={post.meta.slug} className="py-4">
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-[110px_1fr_auto] sm:items-baseline sm:gap-6">
                      <time
                        dateTime={post.meta.date}
                        className="font-latex-mono text-xs tabular-nums text-[#57534E] dark:text-[#A8A29E]"
                      >
                        {post.meta.date}
                      </time>

                      <div dir={post.meta.dir} lang={post.meta.lang}>
                        <a
                          href={`#/post/${post.meta.slug}`}
                          onClick={(e) => {
                            e.preventDefault();
                            onOpenPost(post.meta.slug);
                          }}
                          className={`${
                            post.meta.dir === 'rtl' ? 'font-persian' : 'font-latex-serif'
                          } text-lg font-semibold text-[#1C1917] transition-colors hover:text-[#1E3A8A] dark:text-[#EAE6DF] dark:hover:text-[#93C5FD]`}
                        >
                          {post.meta.title}
                        </a>
                        {post.meta.subtitle && (
                          <p
                            className={`${
                              post.meta.dir === 'rtl' ? 'font-persian' : 'font-latex-serif italic'
                            } text-sm text-[#57534E] dark:text-[#A8A29E]`}
                          >
                            {post.meta.subtitle}
                          </p>
                        )}
                      </div>

                      <div className="text-xs text-[#57534E] tabular-nums whitespace-nowrap dark:text-[#A8A29E]">
                        {post.meta.topic && (
                          <>
                            <span>{post.meta.topic}</span>
                            <span aria-hidden="true"> · </span>
                          </>
                        )}
                        <span>{post.equationCount} eq.</span>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          ))
        )}
      </div>
    </main>
  );
}
