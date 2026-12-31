// Uploads a ZIP to the Chrome Web Store and submits it for review.
// Usage: CWS_TOKEN=… CWS_PUBLISHER_ID=… CWS_ITEM_ID=… node scripts/publish.mjs release/postil-1.2.3.zip
import fs from 'node:fs';
import { pathToFileURL } from 'node:url';

const API = 'https://chromewebstore.googleapis.com';
const ACCEPTED = ['PENDING_REVIEW', 'STAGED', 'PUBLISHED', 'PUBLISHED_TO_TESTERS'];

export async function publish({ zip, token, publisher, item, call = fetch, wait = 5000, tries = 60, log = console.log }) {
  const name = `publishers/${publisher}/items/${item}`;
  const request = async (method, url, body) => {
    const response = await call(url, { method, body, headers: { authorization: `Bearer ${token}` } });
    const text = await response.text();
    if (!response.ok) throw new Error(`${method} ${new URL(url).pathname}: HTTP ${response.status} ${text}`);
    return JSON.parse(text);
  };

  const uploaded = await request('POST', `${API}/upload/v2/${name}:upload`, zip);
  let state = uploaded.uploadState;
  // The documentation names this state in two ways.
  for (let i = 0; /IN_PROGRESS$/.test(state); i++) {
    if (i === tries) throw new Error('The store is still processing the upload; check the dashboard.');
    await new Promise((done) => setTimeout(done, wait));
    state = (await request('GET', `${API}/v2/${name}:fetchStatus`)).lastAsyncUploadState;
  }
  if (state !== 'SUCCEEDED') throw new Error(`Upload ended as ${state}: ${JSON.stringify(uploaded)}`);
  log(`Uploaded ${uploaded.crxVersion ?? ''}`.trim());

  const result = await request('POST', `${API}/v2/${name}:publish`);
  for (const { reason, description } of result.warningInfo?.warnings ?? []) log(`Warning: ${reason}: ${description}`);
  if (!ACCEPTED.includes(result.state)) throw new Error(`Submission ended as ${result.state}`);
  log(`Submitted: ${result.state}`);
  return result.state;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { CWS_TOKEN: token, CWS_PUBLISHER_ID: publisher, CWS_ITEM_ID: item } = process.env;
  const file = process.argv[2];
  if (!token || !publisher || !item || !file) {
    console.error('Needs CWS_TOKEN, CWS_PUBLISHER_ID, CWS_ITEM_ID and the ZIP file.');
    process.exit(2);
  }
  await publish({ zip: fs.readFileSync(file), token, publisher, item });
}
