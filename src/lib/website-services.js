// Shelled website services: same-origin API routes must exist on the published host.
// Database CRUD is PUBLIC storage; login does not apply row-level access policies.
// Persist this project ID across previews and publishing to retain the same data.
export const pageId = "6c3e3bdb-84be-4911-b7f9-3ee055603005";

const base = '/api/sandbox/' + encodeURIComponent(pageId);
const dbBase = '/api/page-data/' + encodeURIComponent(pageId);

function collectionName(value) {
  if (typeof value !== 'string' || !/^[a-zA-Z][a-zA-Z0-9_]{0,47}$/.test(value)) throw new Error('Use a public collection name: up to 48 letters, digits or underscores, starting with a letter.');
  if (['profiles', 'orders', 'form_submissions'].includes(value.toLowerCase())) throw new Error('Use the dedicated service for protected records.');
  return encodeURIComponent(value);
}

async function request(path, body, method = body === undefined ? 'GET' : 'POST') {
  const response = await fetch(path, {
    method,
    credentials: 'include',
    headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const data = await response.json().catch(() => ({ error: 'The website API returned an invalid response. Check the published backend routes.' }));
  if (!response.ok || data.error) {
    const error = new Error(data.error || 'The website request failed.');
    // A notification can fail after the form was saved. Show saved state; avoid duplicate submissions.
    error.saved = data.saved === true || !!data.row;
    error.status = response.status;
    throw error;
  }
  return data;
}

export async function askAI(prompt, basePrompt) {
  if (typeof prompt !== 'string' || !prompt.trim()) throw new Error('A prompt is required.');
  const data = await request('/api/ai-query', { prompt, basePrompt, stream: false });
  if (typeof data.reply !== 'string' || !data.reply.trim()) throw new Error('AI returned no reply text.');
  return data.reply;
}
