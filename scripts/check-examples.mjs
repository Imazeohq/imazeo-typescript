import { strict as assert } from 'node:assert';
import { mkdtemp, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { randomUUID } from 'node:crypto';
import ts from 'typescript';

const projectId = randomUUID();
const quoteId = randomUUID();
const input = Buffer.from('input');
const output = Buffer.from('output');
const root = process.cwd();
const directory = await mkdtemp(join(tmpdir(), 'imazeo-examples-'));

// Compile each document as a separate ES module against the declarations consumers receive.
async function checkSnippets() {
  const files = [];
  for (const doc of ['README', 'GUIDE']) {
    const markdown = await readFile(doc + '.md', 'utf8');
    const snippets = [
      ...markdown.matchAll(/^```(?:ts|js|typescript)\r?\n([\s\S]*?)^```/gm),
    ];
    assert(snippets.length, 'Missing code examples in ' + doc);
    const file = join(directory, doc + '.mts');
    await writeFile(file, snippets.map((match) => match[1]).join('\n'));
    files.push(file);
  }
  const program = ts.createProgram(files, {
    module: ts.ModuleKind.NodeNext,
    target: ts.ScriptTarget.ES2022,
    strict: true,
    noEmit: true,
    types: ['node'],
    typeRoots: [join(root, 'node_modules', '@types')],
    paths: { '@imazeo/sdk': [join(root, 'dist', 'index.d.ts')] },
  });
  const diagnostics = ts.getPreEmitDiagnostics(program);
  if (diagnostics.length)
    throw new Error(
      ts.formatDiagnostics(diagnostics, {
        getCurrentDirectory: () => root,
        getCanonicalFileName: (name) => name,
        getNewLine: () => '\n',
      }),
    );
}
const examples = {
  'qr.mjs': ['imazeo.svg'],
  'upload-transform.mjs': ['resized.webp'],
  'pdf-page-numbers.mjs': ['numbered.pdf', 'numbered-preview.png'],
  'html-to-pdf.mjs': ['checklist.pdf'],
};
const files = await readdir('examples');
assert.deepEqual(
  files.filter((f) => f.endsWith('.mjs') && f !== 'client.mjs').sort(),
  Object.keys(examples).sort(),
);
const key = randomUUID();
process.env.IMAZEO_API_KEY = key;
const json = (data) =>
  Response.json({ success: true, data, meta: { requestId: randomUUID() } });
globalThis.fetch = async (url, init) => {
  const headers = new Headers(init.headers);
  assert.equal(headers.get('X-API-Key'), key);
  const { pathname, searchParams } = new URL(url);
  if (pathname === '/v1/api-key/context')
    return json({ projectId, keyId: randomUUID() });
  assert.equal(init.method, 'POST');
  const media = (type) =>
    new Response(output, { headers: { 'Content-Type': type } });
  switch (pathname) {
    case `/v1/projects/${projectId}/credits/quote`:
      assert.deepEqual(JSON.parse(init.body), { kind: 'code.qr', units: 1 });
      return json({ id: quoteId, credits: 1 });
    case `/v1/projects/${projectId}/tools/qr`:
      assert.equal(headers.get('X-Quote-ID'), quoteId);
      assert.equal(JSON.parse(init.body).format, 'svg');
      return media('image/svg+xml');
    case `/v1/projects/${projectId}/images`:
      assert.equal(init.body.get('file').type, 'image/png');
      return json({ _id: 'original' });
    case `/v1/projects/${projectId}/transforms`:
      assert.equal(JSON.parse(init.body).imageId, 'original');
      return media('image/webp');
    case `/v1/projects/${projectId}/tools/pdf/page-numbers`:
      assert.equal(searchParams.get('preview'), 'true');
      assert.equal(await init.body.get('file').text(), input.toString());
      return json({
        pageCount: 1,
        firstPage: output.toString('base64'),
        pdf: output.toString('base64'),
      });
    case `/v1/projects/${projectId}/tools/pdf/html-to-pdf`:
      assert.ok(JSON.parse(init.body).html);
      return media('application/pdf');
    default:
      throw new Error('Unexpected example request');
  }
};
try {
  await checkSnippets();
  process.chdir(directory);
  for (const [name, outputs] of Object.entries(examples)) {
    process.argv[2] = name.startsWith('pdf-') ? 'source.pdf' : 'source.png';
    await writeFile(process.argv[2], input);
    await import('../examples/' + name);
    for (const file of outputs) assert.deepEqual(await readFile(file), output);
  }
  console.log('All examples passed with offline responses.');
} finally {
  process.chdir(root);
  await rm(directory, { recursive: true, force: true });
}
