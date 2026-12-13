---
status: accepted
---

# Dependencies wait seven days and are pinned exactly

A dependency resolves only after it has been public for seven days (`minimumReleaseAge` with `minimumReleaseAgeStrict`), and every one is pinned to an exact version. The week gives a compromised release time to be found and pulled before it reaches the lockfile of a repository that publishes to npm. The policy adds `trustPolicy: no-downgrade`, `blockExoticSubdeps` and `strictDepBuilds`, which `pnpm-workspace.yaml` sets, and a weekly audit at level high.

## Consequences

- Every update, a security fix included, arrives at least seven days after it ships, and `pnpm add` of a fresh version fails until then.
- Lowering the gate, excluding a package from it or bypassing it once needs the owner's yes. A granted exception, and every `overrides` or `trustPolicyExclude` entry, carries a comment naming its reason and when it goes.
- A Consumer App holds the same policy, and ADR 0015 names the packages it excludes.
