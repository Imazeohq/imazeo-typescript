# Imazeo integration guide

This guide follows the SDK source distributed alongside it. Use the [README](README.md) for installation and authentication. Examples use Node.js ES modules. The snippets below share this setup.

```ts
import { randomUUID } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { Imazeo, ImazeoError } from '@imazeo/sdk';

const apiKey = process.env.IMAZEO_API_KEY;
if (!apiKey) throw new Error('Set IMAZEO_API_KEY');
const client = new Imazeo({ apiKey });
```

## Credits and recovery

Request a quote before a priced operation to see `credits` and `expiresAt`. Use one unit per operation except `pdf.render`, where the count is the number of selected pages. Set `remote: true` for an image URL in `image.transform` or `image.to-pdf`. A quote is specific to the project, operation, units and remote-fetch choice.

```ts
const quote = await client.credits.quote({ kind: 'code.qr', units: 1 });
const key = randomUUID();
const result = await client.qr.generate(
  { content: 'https://imazeo.com/docs/', format: 'png', size: 384 },
  undefined,
  { quoteId: quote.id, idempotencyKey: key },
);
await writeFile('docs.png', result.data, { flag: 'wx' });
```

Use a fresh UUIDv4 for each logical mutation. Store it with the intended request before sending. The second argument to `qr.generate`, `barcodes.generate` and `transforms.create` is an optional abort signal. The third carries processing headers.

If a request times out, check `quote.replayEnabled`. For replayable processing requests, call `client.operations.lookup({ kind: 'code.qr', key })` with the original kind and key. Check `state`, `hasResult` and `resultExpiresAt` before calling `client.operations.result(operation.id)`. A retained result can contain bytes or structured PDF data. Never reuse a key for changed inputs.

## Images and codes

```ts
const original = await client.images.upload(await readFile('photo.jpg'), {
  filename: 'photo.jpg',
  contentType: 'image/jpeg',
});
const thumbnail = await client.transforms.create({
  imageId: original._id,
  mode: 'EPHEMERAL',
  transform: { width: 480, height: 320, fit: 'cover', format: 'webp' },
});
await writeFile('thumbnail.webp', thumbnail.data, { flag: 'wx' });
```

The upload stores the original and sends its byte count in `X-Upload-Length`. The SDK accepts a `Uint8Array`, `ArrayBuffer`, `Blob` or an object with `data` and optional `filename` and `contentType`. Provide exactly one of `imageId` and `url` for a transform. `EPHEMERAL` returns the derivative immediately. `CACHE` and `PERSIST` support later retrieval while the derivative is available. Pass the original ETag to `transforms.download(id, { ifNoneMatch })` and reuse your cached bytes when `notModified` is true.

For barcodes, pass a string to preserve leading zeros. Choose `code128`, `code39`, `ean13`, `ean8`, `upca` or `itf14`. QR and barcode output can be PNG or SVG. A custom design uses `schemaVersion: 1`, `templateVersion: 1` and a template. Barcodes support `classic` and `label`. QR designs also support `rounded` and `dots`. Inspect `headers['x-code-scan']` and `headers['x-code-warnings']` when present.

## PDF tools

