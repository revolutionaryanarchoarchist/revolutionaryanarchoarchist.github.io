import { Moon, Sun } from 'lucide-react';
import { siteConfig } from '../siteConfig';

interface FooterProps {
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  onNavigate: (hash: string) => void;
}

export function Footer({ theme, onToggleTheme, onNavigate }: FooterProps) {
  return (
    <footer className="no-print mt-20 border-t border-[#E7E2D8] bg-[#F7F4EE] dark:border-[#2C2925] dark:bg-[#11100E]">
      <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-10 sm:flex-row sm:items-center sm:justify-between sm:px-8">
        <div className="space-y-1">
          <p className="font-latex-serif text-base font-semibold text-[#1C1917] dark:text-[#F5F2EB]">
            {siteConfig.title}
          </p>
          <p className="text-xs text-[#57534E] dark:text-[#A8A29E]">
            {siteConfig.affiliation} · Typeset with KaTeX · Built for GitHub Pages
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-6">
          <a
            href="#/archive"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('#/archive');
            }}
            className="text-xs font-medium text-[#57534E] transition-colors hover:text-[#1C1917] dark:text-[#A8A29E] dark:hover:text-[#F5F2EB]"
          >
            Archive
          </a>
          <a
            href="#/compose"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('#/compose');
            }}
            className="text-xs font-medium text-[#57534E] transition-colors hover:text-[#1C1917] dark:text-[#A8A29E] dark:hover:text-[#F5F2EB]"
          >
            Compose Article
          </a>
          <a
            href="#/about"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('#/about');
            }}
            className="text-xs font-medium text-[#57534E] transition-colors hover:text-[#1C1917] dark:text-[#A8A29E] dark:hover:text-[#F5F2EB]"
          >
            GitHub Pages Guide
          </a>

          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={theme === 'light' ? 'Switch to dark night paper theme' : 'Switch to light paper theme'}
            className="inline-flex min-h-[36px] items-center gap-2 rounded-md border border-[#D6CEBE] bg-[#FBF9F5] px-3 py-1.5 text-xs font-medium text-[#1C1917] transition-colors hover:bg-[#EFEAE0] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E3A8A] dark:border-[#36322C] dark:bg-[#1C1A17] dark:text-[#EAE6DF] dark:hover:bg-[#26231F]"
          >
            {theme === 'light' ? (
              <>
                <Moon className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Night Mode</span>
              </>
            ) : (
              <>
                <Sun className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Paper Mode</span>
              </>
            )}
          </button>
        </div>
      </div>
    </footer>
  );
}
