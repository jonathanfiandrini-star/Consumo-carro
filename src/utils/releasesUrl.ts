const DEFAULT_RELEASES_URL =
  'https://github.com/jonathanfiandrini-star/Consumo-carro/releases/latest';

export function getGitHubReleasesUrl(): string {
  const configured = import.meta.env.VITE_GITHUB_RELEASES_URL;
  if (configured && configured.trim().length > 0) {
    return configured.trim();
  }

  if (typeof window !== 'undefined') {
    const { hostname, pathname } = window.location;
    if (hostname.endsWith('.github.io')) {
      const owner = hostname.replace(/\.github\.io$/, '');
      const segments = pathname.split('/').filter(Boolean);
      const repo = segments[0] || `${owner}.github.io`;
      return `https://github.com/${owner}/${repo}/releases/latest`;
    }
  }

  return DEFAULT_RELEASES_URL;
}
