import { readFile, writeFile } from 'node:fs/promises';
import { run } from './client.mjs';

const path = process.argv[2];
if (!path) throw new Error('Pass a PDF file as the first argument');

await run(async (client) => {
  const result = await client.pdf.pageNumbers(await readFile(path), {
    numberFormat: 'page-of-total',
    position: 'bottom-center',
    preview: true,
  });
  if (result.firstPage) {
    await writeFile(
      'numbered-preview.png',
      Buffer.from(result.firstPage, 'base64'),
      { flag: 'wx' },
    );
  }
  await writeFile('numbered.pdf', Buffer.from(result.pdf, 'base64'), {
    flag: 'wx',
  });
  console.log('Numbered pages', result.pageCount);
});