Read the PDF into memory once. For a two-page input, download the [delivery note](https://imazeo.com/examples/assets/delivery-note.pdf) as `delivery-note.pdf`.

```ts
const pdf = await readFile('delivery-note.pdf');
const rendered = await client.pdf.render(pdf, { pages: '1,2', format: 'png' });
if ('pages' in rendered) {
  for (const page of rendered.pages) {
    await writeFile('page-' + page.pageNumber + '.png',
      Buffer.from(page.data, 'base64'), { flag: 'wx' });
  }
} else {
  await writeFile('page.png', rendered.data, { flag: 'wx' });
}
```

Page numbers start at 1. Select `pages` or the pair `rangeStart` and `rangeEnd`. Rendering also accepts `all: true` and defaults to page one. A single selected page returns binary image bytes. Multiple pages return base64 strings with individual dimensions and media types.

| Goal | Methods on `client.pdf` | Inputs and outputs |
| --- | --- | --- |
| Inspect | `info`, `metadataSource`, `formFieldsSource` | Page count, dimensions, optional inspection details, current metadata or form controls |
| Select and order | `merge`, `extract`, `thumbnails`, `organize` | Upload files in order. Layout entries use one-based `source` and `page` plus `rotation` of 0, 90, 180 or 270 degrees. Thumbnail entries can be null. |
| Split | `split` | Use `splitMode: 'pages'` or `splitMode: 'ranges'` with `ranges`. Decode each `parts[i].pdf` from base64. |
| Extract content | `text`, `images` | Decode `text.data` with `TextDecoder`. Each embedded image has a page, dimensions and base64 `png`. |
| Edit document fields | `metadata`, `formFields` | Omit unchanged metadata keys and send an empty string to clear one. Pass `values` as an array of `{ name, value }` for editable fields. |
| Optimize | `compress`, `flatten`, `repair` | Choose `lossless`, `balanced` or `strong` compression. Flatten forms, annotations or both. |
| Add text | `ocr`, `watermark`, `pageNumbers` | OCR accepts `eng`, `spa` or `fra`. Watermarks take either text or an image. Use `ranges` to select pages. |
| Archive | `pdfa` | Select PDF/A part 1, 2 or 3 with `part`. |
| Adjust geometry | `cropSource`, `crop`, `resize` | Read a page PNG before defining the crop box. Choose A4, Letter or custom millimeter dimensions for resize. |
| Remove sensitive content | `redactSource`, `redact` | Inspect the source page and supply `boxes` with a page number and four edges. Review the exported PDF. |
| Manage passwords | `protect`, `unlock` | Send `password` in the options object. Restricted PDFs require the owner password to unlock. |

Crop and redaction coordinates use integer thousandths of the displayed page, starting at the upper left. Each box has `left`, `top`, `right` and `bottom`. Use redaction to remove sensitive content. Cropping only changes the visible area.

### Preview an edit

```ts
const numbered = await client.pdf.pageNumbers(pdf, {
  numberFormat: 'page-of-total', position: 'bottom-center', preview: true,
});
if (numbered.firstPage) {
  await writeFile('preview.png', Buffer.from(numbered.firstPage, 'base64'), { flag: 'wx' });
}
await writeFile('numbered.pdf', Buffer.from(numbered.pdf, 'base64'), { flag: 'wx' });
```

Edits that support `preview: true` include metadata, forms, OCR, PDF/A, flattening, repair, watermarks, page numbering, crop, resize and redaction. The result includes the full base64 PDF, `pageCount`, `requestId` and a base64 PNG or `null`. Check `previewPageNumber` when present. Reuse the returned PDF to avoid paying for another export. Omit `preview` for binary PDF output.

## Direct PDF and HTML rendering

```ts
const report = await client.pdf.fromOffice('docx', await readFile('report.docx'), {
  source: { renderHeaders: true, renderFooters: true },
  pdf: { paperSize: 'A4', marginLeft: 16, marginRight: 16 },
});
await writeFile('report.pdf', report.data, { flag: 'wx' });
```

- `fromOffice` accepts `docx`, `xlsx` or `pptx`. Keep document rendering options in `source` and PDF paper, margins, password and preview controls in `pdf`. Spreadsheet paper settings and PDF paper settings are separate.
- `fromImage` accepts one stored image ID or public image URL and optional transforms. Omit image format, quality and storage mode.
- `fromHtml` accepts HTML and optional CSS. Embed assets directly. Scripts and external network and file access are blocked. `fromWebsite` accepts a public URL. Use `capture` for viewport, element or clip selection.
- For a preview, set `preview: true` on the HTML, website or image input, or inside the Office `pdf` object. These methods return the PDF directly without a job ID.
- `client.conversions.captureHtml({ html, css, format: 'png' })` returns image bytes directly.

## Conversion jobs

Use asynchronous jobs for image output from Office files and public websites. Check `client.conversions.capabilities()` for enabled engines and limits. The four submission methods require a matching quote and idempotency key.

```ts
const conversionQuote = await client.credits.quote({ kind: 'website.capture', units: 1 });
const conversionKey = randomUUID();
const job = await client.conversions.website(
  'https://imazeo.com',
  { quoteId: conversionQuote.id, idempotencyKey: conversionKey },
  { mode: 'viewport', width: 1440, height: 900, format: 'png' },
);
console.log('Submitted conversion', job.id, job.status);
```

Use `conversions.lookup(conversionKey)` if submission was interrupted. Check `conversions.get(job.id)` with bounded backoff. Stop on `completed`, `failed` or `cancelled`. Download a completed result with `conversions.download(job.id)` or retain it with `conversions.save(job.id)` before expiry. Use `conversions.cancel(job.id)` to request cancellation. Office jobs accept bytes as the first argument and use `docx.render`, `xlsx.render` or `pptx.render` for their quotes.

## Dynamic links, storage and pagination

Use `dynamicCodes.capabilities()` to check limits. Pass a UUIDv4 as the second argument to `create`. For `update(id, changes, key)` include the latest `expectedRevision` in `changes` and use a fresh key. Treat analytics and CSV exports as private data.

Image, transform, artifact, dynamic code and output lists return `items`, `page`, `limit`, `total`, `pages` and `requestId`. Request each page explicitly. `conversions.list(engine)` returns a job array. For generated outputs use `outputs.list({ scope: 'generated' })` and `outputs.summary('generated')`.

Use `artifacts.save(bytes, input)` to retain a private file. Set `kind`, `displayName` and the exact media type. Save individual split PDFs as `pdf_split`, extracted PNGs as `pdf_images`, and text as `pdf_text` with `text/plain`. Saving `pdf_protect` requires its password for validation. Keep credentials, passwords and source data out of `requestSnapshot`. Download through your authorized server.

## Errors

```ts
try {
  const counts = await client.outputs.summary('generated');
  console.log('Generated outputs', counts.total);
} catch (error) {
  if (error instanceof ImazeoError) {
    console.error(error.status, error.code, error.requestId);
  }
  throw error;
}
```

Handle authentication, permission, validation and quota errors before retrying. Network failures can lack an HTTP status. Limit diagnostic logs to safe identifiers and error codes. See the [error guide](https://imazeo.com/docs/errors/).
