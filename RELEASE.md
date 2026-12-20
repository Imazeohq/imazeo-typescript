# Releasing @imazeo/sdk

The [source repository](https://github.com/Imazeohq/imazeo-typescript) publishes the same package version to [npm](https://www.npmjs.com/package/@imazeo/sdk) and [JSR](https://jsr.io/@imazeo/sdk). Publication requires maintainer approval. Never replace an existing registry version.

## Verification

Run from a clean checkout with Node.js 24, npm and Python 3. CI also exercises Node.js 20 and 22.

```sh
npm ci
python3 scripts/check-release.py
npm audit --omit=dev --audit-level=high
npm run typecheck
npm test
npm run build
npm run check:examples
npm pack --dry-run
```

Inspect the npm file list, declaration files, example scripts and [OpenAPI snapshot](openapi/README.md). For JSR, run `node scripts/prepare-jsr.mjs` with a new output directory outside the repository. In that directory run `npx --yes deno@2.9.6 publish --dry-run --no-lock`. This checks the staged source package without publishing it.

## Registry configuration

Configure npm trusted publishing for GitHub Actions, owner `Imazeohq`, repository `imazeo-typescript` and workflow `publish.yml`. The workflow uses no GitHub environment. Link the same repository in [JSR settings](https://jsr.io/@imazeo/sdk/settings). Both jobs request a short-lived OIDC identity.

## Authorized release

Review the API and public type changes for semantic versioning. Confirm that the release notes describe the changes, that the chosen version is unused on both registries and that `main` is clean and up to date. The following PowerShell command runs the interactive release tool, commits the version changes, creates the tag, pushes it and creates a GitHub release.

```powershell
$env:RELEASE_MODE = "true"
npm run release
```

The version hook updates `src/version.ts` and `openapi/contract-meta.json`. A version tag starts [Publish SDK](.github/workflows/publish.yml). Check both jobs and verify the resulting package versions on the registry pages. If one publication fails, confirm which registry already contains the version and rerun only the failed job for that tag. Fix published package defects with a new version.
