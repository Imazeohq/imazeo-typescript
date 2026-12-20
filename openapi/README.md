# Project API contract

[backend.json](backend.json) contains the API v1 operations accessible with `X-API-Key`. The SDK ships the snapshot and [review metadata](contract-meta.json). Installing or importing the client requires no access to an Imazeo server.

## Refresh the contract

Run `node scripts/sync-contract.mjs` from the package root with two arguments, the file path to a reviewed OpenAPI export and its review date in `YYYY-MM-DD` format.

The script selects operations with standalone API-key authentication, checks their route scope, retains reachable schemas, normalizes duplicate header names and writes a SHA-256 fingerprint over UTF-8 JSON with LF line endings. Review the diff for new inputs, credentials, response types, limits and error codes. OpenAPI describes the wire format. Check multipart JSON fields, base64 encoding and processing rules against the corresponding API implementation.

Update the client, public types and [integration guide](../GUIDE.md) together. Extend the operation coverage test in the repository for each new method and add focused request and response tests. Run the [package checks](https://github.com/Imazeohq/imazeo-typescript/blob/main/RELEASE.md). The release process synchronizes the package version with the contract metadata.
