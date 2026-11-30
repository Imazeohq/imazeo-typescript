# @imazeo/sdk

Official server-side TypeScript and JavaScript SDK for Imazeo API v1. Transform images, work
with PDFs, render Office documents and public websites, generate QR codes and
barcodes, and manage saved outputs within an Imazeo project.

**Requires Node.js 20+.** [npm](https://www.npmjs.com/package/@imazeo/sdk) · [API documentation](https://imazeo.com/docs/)

## Install

```bash
npm install @imazeo/sdk
```

Create a project API key in the [Imazeo customer portal](https://app.imazeo.com/)
and set `IMAZEO_API_KEY` in your server environment. The SDK connects to
`https://api.imazeo.com` and discovers the project for the key by default.

## Quick start

```ts
import { writeFile } from "node:fs/promises";
import { Imazeo } from "@imazeo/sdk";

const apiKey = process.env.IMAZEO_API_KEY;
if (!apiKey) throw new Error("Set IMAZEO_API_KEY");

const client = new Imazeo({ apiKey });

const qr = await client.qr.generate({
  content: "https://imazeo.com",
  format: "png",
  size: 256,
});
await writeFile("qr.png", qr.data);
```

## API keys

Keep the project key in server-side configuration. The SDK sends it in
`X-API-Key` and refuses redirects by default to keep it on the configured origin.

## Resources

Available tools and limits depend on your project plan.

| Resource              | Methods                                                                                               |
| --------------------- | ----------------------------------------------------------------------------------------------------- |
| `client.context`      | `get()` → project/key IDs                                                                             |
| `client.images`       | `upload`, `list` (`page`/`limit`/`q`), `get`, `delete`, `download`                                    |
| `client.transforms`   | `create`, `list`, `get`, `download` (`ifNoneMatch` → `notModified`), `delete`                         |
| `client.qr`           | `generate`                                                                                            |
| `client.barcodes`     | `generate`                                                                                            |
| `client.pdf`          | `info`, `render`, `merge`, `extract`                                                                  |
| `client.credits`      | Quote processing credits for an operation and measurable units                                        |
| `client.operations`   | Get status, look up by kind/key, and recover a temporary result                                       |
| `client.conversions`  | DOCX, XLSX, PPTX and website jobs: capabilities, submit, list, lookup, get, cancel, download and save |
| `client.dynamicCodes` | Capabilities, create, list, get, edit, scan analytics and CSV export                                  |
| `client.artifacts`    | Save preview bytes, list, get, download and delete private artifacts                                  |
| `client.outputs`      | List project outputs and retrieve counts by type                                                      |

### Upload + transform

```ts
const image = await client.images.upload(bytes, {
  filename: "photo.jpg",
  contentType: "image/jpeg",
});

const out = await client.transforms.create({
  imageId: image._id,
  mode: "EPHEMERAL",
  transform: { width: 1200, format: "webp", quality: 85 },
});
// out.data → Uint8Array
```

### Remote URL transform

```ts
const out = await client.transforms.create({
  url: "https://imazeo.com/examples/assets/field-notebook.png",
  transform: { width: 640, format: "jpeg" },
});
```

### PDF

```ts
const info = await client.pdf.info(pdfBytes);
const page = await client.pdf.render(pdfBytes, { pages: "1", format: "png" });
const merged = await client.pdf.merge([pdfA, pdfB]);
const extracted = await client.pdf.extract(pdfBytes, { pages: "1,2" });
```

## Errors

```ts
import { ImazeoError, RateLimitError } from "@imazeo/sdk";

try {
  await client.images.get(id);
} catch (error) {
  if (error instanceof RateLimitError) {
    console.error(error.code, error.requestId);
  } else if (error instanceof ImazeoError) {
    console.error(error.status, error.code, error.message);
  }
}
```

## Configuration

| Option       | Default                  | Notes                                  |
| ------------ | ------------------------ | -------------------------------------- |
| `apiKey`     | required                 | Secret key                             |
| `projectId`  | from context             | Path project                           |
| `baseUrl`    | `https://api.imazeo.com` | Origin only; `/v1` stripped if present |
| `apiVersion` | `v1`                     | Allowlisted                            |
| `timeoutMs`  | `60000`                  | PDF uses 120s; QR/barcode 30s          |
| `appName`    | —                        | Appended to User-Agent                 |
| `fetch`      | global `fetch`           | Tests / custom agents                  |

## API version

- **API** path version: `v1` (configured via `apiVersion`)

`Imazeo.apiCompatibility` reports supported API versions.

## Integration guide

See the [integration guide](https://github.com/Imazeohq/imazeo-typescript/blob/main/GUIDE.md) for image processing, multi-page PDF
responses, conversion jobs, dynamic QR, pagination and output retention.

## Development

```bash
npm install
npm test
npm run build
```

OpenAPI sync notes: [`openapi/README.md`](openapi/README.md).

## Barcode and PDF notes

Barcode generation requires `type` and string `content`. Optional `format` is
`png` or `svg` (default `png`); `includeText` defaults to `true`.
PDF merge uploads files in order as repeated multipart `file` parts.
Omit optional fields to use API defaults. Integer fields such as barcode scale
and image hue must be integers.

A reviewed API-key OpenAPI snapshot ships in this repo as
[`openapi/backend.json`](openapi/backend.json).

```typescript
await client.barcodes.generate({
  type: "code128",
  content: "IMAZEO-2026",
  format: "svg",
  includeText: false,
});
```

## License

MIT
