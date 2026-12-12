import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from '../server/app.js';

let app;
let base;
let projectId;
let columns;

function client() {
  let sid = '';
  const call = async (method, url, body) => {
    const res = await fetch(base + url, {
      method,
      headers: { 'Content-Type': 'application/json', ...(sid ? { Cookie: `sid=${sid}` } : {}) },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const set = res.headers.get('set-cookie');
    if (set) sid = set.match(/sid=([^;]*)/)[1];
    return { status: res.status, json: await res.json().catch(() => ({})) };
  };
  return {
    get: (url) => call('GET', url),
    post: (url, body = {}) => call('POST', url, body),
    patch: (url, body = {}) => call('PATCH', url, body),
    del: (url) => call('DELETE', url),
  };
}

const user = client();

before(async () => {
  app = createApp({ dbPath: ':memory:' });
  await new Promise((resolve) => app.server.listen(0, resolve));
  base = `http://127.0.0.1:${app.server.address().port}`;
  await user.post('/api/register', { name: 'Test User', email: 'fr09@example.com', password: 'password123' });
  const project = await user.post('/api/projects', { name: 'FR-09', code: 'FR09' });
  projectId = project.json.id;
  columns = (await user.get(`/api/projects/${projectId}`)).json.columns;
});

after(async () => app.close());

test('FR-09: alt görev CRUD ve görev listesi sayaçları', async () => {
  const parent = (await user.post(`/api/projects/${projectId}/tasks`, { title: 'Ana görev' })).json;
  assert.equal(parent.subtaskTotal, 0);
  assert.equal(parent.subtaskCompleted, 0);

  assert.equal((await user.post(`/api/tasks/${parent.id}/subtasks`, { title: '   ' })).status, 400);
  const created = await user.post(`/api/tasks/${parent.id}/subtasks`, { title: '  İlk adım  ' });
  assert.equal(created.status, 200);
  assert.equal(created.json.title, 'İlk adım');
  assert.equal(created.json.isCompleted, false);

  const listed = await user.get(`/api/tasks/${parent.id}/subtasks`);
  assert.deepEqual(listed.json.map((subtask) => subtask.id), [created.json.id]);
  assert.equal((await user.patch(`/api/subtasks/${created.json.id}`, { isCompleted: 'true' })).status, 400);
  assert.equal((await user.patch(`/api/subtasks/${created.json.id}`, { title: '   ' })).status, 400);
  assert.equal((await user.patch(`/api/subtasks/${created.json.id}`, {})).status, 400);
  const renamed = await user.patch(`/api/subtasks/${created.json.id}`, { title: 'Güncel adım', isCompleted: true });
  assert.equal(renamed.status, 200);
  assert.equal(renamed.json.title, 'Güncel adım');
  assert.equal(renamed.json.isCompleted, true);

  const task = (await user.get(`/api/tasks/${parent.id}`)).json.task;
  assert.equal(task.subtaskTotal, 1);
  assert.equal(task.subtaskCompleted, 1);
  const listTask = (await user.get(`/api/projects/${projectId}/tasks`)).json.find((item) => item.id === parent.id);
  assert.equal(listTask.subtaskTotal, 1);
  assert.equal(listTask.subtaskCompleted, 1);

  assert.equal((await user.del(`/api/subtasks/${created.json.id}`)).status, 200);
  assert.equal((await user.get(`/api/tasks/${parent.id}/subtasks`)).json.length, 0);
  assert.equal((await user.patch(`/api/subtasks/${created.json.id}`, { isCompleted: false })).status, 404);
  assert.equal((await user.del(`/api/subtasks/${created.json.id}`)).status, 404);
});

test('FR-09: görev bağımlılıkları, blok durumu ve çevrim engeli', async () => {
  const first = (await user.post(`/api/projects/${projectId}/tasks`, { title: 'Önce bu' })).json;
  const second = (await user.post(`/api/projects/${projectId}/tasks`, { title: 'Sonra bu' })).json;
  const third = (await user.post(`/api/projects/${projectId}/tasks`, { title: 'En son bu' })).json;
  const otherProject = (await user.post('/api/projects', { name: 'Diğer proje', code: 'OTHER' })).json;
  const foreignTask = (await user.post(`/api/projects/${otherProject.id}/tasks`, { title: 'Başka projedeki görev' })).json;

  assert.equal((await user.post(`/api/tasks/${first.id}/dependencies`, { dependsOnTaskId: first.id })).status, 400);
  assert.equal((await user.post(`/api/tasks/${second.id}/dependencies`, { dependsOnTaskId: foreignTask.id })).status, 400);
  const dependency = await user.post(`/api/tasks/${second.id}/dependencies`, { dependsOnTaskId: first.id });
  assert.equal(dependency.status, 200);
  assert.equal(dependency.json.dependsOnTaskId, first.id);
  assert.equal((await user.post(`/api/tasks/${second.id}/dependencies`, { dependsOnTaskId: first.id })).status, 409);
  assert.equal((await user.post(`/api/tasks/${first.id}/dependencies`, { dependsOnTaskId: second.id })).status, 400);

  const thirdDependency = await user.post(`/api/tasks/${third.id}/dependencies`, { dependsOnTaskId: second.id });
  assert.equal(thirdDependency.status, 200);
  assert.equal((await user.post(`/api/tasks/${first.id}/dependencies`, { dependsOnTaskId: third.id })).status, 400);
  assert.equal((await user.get(`/api/tasks/${second.id}/dependencies`)).json[0].dependsOnTask.id, first.id);

  const getBlocked = async (id) => (await user.get(`/api/tasks/${id}`)).json.task.isBlocked;
  const listBlocked = async (id) => (await user.get(`/api/projects/${projectId}/tasks`)).json.find((task) => task.id === id).isBlocked;
  assert.equal(await getBlocked(first.id), false);
  assert.equal(await getBlocked(second.id), true);
  assert.equal(await getBlocked(third.id), true);
  assert.equal(await listBlocked(second.id), true);

  await user.post(`/api/tasks/${first.id}/move`, { columnId: columns.find((column) => column.kind === 'done').id });
  assert.equal(await getBlocked(second.id), false);
  assert.equal(await listBlocked(second.id), false);
  assert.equal(await getBlocked(third.id), true);
  await user.post(`/api/tasks/${second.id}/move`, { columnId: columns.find((column) => column.kind === 'done').id });
  assert.equal(await getBlocked(third.id), false);

  assert.equal((await user.del(`/api/tasks/${third.id}/dependencies/${thirdDependency.json.id}`)).status, 200);
  assert.equal((await user.get(`/api/tasks/${third.id}/dependencies`)).json.length, 0);
  assert.equal((await user.del(`/api/tasks/${third.id}/dependencies/${thirdDependency.json.id}`)).status, 404);
});

test('FR-09: yetki sınırları (izleyici/takım üyesi) ve görev silmede kademeli temizlik', async () => {
  const member = client();
  const viewer = client();
  await member.post('/api/register', { name: 'Üye', email: 'fr09-uye@example.com', password: 'password123' });
  await viewer.post('/api/register', { name: 'İzleyici', email: 'fr09-izleyici@example.com', password: 'password123' });
  await user.post(`/api/projects/${projectId}/members`, { email: 'fr09-uye@example.com', role: 'takim_uyesi' });
  await user.post(`/api/projects/${projectId}/members`, { email: 'fr09-izleyici@example.com', role: 'izleyici' });

  const blocker = (await user.post(`/api/projects/${projectId}/tasks`, { title: 'Engelleyen' })).json;
  const target = (await user.post(`/api/projects/${projectId}/tasks`, { title: 'Hedef görev' })).json;

  const sub = await member.post(`/api/tasks/${target.id}/subtasks`, { title: 'Üye alt görevi' });
  assert.equal(sub.status, 200);
  const dep = await member.post(`/api/tasks/${target.id}/dependencies`, { dependsOnTaskId: blocker.id });
  assert.equal(dep.status, 200);

  assert.equal((await viewer.get(`/api/tasks/${target.id}/subtasks`)).status, 200);
  assert.equal((await viewer.get(`/api/tasks/${target.id}/dependencies`)).status, 200);
  assert.equal((await viewer.post(`/api/tasks/${target.id}/subtasks`, { title: 'İzleyici yazamaz' })).status, 403);
  assert.equal((await viewer.patch(`/api/subtasks/${sub.json.id}`, { isCompleted: true })).status, 403);
  assert.equal((await viewer.del(`/api/subtasks/${sub.json.id}`)).status, 403);
  assert.equal((await viewer.post(`/api/tasks/${blocker.id}/dependencies`, { dependsOnTaskId: target.id })).status, 403);
  assert.equal((await viewer.del(`/api/tasks/${target.id}/dependencies/${dep.json.id}`)).status, 403);

  assert.equal((await user.del(`/api/tasks/${blocker.id}`)).status, 200);
  assert.equal((await user.get(`/api/tasks/${target.id}`)).json.task.isBlocked, false);
  assert.equal((await user.get(`/api/tasks/${target.id}/dependencies`)).json.length, 0);

  assert.equal((await user.del(`/api/tasks/${target.id}`)).status, 200);
  assert.equal(app.db.prepare('SELECT COUNT(*) c FROM subtasks WHERE task_id=?').get(target.id).c, 0);
});
