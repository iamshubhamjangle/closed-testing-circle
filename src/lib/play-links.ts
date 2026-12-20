// Client-side helpers for deriving Google Play links from a package name.
// The canonical formats match the checks in lib/validators.ts.

const PACKAGE_NAME = /^[a-zA-Z][a-zA-Z0-9_]*(\.[a-zA-Z][a-zA-Z0-9_]*)+$/;

export function isPackageName(value: string) {
  return PACKAGE_NAME.test(value.trim());
}

/** Closed-testing opt-in page: https://play.google.com/apps/testing/<package> */
export function playTestingUrl(pkg: string) {
  return `https://play.google.com/apps/testing/${pkg.trim()}`;
}

/** Store listing: https://play.google.com/store/apps/details?id=<package> */
export function playStoreUrl(pkg: string) {
  return `https://play.google.com/store/apps/details?id=${pkg.trim()}`;
}

/**
 * Pull a package name out of anything a developer might paste: a store listing URL,
 * an opt-in URL, a market:// link, or the bare package name itself.
 */
export function extractPackageName(input: string): string | null {
  const value = input.trim();
  if (!value) return null;
  if (isPackageName(value)) return value;

  try {
    const url = new URL(value);
    const id = url.searchParams.get("id");
    if (id && isPackageName(id)) return id;
    const testing = url.pathname.match(/\/apps\/testing\/([^/?#]+)/);
    if (testing && isPackageName(testing[1])) return testing[1];
  } catch {
    // Not a URL; fall through.
  }
  return null;
}
