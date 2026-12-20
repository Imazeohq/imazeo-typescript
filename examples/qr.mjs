import { randomUUID } from 'node:crypto';
import { writeFile } from 'node:fs/promises';
import { run } from './client.mjs';

await run(async (client) => {
  const quote = await client.credits.quote({ kind: 'code.qr', units: 1 });
  console.log('QR generation cost in credits', quote.credits);
  const result = await client.qr.generate(
    { content: 'https://imazeo.com', format: 'svg', size: 384 },
    undefined,
    { quoteId: quote.id, idempotencyKey: randomUUID() },
  );
  await writeFile('imazeo.svg', result.data, { flag: 'wx' });
});
