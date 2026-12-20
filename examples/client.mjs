import { Imazeo, ImazeoError } from '@imazeo/sdk';

export async function run(example) {
  const apiKey = process.env.IMAZEO_API_KEY;
  if (!apiKey) throw new Error('Set IMAZEO_API_KEY in the server environment');
  try {
    await example(new Imazeo({ apiKey }));
  } catch (error) {
    if (!(error instanceof ImazeoError)) throw error;
    console.error('Imazeo request failed', {
      status: error.status,
      code: error.code,
      requestId: error.requestId,
    });
    process.exitCode = 1;
  }
}
