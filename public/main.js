const $ = (id) => document.getElementById(id);
let entries = [], selected = null;
const today = () => {
  const d = new Date();
  return [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join('-');
};
async function api(path, method = 'GET', body) {
  const options = { method, cache: 'no-store' };
  if (method !== 'GET') {
    options.headers = { 'Content-Type': 'application/json', 'X-Diary-Request': '1' };
    options.body = JSON.stringify(body || {});
  }
  const response = await fetch('/api' + path, options);
  if (response.status === 204) return null;
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.error || '요청을 처리하지 못했습니다.');
  }
  return data;
}
function render() {
  const query = $('search').value.trim().toLowerCase();
  const filtered = entries.filter(e => (e.title + ' ' + e.content).toLowerCase().includes(query));
  $('count').textContent = String(entries.length);
  $('entries').replaceChildren();
  if (!filtered.length) {
    const message = document.createElement('p');
    message.className = 'muted';
    message.textContent = query ? '검색 결과가 없습니다.' : '아직 작성한 일기가 없어요.';
    $('entries').append(message);
  }
  for (const entry of filtered) {
    const button = document.createElement('button');
    button.type = 'button'; button.className = 'entry' + (entry._id === selected ? ' selected' : '');
    const meta = document.createElement('div'); meta.className = 'entry-meta';
    const date = document.createElement('span'); date.textContent = entry.date;
    const mood = document.createElement('span'); mood.textContent = entry.mood;
    meta.append(date, mood);
    const title = document.createElement('div'); title.className = 'entry-title'; title.textContent = entry.title;
    const preview = document.createElement('div'); preview.className = 'entry-preview'; preview.textContent = entry.content;
    button.append(meta, title, preview);
    button.addEventListener('click', () => edit(entry));
    $('entries').append(button);
  }
}
async function loadEntries() {
  $('list-error').textContent = '';
  try { entries = await api('/diaries'); render(); }
  catch (error) { $('list-error').textContent = error.message; }
}
function edit(entry) {
  selected = entry?._id || null;
  $('form-heading').textContent = entry ? '일기 상세 · 수정' : '새 일기 쓰기';
  $('date').value = entry?.date || today(); $('mood').value = entry?.mood || '평온';
  $('title').value = entry?.title || ''; $('content').value = entry?.content || '';
  $('delete').hidden = !entry; $('empty').hidden = true; $('entry-form').hidden = false;
  $('form-error').textContent = ''; render(); $('title').focus();
}
function closeEditor() {
  selected = null; $('entry-form').reset(); $('form-error').textContent = '';
  $('entry-form').hidden = true; $('empty').hidden = false; render();
}
$('new').addEventListener('click', () => edit(null));
$('close').addEventListener('click', closeEditor);
$('search').addEventListener('input', render);
$('entry-form').addEventListener('submit', async (event) => {
  event.preventDefault(); $('form-error').textContent = ''; $('save').disabled = true; $('delete').disabled = true;
  const data = { title: $('title').value, content: $('content').value, date: $('date').value, mood: $('mood').value };
  try {
    const entry = await api(selected ? '/diaries/' + selected : '/diaries', selected ? 'PUT' : 'POST', data);
    await loadEntries(); edit(entry); $('status').textContent = '일기가 저장되었습니다.';
  } catch (error) { $('form-error').textContent = error.message; }
  finally { $('save').disabled = false; $('delete').disabled = false; }
});
$('delete').addEventListener('click', async () => {
  if (!selected || !confirm('이 일기를 삭제할까요? 삭제 후 복구할 수 없습니다.')) return;
  $('delete').disabled = true; $('save').disabled = true;
  try { await api('/diaries/' + selected, 'DELETE'); closeEditor(); await loadEntries(); $('status').textContent = '일기가 삭제되었습니다.'; }
  catch (error) { $('form-error').textContent = error.message; }
  finally { $('delete').disabled = false; $('save').disabled = false; }
});
loadEntries();
