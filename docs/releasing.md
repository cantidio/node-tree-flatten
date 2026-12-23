# Maintainer release checklist

CI only validates the package. Publishing, tags and GitHub releases are manual
maintainer decisions.

1. Review the changes against [Semantic Versioning](https://semver.org/). The
   proposed next release is **1.1.0** because the declarations add a new
   TypeScript interface to the existing JavaScript API.
2. Once the version is approved, update the package and lockfile together
   without creating a tag, then date the changelog. Review the diff and wait
   for the Node LTS matrix to pass on `master`.
3. In a clean checkout run the development checks in the README. Inspect
   `npm pack --dry-run` and the actual tarball from `npm pack`. Expect only
   the license, README, package metadata, two CommonJS files and two declarations.
   Run `publint --strict` and `attw` on that tarball using current stable tools.
4. Check the npm package's maintainers, two-factor authentication and old
   Travis credentials. Revoke any obsolete deployment token that is still
   active. Removing the Travis file leaves its encrypted value in Git history.
5. Only after approval, publish the reviewed tarball through the maintainer's
   chosen process. Verify its version and integrity in npm before announcing
   the release. Use the changelog for release notes.

## Optional future trusted publishing

[The npm trusted publishing guide](https://docs.npmjs.com/trusted-publishers/)
describes how to exchange GitHub Actions OIDC identity for short-lived access.
This repository has no publishing workflow.

- After separate approval, prepare a manually dispatched release workflow on
  a GitHub-hosted runner, for example `release.yml`. Restrict it to reviewed
  default-branch commits and protect the release environment with a reviewer.
- In npm's settings for `tree-flatten`, add a GitHub Actions trusted publisher
  for owner `cantidio`, repository `node-tree-flatten` and the exact workflow
  filename. Match the environment name if configured.
- Use Node.js 22.14.0 or newer and npm 11.5.1 or newer. Verify both versions
  on the runner. Pin actions to full commit hashes and keep validation separate
  from publishing. Grant only the release job `id-token: write` alongside
  `contents: read`. Keep npm tokens out of the workflow.
- Recheck the repository URL and the tarball before approving the job. Verify
  provenance after the first authorized release, then review whether to
  disable token-based publishing in npm.
