import { Menu, X } from 'lucide-react';
import { useState } from 'react';
import { isDesktopTauri } from '../lib/desktopFs';
import { siteConfig } from '../siteConfig';

export type RouteView = 'workspace' | 'home' | 'post' | 'archive' | 'compose' | 'edit' | 'about';

interface HeaderProps {
  currentView: RouteView;
  onNavigate: (hash: string) => void;
}

export function Header({ currentView, onNavigate }: HeaderProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const isTauri = isDesktopTauri();

  const navItems: { label: string; hash: string; view: RouteView }[] = isTauri
    ? [
        { label: 'Files', hash: '#/workspace', view: 'workspace' },
        { label: 'Articles', hash: '#/articles', view: 'home' },
        { label: 'Archive', hash: '#/archive', view: 'archive' },
        { label: 'About', hash: '#/about', view: 'about' },
      ]
    : [
        { label: 'Articles', hash: '#/', view: 'home' },
        { label: 'Files', hash: '#/workspace', view: 'workspace' },
        { label: 'Archive', hash: '#/archive', view: 'archive' },
        { label: 'Compose', hash: '#/compose', view: 'compose' },
        { label: 'About', hash: '#/about', view: 'about' },
      ];

  const handleLink = (hash: string) => {
    setMobileOpen(false);
    onNavigate(hash);
  };

  return (
    <header className="no-print sticky top-0 z-30 border-b border-[#E7E2D8] bg-[#FBF9F5]/95 backdrop-blur-sm dark:border-[#2C2925] dark:bg-[#141311]/95">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-8 px-4 py-3.5 sm:px-8">
        {/* Zone 1: Single-line Wordmark */}
        <a
          href="#/"
          onClick={(e) => {
            e.preventDefault();
            handleLink('#/');
          }}
          className="font-latex-serif text-xl font-semibold tracking-tight text-[#1C1917] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1E3A8A] dark:text-[#F5F2EB]"
        >
          {siteConfig.title}
        </a>

        {/* Zone 2: Single-line navigation links */}
        <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-7">
          {navItems.map((item) => {
            const isActive =
              currentView === item.view ||
              ((currentView === 'post' || currentView === 'edit') && item.view === 'home');
            return (
              <a
                key={item.hash}
                href={item.hash}
                onClick={(e) => {
                  e.preventDefault();
                  handleLink(item.hash);
                }}
                className={`text-sm font-medium whitespace-nowrap shrink-0 transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1E3A8A] ${
                  isActive
                    ? 'text-[#1E3A8A] underline decoration-1 underline-offset-8 dark:text-[#93C5FD]'
                    : 'text-[#57534E] hover:text-[#1C1917] hover:underline hover:decoration-1 hover:underline-offset-8 dark:text-[#A8A29E] dark:hover:text-[#F5F2EB]'
                }`}
              >
                {item.label}
              </a>
            );
          })}
        </nav>

        {/* Zone 3: 1 primary action + mobile menu button */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => handleLink(isTauri ? '#/workspace' : '#/compose')}
            className="hidden sm:inline-flex items-center justify-center rounded-md bg-[#1C1917] px-4 py-2 text-xs font-medium text-[#FBF9F5] whitespace-nowrap shrink-0 transition-colors duration-150 hover:bg-[#292524] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E3A8A] dark:bg-[#EAE6DF] dark:text-[#141311] dark:hover:bg-[#F5F2EB]"
          >
            {isTauri ? 'File Workspace' : 'New Draft'}
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-expanded={mobileOpen}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="inline-flex h-11 w-11 items-center justify-center rounded-md text-[#1C1917] transition-colors hover:bg-[#F2EDE3] md:hidden dark:text-[#EAE6DF] dark:hover:bg-[#24211D]"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="border-t border-[#E7E2D8] bg-[#FBF9F5] px-4 py-3 md:hidden dark:border-[#2C2925] dark:bg-[#141311]">
          <nav aria-label="Mobile navigation" className="flex flex-col gap-1">
            {navItems.map((item) => {
              const isActive =
                currentView === item.view ||
                ((currentView === 'post' || currentView === 'edit') && item.view === 'home');
              return (
                <a
                  key={item.hash}
                  href={item.hash}
                  onClick={(e) => {
                    e.preventDefault();
                    handleLink(item.hash);
                  }}
                  className={`flex min-h-[44px] items-center rounded-md px-3 text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-[#F2EDE3] text-[#1E3A8A] dark:bg-[#24211D] dark:text-[#93C5FD]'
                      : 'text-[#44403C] hover:bg-[#F2EDE3]/60 dark:text-[#D6D3CD] dark:hover:bg-[#24211D]/60'
                  }`}
                >
                  {item.label}
                </a>
              );
            })}
          </nav>
        </div>
      )}
    </header>
  );
}
