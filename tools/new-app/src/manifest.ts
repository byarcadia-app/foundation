import type { Catalogs, Manifest, Unit } from "./sources.ts";

/** The `skills` CLI that `bascripts skills sync` runs, at the version `agent-skills` syncs with. */
export const skillsCli = "1.10.0";

/** The Package whose `skills` field names the vendor skills of an app. */
export const agentSkills = "@byarcadia-app/agent-skills";

const file = "starter/package.json";

export type Published = {
  units: Map<string, Unit>;
  catalogs: Catalogs;
  packageManager: string;
};

/** The version the registry holds `name` at, which the release published. */
function versionOf(name: string, units: Map<string, Unit>): string {
  const manifest = units.get(name)?.manifest;
  if (manifest?.version === undefined || manifest.private === true) {
    throw new Error(`${file}: no release publishes ${name}`);
  }
  return manifest.version;
}

function resolve(name: string, specifier: string, { units, catalogs }: Published): string {
  if (specifier.startsWith("workspace:")) {
    return versionOf(name, units);
  }
  if (!specifier.startsWith("catalog:")) {
    return specifier;
  }
  const catalog = specifier.slice("catalog:".length) || "default";
  const version = catalogs[catalog]?.[name];
  if (version === undefined) {
    throw new Error(`${file}: the catalog "${catalog}" holds no ${name}`);
  }
  return version;
}

function sorted(versions: Record<string, string>): Record<string, string> {
  return Object.fromEntries(
    Object.entries(versions).toSorted(([left], [right]) => (left < right ? -1 : 1)),
  );
}

/**
 * The app's `package.json`: the Starter's, with each version published, and with what the skills
 * sync needs.
 */
export function appManifest(starter: Manifest, slug: string, published: Published): Manifest {
  const resolved = (versions: Record<string, string> = {}): Record<string, string> =>
    Object.fromEntries(
      Object.entries(versions).map(([name, specifier]) => [
        name,
        resolve(name, specifier, published),
      ]),
    );
  const devDependencies = resolved(starter.devDependencies);
  devDependencies[agentSkills] ??= versionOf(agentSkills, published.units);
  devDependencies.skills ??= skillsCli;
  return {
    ...starter,
    name: slug,
    packageManager: published.packageManager,
    dependencies: resolved(starter.dependencies),
    devDependencies: sorted(devDependencies),
  };
}
