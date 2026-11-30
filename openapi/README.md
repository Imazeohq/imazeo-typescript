# OpenAPI contract sync

This package does not depend on a live backend at install time. It ships a reviewed
API-key OpenAPI snapshot as [`backend.json`](backend.json).

To refresh after a reviewed API release:

1. Review the API v1 project-key operations from the release contract.
2. Replace `backend.json` with the project-key snapshot.
3. Update the review date and SHA-256 of the UTF-8 snapshot with LF line endings in `contract-meta.json`.
4. Diff SDK models against the new schemas; bump SemVer if public types change.
5. Run `npm test && npm run build`.
