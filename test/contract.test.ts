import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import {
  Imazeo,
  NetworkError,
  type BinaryResult,
  type PdfPreview,
} from '../src/index.js';

const contract = JSON.parse(readFileSync('openapi/backend.json', 'utf8'));
const projectId = 'b52c23e6-82c2-4fcf-aa66-3c825845195d';
const id = 'b0561966-bf16-4d52-bb03-534998be3f89';
const idempotencyKey = 'ce9da15c-1e68-42e5-9729-067bf53af19a';
const request = { quoteId: id, idempotencyKey };
const bytes = new Uint8Array([10, 20, 30]);
const html = '<h1>Receipt</h1>';
const site = 'https://imazeo.com';
const preview = { firstPage: null, pdf: 'JVBERg==', pageCount: 1 };
const box = { left: 12, top: 0, right: 900, bottom: 1000 };
const envelope = (data: unknown) =>
  Response.json({ success: true, data, meta: { requestId: id } });
const binary = (type = 'application/pdf') =>
  new Response(bytes, { headers: { 'Content-Type': type } });

function client(handler: (url: URL, init: RequestInit) => Response) {
  return new Imazeo({
    apiKey: 'test-key',
    projectId,
    fetch: async (url, init) => handler(new URL(String(url)), init!),
  });
}

it('covers every project-key method and path in the distributed contract', async () => {
  const expected = Object.entries(contract.paths).flatMap(([path, methods]) =>
    Object.keys(methods as object).map((method) => method + ' ' + path),
  );
  const seen = new Set<string>();
  const sdk = client((url, init) => {
    const path = url.pathname
      .replace(projectId, '{projectId}')
      .replace(id, '{id}');
    const method = init.method!.toLowerCase();
    const operation = contract.paths[path]?.[method];
    expect(operation, method + ' ' + path).toBeDefined();
    seen.add(method + ' ' + path);
    expect(operation.security).toEqual([{ 'api-key': [] }]);
    const headers = new Headers(init.headers);
    expect(headers.get('x-api-key')).toBe('test-key');
    expect(headers.has('authorization')).toBe(false);
    expect(init.redirect).toBe('error');
    for (const parameter of operation.parameters) {
      if (!parameter.required) continue;
      if (parameter.in === 'header')
        expect(headers.has(parameter.name), parameter.name).toBe(true);
      if (parameter.in === 'query')
        expect(url.searchParams.has(parameter.name), parameter.name).toBe(true);
    }
    for (const name of url.searchParams.keys()) {
      expect(operation.parameters).toContainEqual(
        expect.objectContaining({ name, in: 'query' }),
      );
    }
    const body = operation.requestBody?.content;
    if (body) {
      const multi = init.body instanceof FormData;
      const schema =
        body[multi ? 'multipart/form-data' : 'application/json'].schema;
      const resolved = schema.$ref
        ? contract.components.schemas[schema.$ref.split('/').pop()]
        : schema;
      const keys = multi
        ? [...(init.body as FormData).keys()]
        : Object.keys(JSON.parse(init.body as string));
      expect(keys).toEqual(expect.arrayContaining(resolved.required ?? []));
      for (const name of keys) expect(resolved.properties).toHaveProperty(name);
    }
    const content =
      operation.responses[200]?.content ??
      operation.responses[201]?.content ??
      operation.responses[202]?.content;
    const type = Object.keys(content)[0]!;
    return type === 'application/json' ? envelope({}) : binary(type);
  });
  await sdk.context.get();
  await sdk.credits.quote({ kind: 'pdf.ocr', units: 1 });
  await sdk.operations.get(id);
  await sdk.operations.lookup({ kind: 'image.to-pdf', key: idempotencyKey });
  await sdk.operations.result(id);
  await sdk.images.upload(bytes);
  await sdk.images.list({ q: 'photo' });
  await sdk.images.get(id);
  await sdk.images.download(id);
  await sdk.images.delete(id);
  await sdk.transforms.create({ imageId: id });
  await sdk.transforms.list();
  await sdk.transforms.get(id);
  await sdk.transforms.download(id);
  await sdk.transforms.delete(id);
  await sdk.qr.generate({ content: site });
  await sdk.barcodes.generate({ type: 'code128', content: 'ABC' });
  const pdf = sdk.pdf;
  await pdf.info(bytes);
  await pdf.render(bytes, { pages: '1' });
  await pdf.merge([bytes, bytes]);
  await pdf.extract(bytes, { pages: '1' });
  await pdf.metadataSource(bytes);
  await pdf.metadata(bytes, { title: 'Receipt' });
  await pdf.formFieldsSource(bytes);
  await pdf.formFields(bytes, { values: [{ name: 'accepted', value: true }] });
  await pdf.text(bytes, { ranges: '1' });
  await pdf.images(bytes);
  await pdf.ocr(bytes, { language: 'spa', recognitionQuality: 'high' });
  await pdf.pdfa(bytes, { part: 2 });
  await pdf.thumbnails(bytes);
  await pdf.organize([bytes], { layout: [{ page: 1, rotation: 90 }] });
  await pdf.compress(bytes, { level: 'balanced' });
  await pdf.flatten(bytes, { target: 'annotations' });
  await pdf.repair(bytes);
  await pdf.watermark(bytes, { type: 'text', text: 'Paid', rotation: 0 });
  await pdf.pageNumbers(bytes, { numberFormat: 'page-of-total' });
  await pdf.split(bytes, { splitMode: 'ranges', ranges: '1-2' });
  await pdf.protect(bytes, { password: id });
  await pdf.unlock(bytes, { password: id });
  await pdf.redactSource(bytes, { page: 1 });
  await pdf.redact(bytes, { boxes: [{ page: 1, ...box }] });
  await pdf.cropSource(bytes);
  await pdf.crop(bytes, { cropBox: box });
  await pdf.resize(bytes, { pageSize: 'custom', widthMm: 100, heightMm: 150 });
  await pdf.fromHtml({ html });
  await pdf.fromWebsite({ url: site });
  await pdf.fromImage({ imageId: id });
  for (const engine of ['docx', 'xlsx', 'pptx'] as const)
    await pdf.fromOffice(engine, bytes);
  const jobs = sdk.conversions;
  await jobs.captureHtml({ html });
  await jobs.capabilities();
  await jobs.list();
  await jobs.lookup(idempotencyKey);
  await jobs.get(id);
  await jobs.docx(bytes, request);
  await jobs.xlsx(bytes, request);
  await jobs.pptx(bytes, request);
  await jobs.website(site, request);
  await jobs.cancel(id);
  await jobs.save(id);
  await jobs.download(id);
  const codes = sdk.dynamicCodes;
  await codes.capabilities();
  await codes.create({ name: 'Site', destination: site }, idempotencyKey);
  await codes.list();
  await codes.get(id);
  await codes.update(
    id,
    { expectedRevision: 1, status: 'paused' },
    idempotencyKey,
  );
  await codes.analytics(id);
  await codes.exportAnalytics(id);
  await sdk.artifacts.save(bytes, {
    kind: 'pdf_protect',
    password: id,
    contentType: 'application/pdf',
    displayName: 'Report',
  });
  await sdk.artifacts.get(id);
  await sdk.artifacts.list();
  await sdk.artifacts.download(id);
  await sdk.artifacts.delete(id);
  await sdk.outputs.list();
  await sdk.outputs.summary();
  expect([...seen].sort()).toEqual(expected.sort());
});

