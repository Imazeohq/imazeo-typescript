# SDK release procedure (`@imazeo/sdk`)

Release from [Imazeohq/imazeo-typescript](https://github.com/Imazeohq/imazeo-typescript).
Publish `@imazeo/sdk` to [npm](https://www.npmjs.com/package/@imazeo/sdk)
and [JSR](https://jsr.io/@imazeo/sdk).

Prefer **GitHub Actions Trusted Publishing** (OIDC + provenance). Never overwrite a
published version; ship a patch instead.

## One-time: Trusted Publisher

npmjs.com → `@imazeo/sdk` → **Settings** → **Trusted Publisher** → **GitHub Actions**:

| Field | Value |
| --- | --- |
| Repository owner | `Imazeohq` |
| Repository name | `imazeo-typescript` |
| Workflow filename | `publish.yml` |
| Environment | leave empty |

In [JSR package settings](https://jsr.io/@imazeo/sdk/settings), link
`Imazeohq/imazeo-typescript` as the GitHub repository. GitHub Actions uses OIDC
for both registries.

## Release (PowerShell)

Commit your work on `main` first (clean working tree required).

```powershell
$env:RELEASE_MODE = "true"
npm run release
```

You will be prompted for version bump and GitHub Release.  
This syncs `src/version.ts` and the contract metadata, commits, tags `vX.Y.Z`, and pushes.
The tag triggers **Actions → Publish SDK**, which publishes the same version to
npm and JSR in separate jobs. Use **Re-run failed jobs** if one registry fails.

## Release from GitHub only

If the version bump is already on `main`:

1. **Releases** → Draft a new release → tag `vX.Y.Z` → Publish  
   or
2. **Actions** → **Publish SDK** → **Run workflow** (optional tag `vX.Y.Z`)

## After publish

```powershell
npm view @imazeo/sdk version
```
