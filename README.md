# Imazeo SDK for TypeScript and JavaScript

[![npm version](https://img.shields.io/npm/v/@imazeo/sdk)](https://www.npmjs.com/package/@imazeo/sdk)
[![JSR version](https://img.shields.io/jsr/v/@imazeo/sdk)](https://jsr.io/@imazeo/sdk)
[![CI](https://github.com/Imazeohq/imazeo-typescript/actions/workflows/ci.yml/badge.svg)](https://github.com/Imazeohq/imazeo-typescript/actions/workflows/ci.yml)
[![MIT license](https://img.shields.io/github/license/Imazeohq/imazeo-typescript)](https://github.com/Imazeohq/imazeo-typescript/blob/main/LICENSE)

Use the official Imazeo API v1 client from a Node.js server. Resize images, process PDFs, convert Office files, capture web pages and generate QR codes or barcodes. The SDK uses native Fetch, FormData and typed ESM exports with no runtime dependencies.

[SDK documentation](https://imazeo.com/docs/sdks/) · [API reference](https://imazeo.com/docs/api-reference/) · [Integration guide](GUIDE.md) · [Examples](https://github.com/Imazeohq/imazeo-typescript/tree/main/examples) · [Release history](CHANGELOG.md)

## Install

Use Node.js 20 or later and an ES module. Install the package from npm.

```sh
npm install @imazeo/sdk
```

For a project that uses [JSR](https://jsr.io/@imazeo/sdk), use its package installer instead.

```sh
npx jsr add @imazeo/sdk
```

Create a [project API key](https://app.imazeo.com/api-keys/) and set `IMAZEO_API_KEY` in your server environment. Keep the key out of browsers, source control and logs.

## Verify access and generate an SVG

Save this as `qr.mjs` and run `node qr.mjs`. The context request verifies the key without processing media. Generating the QR code uses project credits.

```js
import { writeFile } from 'node:fs/promises';
import { Imazeo } from '@imazeo/sdk';

const apiKey = process.env.IMAZEO_API_KEY;
if (!apiKey) throw new Error('Set IMAZEO_API_KEY');

const client = new Imazeo({ apiKey });
const { projectId } = await client.context.get();
console.log('Connected to project', projectId);

const qr = await client.qr.generate({
  content: 'https://imazeo.com',
  format: 'svg',
  size: 384,
});
await writeFile('imazeo.svg', qr.data, { flag: 'wx' });
```

The client resolves and caches the key’s project on the first project request. If you already know the project ID, pass `projectId` when constructing the client. The project must belong to the key.

## Choose a workflow

The table describes the code in this checkout. For an installed package, use the `GUIDE.md` shipped with that version or select its [Git tag](https://github.com/Imazeohq/imazeo-typescript/tags). Access and limits depend on your project plan.

| Task | Client methods | Result |
| --- | --- | --- |
| Verify access | `context.get` | Project and key IDs |
| Store originals | `images.upload`, `list`, `get`, `download`, `delete` | Image records or original bytes |
| Transform images | `transforms.create`, `list`, `get`, `download`, `delete` | Encoded bytes, metadata and cache headers |
| Work with PDFs | `pdf.info`, `render`, `merge`, `extract` and [editing tools](GUIDE.md#pdf-tools) | Files, page images, previews or structured data |
| Create PDFs | `pdf.fromOffice`, `fromImage`, `fromHtml`, `fromWebsite` | PDF bytes or a preview with the encoded PDF |
| Capture HTML | `conversions.captureHtml` | PNG, JPEG or WebP bytes |
| Render Office files or websites as images | `conversions.docx`, `xlsx`, `pptx`, `website` | A job you can check, download or save |
| Generate codes | `qr.generate`, `barcodes.generate` | PNG or SVG bytes |
| Manage dynamic QR | `dynamicCodes.create`, `update`, `analytics`, `exportAnalytics` | Versioned links, scan data or CSV |
| Price and recover work | `credits.quote`, `operations.lookup`, `get`, `result` | Cost, operation status or retained result |
| Retain and find outputs | `artifacts.save`, `download`, `outputs.list`, `summary` | Private files, paged records and counts |

## Configure the client

| Option | Behavior |
| --- | --- |
| `apiKey` | Required. Sent in `X-API-Key`. |
| `projectId` | Optional. Omit to resolve the project from the key. |
| `baseUrl` | Defaults to `https://api.imazeo.com`. Use a trusted HTTPS origin. |
| `apiVersion` | `v1`. The SDK adds the version to each path. |
| `timeoutMs` | Default fetch timeout of 60,000 ms. Context and code generation use 30,000 ms. PDF methods use 120,000 ms. |
| `appName` | Optional application name appended to the SDK user agent. |
| `fetch` | Optional Fetch implementation. Preserve the redirect refusal and abort signal. |

The SDK buffers input and response data. Bound file size and concurrency in your application. It does not automatically retry mutations. See [credits and recovery](GUIDE.md#credits-and-recovery) before retrying a request.

## Run the examples from source

```sh
npm ci
npm run build
npm run check:examples
```

The check uses offline responses. To process real files, set the project key and run an example from the repository root. Use a directory where the output names are available. The scripts refuse to overwrite existing files.

| Command | Output |
| --- | --- |
| `node examples/qr.mjs` | Quotes generation and writes `imazeo.svg` |
| `node examples/upload-transform.mjs photo.jpg` | Stores the original and writes `resized.webp` |
| `node examples/pdf-page-numbers.mjs document.pdf` | Writes `numbered.pdf` and, when available, `numbered-preview.png` |
| `node examples/html-to-pdf.mjs` | Renders a self-contained print checklist to `checklist.pdf` |

For maintenance, see [contract verification](https://github.com/Imazeohq/imazeo-typescript/blob/main/openapi/README.md) and [release checks](https://github.com/Imazeohq/imazeo-typescript/blob/main/RELEASE.md).

## License

[MIT](LICENSE)
