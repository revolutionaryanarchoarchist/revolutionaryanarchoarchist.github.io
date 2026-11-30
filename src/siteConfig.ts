export interface SiteConfig {
  title: string;
  subtitle: string;
  affiliation: string;
  year: string;
  colophonAbstract: string;
  publishWorkerUrl: string;
}

export const siteConfig: SiteConfig = {
  title: 'Principia Notes',
  subtitle: 'Open Mathematical Essays & Technical Monographs',
  affiliation: 'Open Publishing Platform',
  year: '2026',
  colophonAbstract:
    'An open publishing platform for mathematical notes, proofs, and technical exposition typeset with KaTeX. Anyone can compose articles in plain Markdown with full LaTeX equations and deploy them as a static site on GitHub Pages.',
  publishWorkerUrl: (import.meta.env.VITE_PUBLISH_WORKER_URL || '').replace(/\/+$/, ''),
};
