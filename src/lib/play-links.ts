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

const GROUP_NAME = "[a-z0-9][a-z0-9._+-]*";
const GROUP_PATH = new RegExp(`^(?:/u/\\d+)?(?:/a/([a-z0-9-]+(?:\\.[a-z0-9-]+)+))?/g/(${GROUP_NAME})(?:/.*)?$`, "i");
const GROUP_EMAIL = new RegExp(`^(${GROUP_NAME})@googlegroups\\.com$`, "i");

/**
 * Read a Google Group from its link or its @googlegroups.com address. Returns the link testers use
 * to join and the address Play Console asks for, or null if the text isn't a group.
 */
export function parseGoogleGroup(input: string): { url: string; email: string } | null {
  const value = input.trim();
  const address = value.match(GROUP_EMAIL);
  if (address) return { url: `https://groups.google.com/g/${address[1]}`, email: `${address[1]}@googlegroups.com` };

  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return null;
  }
  if (url.protocol !== "https:" || url.hostname !== "groups.google.com") return null;
  const path = url.pathname.match(GROUP_PATH);
  if (!path) return null;
  const [, domain, name] = path;
  return domain
    ? { url: `https://groups.google.com/a/${domain}/g/${name}`, email: `${name}@${domain}` }
    : { url: `https://groups.google.com/g/${name}`, email: `${name}@googlegroups.com` };
}
