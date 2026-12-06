import { useEffect, useMemo, useState } from 'react';
import { AboutView } from './components/AboutView';
import { ArchiveView } from './components/ArchiveView';
import { ArticleView } from './components/ArticleView';
import { ComposerView } from './components/ComposerView';
import { Footer } from './components/Footer';
import { Header, RouteView } from './components/Header';
import { HomeView } from './components/HomeView';
import { WorkspaceView } from './components/WorkspaceView';
import { isDesktopTauri } from './lib/desktopFs';
import { deleteLocalPost, getAllPosts, getAllTopics, saveLocalPost } from './lib/posts';
import { siteConfig } from './siteConfig';

interface ParsedRoute {
  view: RouteView;
  slug?: string;
}

function parseHashRoute(hash: string): ParsedRoute {
  const clean = hash.replace(/^#/, '');
  if (!clean || clean === '/') {
    return { view: isDesktopTauri() ? 'workspace' : 'home' };
  }
  if (clean === '/workspace') {
    return { view: 'workspace' };
  }
  if (clean === '/articles') {
    return { view: 'home' };
  }
  if (clean.startsWith('/post/')) {
    const slug = decodeURIComponent(clean.slice('/post/'.length).replace(/\/+$/, ''));
    return { view: 'post', slug };
  }
  if (clean.startsWith('/edit/')) {
    const slug = decodeURIComponent(clean.slice('/edit/'.length).replace(/\/+$/, ''));
    return { view: 'edit', slug };
  }
  if (clean === '/archive') {
    return { view: 'archive' };
  }
  if (clean === '/compose') {
    return { view: 'compose' };
  }
  if (clean === '/about') {
    return { view: 'about' };
  }
  return { view: isDesktopTauri() ? 'workspace' : 'home' };
}

export default function App() {
  const [postsVersion, setPostsVersion] = useState(0);
  const [unlockedPasswords, setUnlockedPasswords] = useState<Record<string, string>>({});
  const posts = useMemo(() => getAllPosts(), [postsVersion]);
  const topics = useMemo(() => getAllTopics(posts), [posts]);

  const [route, setRoute] = useState<ParsedRoute>(() =>
    parseHashRoute(typeof window !== 'undefined' ? window.location.hash : '#/')
  );

  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    if (typeof window === 'undefined') return 'light';
    const stored = window.localStorage.getItem('principia-theme');
    if (stored === 'dark' || stored === 'light') return stored;
    return 'light';
  });

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('dark', theme === 'dark');
    window.localStorage.setItem('principia-theme', theme);
  }, [theme]);

  useEffect(() => {
    const onHashChange = () => {
      setRoute(parseHashRoute(window.location.hash));
      window.scrollTo({ top: 0, behavior: 'auto' });
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const navigate = (hash: string) => {
    const targetHash = hash.startsWith('#') ? hash : `#${hash}`;
    if (window.location.hash !== targetHash) {
      window.location.hash = targetHash;
    } else {
      setRoute(parseHashRoute(targetHash));
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handlePublishLocal = (slug: string, rawSource: string) => {
    const savedSlug = saveLocalPost(slug, rawSource);
    setPostsVersion((v) => v + 1);
    navigate(`#/post/${savedSlug}`);
  };

  const handleDeleteLocalPost = (slug: string) => {
    deleteLocalPost(slug);
    setPostsVersion((v) => v + 1);
    navigate('#/');
  };

  const activePost =
    (route.view === 'post' || route.view === 'edit') && route.slug
      ? posts.find((p) => p.meta.slug === route.slug)
      : undefined;
  const activePostIndex = activePost
    ? posts.findIndex((p) => p.meta.slug === activePost.meta.slug)
    : -1;

  useEffect(() => {
    if (route.view === 'workspace') {
      document.title = `Workspace — ${siteConfig.title}`;
    } else if (route.view === 'post' && activePost) {
      document.title = `${activePost.meta.title} — ${siteConfig.title}`;
    } else if (route.view === 'edit' && activePost) {
      document.title = `Edit: ${activePost.meta.title} — ${siteConfig.title}`;
    } else if (route.view === 'archive') {
      document.title = `Archive — ${siteConfig.title}`;
    } else if (route.view === 'compose') {
      document.title = `Compose — ${siteConfig.title}`;
    } else if (route.view === 'about') {
      document.title = `About — ${siteConfig.title}`;
    } else {
      document.title = `${siteConfig.title} — ${siteConfig.subtitle}`;
    }
  }, [route.view, activePost]);

  return (
    <div className="flex min-h-screen flex-col bg-[#FBF9F5] text-[#1C1917] transition-colors duration-150 dark:bg-[#141311] dark:text-[#EAE6DF] print:block print:min-h-0 print:bg-white print:text-black">
      <Header currentView={route.view} onNavigate={navigate} />

      <div className="flex-1">
        {route.view === 'post' && activePost ? (
          <ArticleView
            post={activePost}
            prevPost={activePostIndex > 0 ? posts[activePostIndex - 1] : undefined}
            nextPost={
              activePostIndex >= 0 && activePostIndex < posts.length - 1
                ? posts[activePostIndex + 1]
                : undefined
            }
            onNavigate={navigate}
            onEditPost={(slug) => navigate(`#/edit/${slug}`)}
            onDeleteLocalPost={handleDeleteLocalPost}
          />
        ) : route.view === 'edit' && activePost ? (
          <ComposerView
            existingTopics={topics}
            onPublishLocal={handlePublishLocal}
            editingPost={activePost}
            editPassword={
              activePost.isLocalDraft ? '__local__' : unlockedPasswords[activePost.meta.slug] || null
            }
            onUnlockEdit={(pw) =>
              setUnlockedPasswords((prev) => ({ ...prev, [activePost.meta.slug]: pw }))
            }
            onLockEdit={() =>
              setUnlockedPasswords((prev) => {
                const next = { ...prev };
                delete next[activePost.meta.slug];
                return next;
              })
            }
            onCancelEdit={() => navigate(`#/post/${activePost.meta.slug}`)}
          />
        ) : (route.view === 'post' || route.view === 'edit') && !activePost ? (
          <main className="mx-auto max-w-2xl px-4 py-20 text-center">
            <h1 className="font-latex-serif text-3xl font-semibold">Monograph Not Found</h1>
            <p className="font-latex-serif mt-3 text-base text-[#57534E] dark:text-[#A8A29E]">
              The requested article does not exist in this volume.
            </p>
            <button
              type="button"
              onClick={() => navigate('#/')}
              className="mt-6 rounded-md bg-[#1C1917] px-4 py-2 text-xs font-medium text-[#FBF9F5] dark:bg-[#EAE6DF] dark:text-[#141311]"
            >
              Return to Contents
            </button>
          </main>
        ) : route.view === 'workspace' ? (
          <WorkspaceView bundledPosts={posts} />
        ) : route.view === 'archive' ? (
          <ArchiveView
            posts={posts}
            topics={topics}
            onOpenPost={(slug) => navigate(`#/post/${slug}`)}
          />
        ) : route.view === 'compose' ? (
          <ComposerView existingTopics={topics} onPublishLocal={handlePublishLocal} />
        ) : route.view === 'about' ? (
          <AboutView />
        ) : (
          <HomeView
            posts={posts}
            topics={topics}
            onOpenPost={(slug) => navigate(`#/post/${slug}`)}
          />
        )}
      </div>

      <Footer
        theme={theme}
        onToggleTheme={() => setTheme((t) => (t === 'light' ? 'dark' : 'light'))}
        onNavigate={navigate}
      />
    </div>
  );
}
