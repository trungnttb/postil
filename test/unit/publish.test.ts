import assert from 'node:assert/strict';
import { test } from 'node:test';
// @ts-expect-error The script is plain JavaScript.
import { publish } from '../../scripts/publish.mjs';

function store(replies: Array<[number, unknown]>) {
  const calls: string[] = [];
  const call = async (url: string, { method }: { method: string }) => {
    calls.push(`${method} ${url}`);
    const [status, body] = replies.shift()!;
    return new Response(JSON.stringify(body), { status });
  };
  return { calls, options: { zip: Buffer.from('zip'), token: 't0ken', publisher: 'pub', item: 'abc', call, wait: 0, tries: 2, log: () => {} } };
}

test('publishing uploads, waits for processing, then submits', async () => {
  const { calls, options } = store([
    [200, { uploadState: 'IN_PROGRESS' }],
    [200, { lastAsyncUploadState: 'SUCCEEDED' }],
    [200, { state: 'PENDING_REVIEW' }],
  ]);
  assert.equal(await publish(options), 'PENDING_REVIEW');
  assert.deepEqual(calls, [
    'POST https://chromewebstore.googleapis.com/upload/v2/publishers/pub/items/abc:upload',
    'GET https://chromewebstore.googleapis.com/v2/publishers/pub/items/abc:fetchStatus',
    'POST https://chromewebstore.googleapis.com/v2/publishers/pub/items/abc:publish',
  ]);
});

test('publishing stops at a failed upload and never shows the token', async () => {
  const failed = store([[200, { uploadState: 'FAILED' }]]);
  await assert.rejects(publish(failed.options), /FAILED/);
  assert.equal(failed.calls.length, 1);
  const denied = store([[403, { error: 'no access' }]]);
  await assert.rejects(publish(denied.options), (e: Error) => /HTTP 403/.test(e.message) && !e.message.includes('t0ken'));
  const slow = store(Array.from({ length: 4 }, () => [200, { uploadState: 'IN_PROGRESS', lastAsyncUploadState: 'IN_PROGRESS' }] as [number, unknown]));
  await assert.rejects(publish(slow.options), /still processing/);
});
