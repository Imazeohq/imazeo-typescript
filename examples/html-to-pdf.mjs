import { writeFile } from 'node:fs/promises';
import { run } from './client.mjs';

await run(async (client) => {
  const result = await client.pdf.fromHtml({
    html: '<main><h1>Print checklist</h1><ol><li>Check page size</li><li>Review margins</li><li>Print a proof</li></ol></main>',
    css: 'main { font: 16px/1.6 sans-serif; color: #182134 } h1 { font-size: 24px }',
    paperSize: 'A4',
    marginTop: 16,
    marginLeft: 16,
  });
  await writeFile('checklist.pdf', result.data, { flag: 'wx' });
});
