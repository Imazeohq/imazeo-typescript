# Imazeo TypeScript SDK maintenance

This repository ships an independent ESM client for project API keys. Keep customer sessions, billing, account administration and admin endpoints outside the package.

- Follow [contract verification](openapi/README.md) when refreshing the API v1 snapshot. Review controller behavior as well as schema changes, including binary responses, nullable previews and processing headers.
- Preserve the default HTTPS origin, redirect refusal and explicit mutation recovery. Keep credentials and document contents out of query strings and diagnostics.
- Update the [guide](GUIDE.md), examples and contract tests with API changes. Run the [package checks](RELEASE.md#verification) using offline request fixtures.
- Keep published version numbers in the changelog tied to actual releases. The release command commits, tags and pushes. Run it only with explicit maintainer authorization.
