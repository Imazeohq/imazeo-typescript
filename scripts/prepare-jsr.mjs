import { cpSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const output = process.argv[2];
if (!output)
  throw new Error('Usage: node scripts/prepare-jsr.mjs <new-directory>');

const { name, version } = JSON.parse(readFileSync('package.json', 'utf8'));
const files = [
  'src',
  'README.md',
  'LICENSE',
  'CHANGELOG.md',
  'GUIDE.md',
  'openapi/backend.json',
  'openapi/contract-meta.json',
];
mkdirSync(output);
for (const file of files) cpSync(file, join(output, file), { recursive: true });

writeFileSync(
  join(output, 'deno.json'),
  JSON.stringify(
    {
      name,
      version,
      exports: './src/index.ts',
      // The SDK uses NodeNext .js specifiers for TypeScript source files.
      unstable: ['sloppy-imports'],
    },
    null,
    2,
  ),
);
