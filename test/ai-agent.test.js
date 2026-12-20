// AI Agent (Gemini Function Calling: /api/ai/status, /ai/plan, /ai/execute) testleri.
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from '../server/app.js';
import { callGeminiPlanner, AI_TOOL_DECLARATIONS } from '../server/ai.js';

let app;
let base;
let noKeyApp;
let noKeyBase;

function client(baseUrl) {
  let sid = '';
  return async (method, url, body) => {
    const res = await fetch(baseUrl + url, {
      method,
      headers: { 'Content-Type': 'application/json', ...(sid ? { Cookie: `sid=${sid}` } : {}) },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const set = res.headers.get('set-cookie');
    if (set) sid = set.match(/sid=([^;]*)/)[1];
    return { status: res.status, json: await res.json().catch(() => ({})) };
  };
}

// Deterministik sahte Gemini planlayıcı (ağ çağrısı yapmadan uçtan uca araç zincirini test eder)
async function mockAiPlanner({ prompt, context }) {
  const q = prompt.toLowerCase();
  if (q.includes('bug') && q.includes('sil')) {
    const bugTasks = context.tasks.filter((t) => t.tags.includes('bug'));
    return {
      model: 'gemini-2.5-flash',
      reply: `Projede #bug etiketine sahip ${bugTasks.length} görev bulundu.`,
      calls: bugTasks.map((t) => ({ tool: 'delete_task', args: { taskKey: t.key } })),
    };
  }
  if (q.includes('çoklu iş akışı')) {
    return {
      model: 'gemini-2.5-flash',
      reply: 'Yeni görev oluşturulup mevcut görev taşınacak ve güncellenecek.',
      calls: [
        {
          tool: 'create_task',
          args: {
            title: 'AI tarafından açılan görev',
            assigneeHandle: 'ayse',
            priority: 'acil',
            tags: ['backend', 'ai'],
            subtasks: ['API tasarımı', 'Birim testleri'],
          },
        },
        {
          tool: 'update_task',
          args: { taskKey: context.tasks[0].key, priority: 'yuksek', addTags: ['oncelikli'] },
        },
        {
          tool: 'move_task',
          args: { taskKey: context.tasks[0].key, columnName: 'Devam Ediyor' },
        },
        {
          tool: 'add_comment',
          args: { taskKey: context.tasks[0].key, body: 'AI Agent tarafından incelendi @ayse' },
        },
      ],
    };
  }
  return {
    model: 'gemini-2.5-flash',
    reply: `Projede toplam ${context.tasks.length} görev bulunuyor.`,
    calls: [],
  };
}

let pid;
let admin;
let ayse;
let veli;

before(async () => {
  app = createApp({ dbPath: ':memory:', aiPlanner: mockAiPlanner });
  await new Promise((r) => app.server.listen(0, '127.0.0.1', r));
  base = `http://127.0.0.1:${app.server.address().port}`;

  admin = client(base);
  ayse = client(base);
  veli = client(base);

  await admin('POST', '/api/register', { name: 'Yönetici', email: 'admin@ai.test', password: 'password123' });
  await ayse('POST', '/api/register', { name: 'Ayşe Demir', email: 'ayse@ai.test', password: 'password123' });
  await veli('POST', '/api/register', { name: 'Veli Can', email: 'veli@ai.test', password: 'password123' });

  pid = (await admin('POST', '/api/projects', { name: 'AI Test Projesi', code: 'AIT' })).json.id;
  await admin('POST', `/api/projects/${pid}/members`, { email: 'ayse@ai.test', role: 'takim_uyesi' });
  await admin('POST', `/api/projects/${pid}/members`, { email: 'veli@ai.test', role: 'izleyici' });

  // 3 başlangıç görevi: 2'si #bug etiketli, 1'i #docs
  await admin('POST', `/api/projects/${pid}/tasks`, { title: 'Giriş hatası', tags: ['bug', 'frontend'], priority: 'yuksek' });
  await admin('POST', `/api/projects/${pid}/tasks`, { title: 'Ödeme çökmesi', tags: ['bug'], priority: 'acil' });
  await admin('POST', `/api/projects/${pid}/tasks`, { title: 'Kullanım kılavuzu', tags: ['docs'], priority: 'dusuk' });

  // GEMINI_API_KEY olmayan sunucu testi için ayrı örnek
  const savedKey = process.env.GEMINI_API_KEY;
  delete process.env.GEMINI_API_KEY;
  noKeyApp = createApp({ dbPath: ':memory:' });
  await new Promise((r) => noKeyApp.server.listen(0, '127.0.0.1', r));
  noKeyBase = `http://127.0.0.1:${noKeyApp.server.address().port}`;
  if (savedKey !== undefined) process.env.GEMINI_API_KEY = savedKey;
});

after(async () => {
  await app.close();
  await noKeyApp.close();
});

test('GET /api/ai/status oturum gerektirir ve durumu döner', async () => {
  const anon = await fetch(`${base}/api/ai/status`);
  assert.equal(anon.status, 401);

  const st = await admin('GET', '/api/ai/status');
  assert.equal(st.status, 200);
  assert.equal(st.json.enabled, true);
  assert.equal(typeof st.json.model, 'string');
});

test('GEMINI_API_KEY tanımlı değilken /ai/plan 503 ile güvenli uyarı döner', async () => {
  const savedKey = process.env.GEMINI_API_KEY;
  delete process.env.GEMINI_API_KEY;
  try {
    const c = client(noKeyBase);
    await c('POST', '/api/register', { name: 'Test', email: 'nk@ai.test', password: 'password123' });
    const p = (await c('POST', '/api/projects', { name: 'NoKey', code: 'NK' })).json;
    const st = await c('GET', '/api/ai/status');
    assert.equal(st.json.enabled, false);
    const plan = await c('POST', `/api/projects/${p.id}/ai/plan`, { prompt: 'görevleri özetle' });
    assert.equal(plan.status, 503);
    assert.match(plan.json.error, /GEMINI_API_KEY/);
  } finally {
    if (savedKey !== undefined) process.env.GEMINI_API_KEY = savedKey;
  }
});

test('AI Agent: "bug etiketi olan taskları sil" planlanır ve onay sonrası yalnızca bug görevlerini siler', async () => {
  const planRes = await admin('POST', `/api/projects/${pid}/ai/plan`, { prompt: 'bug etiketi olan taskları sil' });
  assert.equal(planRes.status, 200);
  assert.equal(planRes.json.hasDanger, true);
  assert.equal(planRes.json.actions.length, 2);
  assert.ok(planRes.json.actions.every((a) => a.tool === 'delete_task' && a.danger && a.allowed));

  // Planlama aşamasında henüz hiçbir şey silinmemeli
  assert.equal((await admin('GET', `/api/projects/${pid}/tasks`)).json.length, 3);

  // Kullanıcı onaylayıp çalıştırınca 2 bug görevi silinmeli, #docs görevi kalmalı
  const execRes = await admin('POST', `/api/projects/${pid}/ai/execute`, {
    actions: planRes.json.actions.map(({ tool, args }) => ({ tool, args })),
  });
  assert.equal(execRes.status, 200);
  assert.equal(execRes.json.executed, 2);
  assert.equal(execRes.json.failed, 0);

  const remaining = (await admin('GET', `/api/projects/${pid}/tasks`)).json;
  assert.equal(remaining.length, 1);
  assert.equal(remaining[0].title, 'Kullanım kılavuzu');
});

test('AI Agent: çoklu araç zinciri (create_task + subtasks, update_task, move_task, add_comment)', async () => {
  const planRes = await admin('POST', `/api/projects/${pid}/ai/plan`, { prompt: 'çoklu iş akışı çalıştır' });
  assert.equal(planRes.status, 200);
  assert.equal(planRes.json.actions.length, 4);
  assert.ok(planRes.json.actions.every((a) => a.allowed));

  const execRes = await admin('POST', `/api/projects/${pid}/ai/execute`, {
    actions: planRes.json.actions.map(({ tool, args }) => ({ tool, args })),
  });
  assert.equal(execRes.status, 200);
  assert.equal(execRes.json.executed, 4);
  assert.equal(execRes.json.failed, 0);

  const tasks = (await admin('GET', `/api/projects/${pid}/tasks`)).json;
  assert.equal(tasks.length, 2);

  const created = tasks.find((t) => t.title === 'AI tarafından açılan görev');
  assert.ok(created);
  assert.equal(created.priority, 'acil');
  assert.equal(created.assignee.handle, 'ayse');
  assert.equal(created.subtaskTotal, 2);

  const updated = tasks.find((t) => t.title === 'Kullanım kılavuzu');
  assert.equal(updated.priority, 'yuksek');
  assert.equal(updated.column.name, 'Devam Ediyor');
  assert.ok(updated.tags.some((g) => g.name === 'oncelikli'));

  const detail = (await admin('GET', `/api/tasks/${updated.id}`)).json;
  assert.ok(detail.comments.some((cm) => cm.body.includes('AI Agent tarafından incelendi')));
});

test('AI Agent yetki koruması: İzleyici ve Takım Üyesi başkasının görevini AI üzerinden silemez', async () => {
  // Yeni bir #bug görevi Yönetici tarafından açılır
  const bug = (await admin('POST', `/api/projects/${pid}/tasks`, { title: 'Yönetici bug görevi', tags: ['bug'] })).json;

  // İzleyici soru sorabilir (salt okunur)
  const viewerAsk = await veli('POST', `/api/projects/${pid}/ai/plan`, { prompt: 'kaç görev var?' });
  assert.equal(viewerAsk.status, 200);
  assert.equal(viewerAsk.json.actions.length, 0);
  assert.match(viewerAsk.json.reply, /toplam/);

  // İzleyici silme isterse plan aşamasında engellenir, execute aşamasında da reddedilir
  const viewerPlan = await veli('POST', `/api/projects/${pid}/ai/plan`, { prompt: 'bug görevlerini sil' });
  assert.equal(viewerPlan.status, 200);
  assert.ok(viewerPlan.json.actions.every((a) => a.allowed === false));
  const viewerExec = await veli('POST', `/api/projects/${pid}/ai/execute`, {
    actions: [{ tool: 'delete_task', args: { taskKey: bug.key } }],
  });
  assert.equal(viewerExec.json.executed, 0);
  assert.equal(viewerExec.json.failed, 1);

  // Takım Üyesi de Yönetici'nin açtığı görevi silemez
  const memberPlan = await ayse('POST', `/api/projects/${pid}/ai/plan`, { prompt: 'bug görevlerini sil' });
  assert.equal(memberPlan.json.actions[0].allowed, false);
  const memberExec = await ayse('POST', `/api/projects/${pid}/ai/execute`, {
    actions: [{ tool: 'delete_task', args: { taskKey: bug.key } }],
  });
  assert.equal(memberExec.json.executed, 0);
  assert.equal(memberExec.json.failed, 1);

  // Görev hâlâ yerindedir
  const check = await admin('GET', `/api/tasks/${bug.id}`);
  assert.equal(check.status, 200);
});

test('callGeminiPlanner: x-goog-api-key başlığını kullanır ve çoklu functionCall çıktısını ayrıştırır', async () => {
  let capturedUrl = '';
  let capturedHeaders = {};
  const fakeFetch = async (url, opts) => {
    capturedUrl = url;
    capturedHeaders = opts.headers;
    return {
      ok: true,
      status: 200,
      json: async () => ({
        candidates: [
          {
            content: {
              parts: [
                { text: '2 bug görevini silmek için plan hazırladım.' },
                { functionCall: { name: 'delete_task', args: { taskKey: 'AIT-1' } } },
                { functionCall: { name: 'delete_task', args: { taskKey: 'AIT-2' } } },
              ],
            },
          },
        ],
      }),
    };
  };

  const out = await callGeminiPlanner({
    prompt: 'bug görevlerini sil',
    context: { today: '2026-12-20', tasks: [] },
    apiKey: 'fake-key-for-unit-test',
    model: 'gemini-2.5-flash',
    fetchImpl: fakeFetch,
  });

  assert.ok(!capturedUrl.includes('fake-key-for-unit-test'), 'API anahtarı URL query içine konmamalı');
  assert.equal(capturedHeaders['x-goog-api-key'], 'fake-key-for-unit-test');
  assert.equal(out.reply, '2 bug görevini silmek için plan hazırladım.');
  assert.equal(out.calls.length, 2);
  assert.deepEqual(out.calls[0], { tool: 'delete_task', args: { taskKey: 'AIT-1' } });
});

test('AI_TOOL_DECLARATIONS: Gemini şemasında boş enum değeri bulunmaz', () => {
  for (const decl of AI_TOOL_DECLARATIONS) {
    for (const [propName, prop] of Object.entries(decl.parameters?.properties || {})) {
      if (Array.isArray(prop.enum)) {
        assert.ok(prop.enum.length > 0, `${decl.name}.${propName} enum boş olmamalı`);
        for (const v of prop.enum) {
          assert.equal(typeof v, 'string');
          assert.ok(v.trim().length > 0, `${decl.name}.${propName} enum içinde boş dize olmamalı`);
        }
      }
    }
  }
});

test('AI Agent: recentActivity geçmişi ve silinen görev snapshot bilgisi planlayıcıya iletilir (undo desteği)', async () => {
  let seenActivity = null;
  const undoApp = createApp({
    dbPath: ':memory:',
    aiPlanner: async ({ context }) => {
      seenActivity = context.recentActivity;
      const calls = [];
      for (const act of context.recentActivity.slice(0, 2)) {
        if (act.action === 'task_deleted' && act.detail?.snapshot) {
          calls.push({ tool: 'create_task', args: act.detail.snapshot });
        } else if (act.action === 'status_changed' && act.detail?.from) {
          calls.push({ tool: 'move_task', args: { taskKey: act.taskKey, columnName: act.detail.from } });
        }
      }
      return { model: 'gemini-2.5-flash', reply: 'Son 2 aksiyon geri alınacak.', calls };
    },
  });
  await new Promise((r) => undoApp.server.listen(0, '127.0.0.1', r));
  const undoBase = `http://127.0.0.1:${undoApp.server.address().port}`;
  try {
    const c = client(undoBase);
    await c('POST', '/api/register', { name: 'Yönetici', email: 'undo@ai.test', password: 'password123' });
    const p = (await c('POST', '/api/projects', { name: 'Undo Projesi', code: 'UND' })).json;
    const meta = (await c('GET', `/api/projects/${p.id}`)).json;
    const t1 = (await c('POST', `/api/projects/${p.id}/tasks`, { title: 'Taşınan görev', priority: 'orta' })).json;
    const t2 = (await c('POST', `/api/projects/${p.id}/tasks`, { title: 'Silinen görev', tags: ['bug'], priority: 'acil' })).json;
    await c('POST', `/api/tasks/${t1.id}/move`, { columnId: meta.columns[1].id }); // Devam Ediyor
    await c('DELETE', `/api/tasks/${t2.id}`);

    const plan = await c('POST', `/api/projects/${p.id}/ai/plan`, { prompt: 'son iki aksiyonu geri al' });
    assert.equal(plan.status, 200);
    assert.ok(Array.isArray(seenActivity) && seenActivity.length >= 2);
    assert.equal(seenActivity[0].action, 'task_deleted');
    assert.equal(seenActivity[0].detail.snapshot.title, 'Silinen görev');
    assert.deepEqual(seenActivity[0].detail.snapshot.tags, ['bug']);
    assert.equal(seenActivity[1].action, 'status_changed');
    assert.equal(seenActivity[1].detail.from, 'Yapılacak');

    const exec = await c('POST', `/api/projects/${p.id}/ai/execute`, {
      actions: plan.json.actions.map(({ tool, args }) => ({ tool, args })),
    });
    assert.equal(exec.json.executed, 2);
    assert.equal(exec.json.failed, 0);

    const tasksAfter = (await c('GET', `/api/projects/${p.id}/tasks`)).json;
    assert.equal(tasksAfter.find((x) => x.id === t1.id).column.name, 'Yapılacak');
    const restored = tasksAfter.find((x) => x.title === 'Silinen görev');
    assert.ok(restored, 'silinen görev snapshot ile geri oluşturulmalı');
    assert.equal(restored.priority, 'acil');
    assert.ok(restored.tags.some((g) => g.name === 'bug'));
  } finally {
    await undoApp.close();
  }
});