it('keeps passwords, form values, redactions, metadata and watermark content out of URLs', async () => {
  const forms: FormData[] = [];
  const sdk = client((url, init) => {
    expect(url.search).toMatch(/^(|\?type=(text|image))$/);
    expect(new Headers(init.headers).get('x-quote-id')).toBe(id);
    expect(new Headers(init.headers).get('idempotency-key')).toBe(
      idempotencyKey,
    );
    forms.push(init.body as FormData);
    return binary();
  });
  const values = [{ name: 'Approved', value: false }];
  const boxes = [{ page: 2, ...box }];
  await sdk.pdf.formFields(bytes, { ...request, values });
  await sdk.pdf.redact(bytes, { ...request, boxes });
  await sdk.pdf.watermark(bytes, { ...request, type: 'text', text: 'Private' });
  await sdk.pdf.watermark(bytes, { ...request, type: 'image', image: bytes });
  await sdk.pdf.metadata(bytes, { ...request, author: '' });
  await sdk.pdf.protect(bytes, { ...request, password: id });
  expect(forms[0]!.get('values')).toBe(JSON.stringify(values));
  expect(forms[1]!.get('boxes')).toBe(JSON.stringify(boxes));
  expect(forms[2]!.get('text')).toBe('Private');
  expect(forms[3]!.get('image')).toBeInstanceOf(Blob);
  expect(forms[4]!.get('author')).toBe('');
  expect(forms[4]!.has('title')).toBe(false);
  expect(forms[5]!.get('password')).toBe(id);
});

