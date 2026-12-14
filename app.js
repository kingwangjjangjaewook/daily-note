const express = require('express');
const path = require('node:path');
const mongoStore = require('./lib/store');

const validId = (id) => /^[a-f0-9]{24}$/i.test(id);
const moods = new Set(['좋음', '평온', '보통', '힘듦', '슬픔']);

function validate(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) return null;
  const { title, content, date, mood } = body;
  if (typeof title !== 'string' || typeof content !== 'string' ||
      !title.trim() || title.trim().length > 100 ||
      !content.trim() || content.trim().length > 10000 ||
      typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
      !moods.has(mood)) return null;
  const parsed = new Date(date + 'T00:00:00Z');
  if (!Number.isFinite(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== date) return null;
  return { title: title.trim(), content: content.trim(), date, mood };
}

function createApp(store = mongoStore) {
  const app = express();
  app.disable('x-powered-by');
  app.use((req, res, next) => {
    res.set({
      'X-Content-Type-Options': 'nosniff',
      'X-Frame-Options': 'DENY',
      'Referrer-Policy': 'no-referrer',
      'Content-Security-Policy': "default-src 'self'; style-src 'self'; script-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'"
    });
    next();
  });
  app.use(express.json({ limit: '128kb' }));
  app.use('/api', (req, res, next) => {
    res.set('Cache-Control', 'no-store');
    if (!['GET', 'HEAD'].includes(req.method) &&
        (req.get('X-Diary-Request') !== '1' || !req.is('application/json'))) {
      return res.status(403).json({ error: '허용되지 않은 요청입니다.' });
    }
    next();
  });

  app.get('/api/diaries', async (req, res) => res.json(await store.list()));
  app.post('/api/diaries', async (req, res) => {
    const data = validate(req.body);
    if (!data) return res.status(400).json({ error: '제목, 날짜, 기분, 내용을 올바르게 입력해 주세요.' });
    res.status(201).json(await store.create(data));
  });
  app.param('id', (req, res, next, id) => {
    if (!validId(id)) return res.status(400).json({ error: '잘못된 일기 ID입니다.' });
    next();
  });
  app.get('/api/diaries/:id', async (req, res) => {
    const diary = await store.get(req.params.id);
    if (!diary) return res.status(404).json({ error: '일기를 찾을 수 없습니다.' });
    res.json(diary);
  });
  app.put('/api/diaries/:id', async (req, res) => {
    const data = validate(req.body);
    if (!data) return res.status(400).json({ error: '제목, 날짜, 기분, 내용을 올바르게 입력해 주세요.' });
    const diary = await store.update(req.params.id, data);
    if (!diary) return res.status(404).json({ error: '일기를 찾을 수 없습니다.' });
    res.json(diary);
  });
  app.delete('/api/diaries/:id', async (req, res) => {
    const result = await store.remove(req.params.id);
    if (!result.deletedCount) return res.status(404).json({ error: '일기를 찾을 수 없습니다.' });
    res.status(204).end();
  });
  app.use('/api', (req, res) => res.status(404).json({ error: '존재하지 않는 API입니다.' }));
  app.use(express.static(path.join(__dirname, 'public')));
  app.use((err, req, res, next) => {
    if (res.headersSent) return next(err);
    // 원본 오류에는 접속 정보가 포함될 수 있으므로 출력하지 않는다.
    if (err.status === 400 || err.status === 413) {
      return res.status(err.status).json({ error: '잘못된 요청이거나 데이터가 너무 큽니다.' });
    }
    console.error('Request failed');
    res.status(500).json({ error: '서버 또는 DB 연결에 문제가 있습니다. 잠시 후 다시 시도해 주세요.' });
  });
  return app;
}

const app = createApp();
module.exports = app;
module.exports.createApp = createApp;
if (require.main === module && !process.env.VERCEL) {
  app.listen(process.env.PORT || 3000, () => console.log('Daily Note server started'));
}
