/** The hosts of Expo's QR codes, which the router opens at the start whatever their path. */
const EXPO_HOSTS = new Set(["exp.host", "u.expo.dev"]);

function parseUrl(url: string, base?: string): URL | undefined {
  try {
    return new URL(url, base);
  } catch {
    return undefined;
  }
}

/** The address a development launch link carries, which the router opens in its place, in every build. */
function launchTarget(link: string): string {
  const url = parseUrl(link);
  if (url === undefined) {
    return link;
  }
  const isLauncher = url.hostname === "expo-development-client";
  const target =
    url.searchParams.get("__expo_url") ?? (isLauncher ? url.searchParams.get("url") : null);
  return target ?? (isLauncher ? "" : link);
}

/** The path the router takes out of `address`, less the query of a deep link; none where it throws. */
function routedPath(address: string): string | undefined {
  const url = parseUrl(address);
  if (/^https?:\/\//.test(address)) {
    if (url === undefined) {
      return undefined;
    }
    return EXPO_HOSTS.has(url.hostname) ? "" : url.href.replace(url.origin, "");
  }
  if (url !== undefined) {
    return url.host + url.pathname;
  }
  return address.startsWith("/") ? address : address.replace(/^[^:]+:\/\//, "");
}

/**
 * Whether expo-router can open a link from outside the app, as it launches it (`initial`) or while
 * it is open. It follows `unwrapDevLaunchURL`, `extractExpoPathFromURL` and `parseQueryParams` of
 * Expo SDK 58, which throw on an invalid address; a throw at launch ends a Release app.
 */
export function isReadableLink({
  path: link,
  initial,
}: {
  path: string;
  initial: boolean;
}): boolean {
  const path = routedPath(launchTarget(link))?.replace(/^\//, "");
  if (path === undefined) {
    return false;
  }
  // The router parses the path once more, for its query: `//[` and, in the open app, `http://[` fail.
  const parsed = initial && !path.startsWith("/") ? `/${path}` : path;
  return parseUrl(parsed, "file:") !== undefined;
}
