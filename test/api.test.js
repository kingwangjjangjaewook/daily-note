const { test } = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const { createApp } = require('../app');

test('API: open access, create, list, read, edit, delete and validation', async (t) => {
  const docs = new Map();
  const store = process.env.TEST_MONGODB_URI ? require('../lib/store') : {
    list: async () => [...docs.values()],
    get: async (id) => docs.get(id),
    create: async (data) => {
      const doc = { ...data, _id: crypto.randomBytes(12).toString('hex') };
      docs.set(doc._id, doc); return doc;
    },
    update: async (id, data) => {
      if (!docs.has(id)) return null;
      const doc = { ...docs.get(id), ...data }; docs.set(id, doc); return doc;
    },
    remove: async (id) => ({ deletedCount: docs.delete(id) ? 1 : 0 })
  };
  if (process.env.TEST_MONGODB_URI) {
    process.env.MONGODB_URI = process.env.TEST_MONGODB_URI;
    process.env.MONGODB_DB = 'diary_test_' + crypto.randomBytes(8).toString('hex');
  }
  const server = createApp(store).listen(0, '127.0.0.1');
  await new Promise(resolve => server.once('listening', resolve));
  t.after(async () => {
    await new Promise(resolve => server.close(resolve));
    if (process.env.TEST_MONGODB_URI) await store.close();
  });
  const base = 'http://127.0.0.1:' + server.address().port;
  const request = (path, method = 'GET', data, requestHeader = true) => {
    const headers = {};
    if (method !== 'GET') {
      headers['Content-Type'] = 'application/json';
      if (requestHeader) headers['X-Diary-Request'] = '1';
    }
    return fetch(base + path, { method, headers, body: method !== 'GET' ? JSON.stringify(data || {}) : undefined });
  };
  const initial = { title: '첫 일기', content: '오늘은 좋은 날이었다.', date: '2026-12-14', mood: '좋음' };
  const home = await request('/');
  assert.equal(home.status, 200);
  const html = await home.text();
  assert.match(html, /id="journal">/);
  assert.doesNotMatch(html, /login-form/);
  assert.equal((await request('/api/diaries')).status, 200);
  assert.equal((await request('/api/session')).status, 404);
  assert.equal((await request('/api/diaries', 'POST', initial, false)).status, 403);
  assert.equal((await request('/api/diaries', 'POST', { ...initial, date: '2026-02-30' })).status, 400);
  assert.equal((await request('/api/diaries', 'POST', { ...initial, title: { $ne: '' } })).status, 400);
  const created = await request('/api/diaries', 'POST', initial);
  assert.equal(created.status, 201);
  const entry = await created.json();
  const path = '/api/diaries/' + entry._id;
  assert.equal((await (await request('/api/diaries')).json()).length, 1);
  assert.equal((await (await request(path)).json()).title, initial.title);
  assert.equal((await request('/api/diaries/invalid')).status, 400);
  const updated = await request(path, 'PUT', { ...initial, title: '수정된 일기' });
  assert.equal(updated.status, 200);
  assert.equal((await updated.json()).title, '수정된 일기');
  assert.equal((await request(path, 'DELETE')).status, 204);
  assert.equal((await request(path)).status, 404);
  assert.equal((await (await request('/api/diaries')).json()).length, 0);
});