it('serializes supplemental PDFs in slot order and normalized crop coordinates', async () => {
  const sdk = client((url, init) => {
    if (url.pathname.endsWith('/organize')) {
      expect(url.searchParams.get('layout')).toBe('2/1:90,3:0');
      expect(
        (init.body as FormData)
          .getAll('file')
          .map((part) => (part as File).size),
      ).toEqual([3, 2]);
    } else {
      expect(url.searchParams.get('cropBox')).toBe('12,0,900,1000');
      expect(url.searchParams.get('preview')).toBe('false');
    }
    return binary();
  });
  await sdk.pdf.organize([bytes, bytes.slice(1)], {
    layout: [
      { source: 2, page: 1, rotation: 90 },
      { page: 3, rotation: 0 },
    ],
  });
  const result: BinaryResult = await sdk.pdf.crop(bytes, {
    cropBox: box,
    preview: false,
  });
  expect(result.data).toEqual(bytes);
});

it('distinguishes JSON previews from downloads and keeps Office layout separate from source controls', async () => {
  const sdk = client((url, init) => {
    if (url.pathname.endsWith('/xlsx-to-pdf')) {
      expect(Object.fromEntries(url.searchParams)).toEqual({
        sheet: '1',
        showGridLines: 'false',
      });
      expect(JSON.parse((init.body as FormData).get('pdf') as string)).toEqual({
        password: id,
        preview: true,
      });
    } else if (url.pathname.endsWith('/repair')) {
      expect(url.searchParams.get('preview')).toBe('true');
    } else {
      expect(new Headers(init.headers).get('content-type')).toBe(
        'application/json',
      );
      expect(JSON.parse(init.body as string)).toEqual({ html, preview: true });
    }
    return envelope(preview);
  });
  const office: PdfPreview = await sdk.pdf.fromOffice('xlsx', bytes, {
    source: { sheet: 1, showGridLines: false },
    pdf: { password: id, preview: true },
  });
  expect(office.pdf).toBe(preview.pdf);
  expect((await sdk.pdf.repair(bytes, { preview: true })).firstPage).toBeNull();
  expect((await sdk.pdf.fromHtml({ html, preview: true })).requestId).toBe(id);
});

it('rejects malformed JSON recovery and allows a fresh context lookup after a failed request', async () => {
  await expect(
    client(() => Response.json({})).operations.result(id),
  ).rejects.toThrow('Unexpected success envelope');
  let calls = 0;
  const sdk = new Imazeo({
    apiKey: 'test-key',
    fetch: async () => {
      if (++calls === 1) throw new Error('offline');
      return calls === 2 ? envelope({ projectId }) : envelope([]);
    },
  });
  await expect(sdk.images.list()).rejects.toBeInstanceOf(NetworkError);
  await expect(sdk.images.list()).resolves.toMatchObject({ items: [] });
  expect(calls).toBe(3);
});

it('preserves extracted text bytes, nullable thumbnails and structured split results', async () => {
  const sdk = client((url) => {
    if (url.pathname.endsWith('/thumbnails'))
      return envelope({ maxPages: 100, thumbnails: [null] });
    if (url.pathname.endsWith('/text'))
      return new Response('Résumé', {
        headers: { 'Content-Type': 'text/plain; charset=utf-8' },
      });
    if (url.pathname.endsWith('/split'))
      return envelope({ parts: [{ start: 1, end: 1, pdf: preview.pdf }] });
    return envelope({
      images: [{ page: 1, png: 'iVBORw==', width: 40, height: 20 }],
    });
  });
  const text = await sdk.pdf.text(bytes);
  expect(new TextDecoder().decode(text.data)).toBe('Résumé');
  expect((await sdk.pdf.thumbnails(bytes)).thumbnails).toEqual([null]);
  expect(
    (await sdk.pdf.split(bytes, { splitMode: 'pages' })).parts[0]?.pdf,
  ).toBe(preview.pdf);
  expect((await sdk.pdf.images(bytes)).images[0]?.width).toBe(40);
});

it('preserves markup and false controls inside the JSON body of HTML capture', async () => {
  const input = {
    html,
    css: 'h1 { color: navy }',
    format: 'png' as const,
    freezeAnimations: false,
  };
  const sdk = client((url, init) => {
    expect(url.pathname).toBe(
      '/v1/projects/' + projectId + '/tools/html/capture',
    );
    expect(url.search).toBe('');
    expect(JSON.parse(init.body as string)).toEqual(input);
    expect(new Headers(init.headers).get('X-Quote-ID')).toBe(id);
    expect(new Headers(init.headers).get('Idempotency-Key')).toBe(
      idempotencyKey,
    );
    return binary('image/png');
  });
  expect((await sdk.conversions.captureHtml(input, request)).contentType).toBe(
    'image/png',
  );
});

it('treats caller IDs as a single path segment', async () => {
  const sdk = client((url) => {
    expect(url.pathname).toBe('/v1/projects/' + projectId + '/images/a%2Fb');
    return envelope({});
  });
  await sdk.images.get('a/b');
  await expect(sdk.images.get('..')).rejects.toThrow('Invalid path segment');
});
