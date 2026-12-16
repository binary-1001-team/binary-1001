import test from 'node:test';
import assert from 'node:assert/strict';
import { canShowQuickTask, needsSessionCheck } from '../shared/ui-rules.js';
import { demoCommands } from '../scripts/demo-data.js';
import { parseCommand, addDays } from '../shared/parser.js';

const member = { id: 2, isAdmin: false };
const admin = { id: 1, isAdmin: true };

test('FR-03: İzleyici açık projede ⚡ Hızlı görev düğmesini görmez', () => {
  assert.equal(canShowQuickTask({ me: member, proj: { can: { writeTask: false } }, projects: [] }), false);
  assert.equal(canShowQuickTask({ me: member, proj: { can: { writeTask: true } }, projects: [] }), true);
});

test('FR-03: ana sayfada yalnızca İzleyici olan kullanıcıya düğme gizlenir, diğerlerine görünür', () => {
  const onlyViewer = [{ id: 1, role: 'izleyici' }, { id: 2, role: 'izleyici' }];
  assert.equal(canShowQuickTask({ me: member, proj: null, projects: onlyViewer }), false);
  assert.equal(canShowQuickTask({ me: member, proj: null, projects: [...onlyViewer, { id: 3, role: 'takim_uyesi' }] }), true);
  assert.equal(canShowQuickTask({ me: member, proj: null, projects: [] }), false);
  assert.equal(canShowQuickTask({ me: admin, proj: null, projects: [] }), true);
  assert.equal(canShowQuickTask({ me: null, proj: null, projects: [] }), false);
});

test('FR-01: çıkıştan sonra GET /api/me yeniden sorulmaz', () => {
  assert.equal(needsSessionCheck({ me: null, anon: false }), true, 'sayfa ilk açıldığında oturum sorulur');
  assert.equal(needsSessionCheck({ me: null, anon: true }), false, 'çıkış/süre dolması sonrası gereksiz 401 isteği yok');
  assert.equal(needsSessionCheck({ me: { id: 1 }, anon: false }), false);
});

test('demo-seed: gecikmiş görev hangi gün çalıştırılırsa çalıştırılsın dünün tarihini taşır', () => {
  for (const today of ['2026-12-15', '2026-01-01', '2028-03-01', '2026-10-02']) {
    const overdue = demoCommands(today).map((c) => parseCommand(c, { today })).filter((c) => c.dueDate && c.dueDate < today);
    assert.equal(overdue.length, 1, `${today}: tam bir gecikmiş görev beklenir`);
    assert.equal(overdue[0].dueDate, addDays(today, -1), `${today}: son tarih dün olmalı`);
    assert.equal(overdue[0].errors.length, 0);
  }
});
