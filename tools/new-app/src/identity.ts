import { basename } from "node:path";

/** What an app is called: the Starter's placeholder stands for each of the three. */
export type Identity = {
  /** The folder's name: the package, the Expo slug, the scheme and the keys on the device. */
  slug: string;
  /** The name under the icon. */
  name: string;
  bundleId: string;
};

const slugPattern = /^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/;

/** The App Store's limit on a name is 30 characters. A quote or a backslash would end the string. */
const namePattern = /^(?=.{1,30}$)[\p{L}\p{N}](?:[\p{L}\p{N} .&'-]*[\p{L}\p{N}.])?$/u;

const bundleIdPattern = /^[A-Za-z][A-Za-z0-9-]*(?:\.[A-Za-z0-9-]+)+$/;

/**
 * The Starter's own bundle id, name and slug, after what only looks like one of them: an address,
 * "the Starter" and the `starter/` folder, which name Foundation's.
 */
const placeholder =
  /(?<kept>https?:\/\/[^\s"'<>)\]]+|\b[Tt]he Starter\b|(?<![@\w.-])starter\/)|com\.byarcadia\.starter|\bStarter\b|\bstarter\b/g;

function titleCase(slug: string): string {
  return slug
    .split("-")
    .map((word) => `${word.charAt(0).toUpperCase()}${word.slice(1)}`)
    .join(" ");
}

/** The identity of the app at `path`, or an error that names what is refused. */
export function identityOf(
  path: string,
  given: { name?: string | undefined; bundleId?: string | undefined },
): Identity {
  const slug = basename(path);
  if (!slugPattern.test(slug)) {
    throw new Error(
      `${JSON.stringify(slug)} is no app name: the folder's name is lowercase words of letters and digits, joined by single hyphens, the first opening with a letter`,
    );
  }
  const name = given.name ?? titleCase(slug);
  if (!namePattern.test(name)) {
    throw new Error(
      `${JSON.stringify(name)} is no display name: at most 30 letters, digits, spaces, \`.\`, \`&\`, \`'\` and \`-\`, with no space at an end; give one with --name`,
    );
  }
  const bundleId = given.bundleId ?? `com.byarcadia.${slug.replaceAll("-", "")}`;
  if (!bundleIdPattern.test(bundleId) || bundleId === "com.byarcadia.starter") {
    throw new Error(
      `${JSON.stringify(bundleId)} is no bundle id of an app: words of letters, digits and hyphens joined by dots, and not the Starter's own`,
    );
  }
  return { slug, name, bundleId };
}

/** `text` with the app's bundle id, name and slug in place of the Starter's. */
export function rename(text: string, { slug, name, bundleId }: Identity): string {
  return text.replace(placeholder, (found, kept: string | undefined) => {
    if (kept !== undefined) {
      return kept;
    }
    if (found === "starter") {
      return slug;
    }
    return found === "Starter" ? name : bundleId;
  });
}
