import { readFile, writeFile } from 'node:fs/promises';
import { basename, extname } from 'node:path';
import { run } from './client.mjs';

const path = process.argv[2];
const formats = new Map([
  ['.jpg', 'image/jpeg'],
  ['.jpeg', 'image/jpeg'],
  ['.png', 'image/png'],
  ['.webp', 'image/webp'],
]);
const contentType = path && formats.get(extname(path).toLowerCase());
if (!contentType)
  throw new Error('Pass a JPEG, PNG or WebP file as the first argument');

await run(async (client) => {
  const image = await client.images.upload(await readFile(path), {
    filename: basename(path),
    contentType,
  });
  console.log('Stored original image ID', image._id);
  const result = await client.transforms.create({
    imageId: image._id,
    mode: 'EPHEMERAL',
    transform: { width: 800, format: 'webp', quality: 80 },
  });
  await writeFile('resized.webp', result.data, { flag: 'wx' });
});
