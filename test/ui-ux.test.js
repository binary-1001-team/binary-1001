// SCRUM-64: arayüz iyileştirmeleri için basit regresyon kontrolleri (tarayıcı gerektirmez).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (f) => readFileSync(new URL('../public/' + f, import.meta.url), 'utf8');
const js = ['app.js', 'phase2.js'].map(read).join('\n');
const css = read('style.css');

test('SCRUM-64: tarayıcının confirm() kutusu kullanılmıyor, uygulamanın onay penceresi var', () => {
  assert.equal(/(^|[^\w.])confirm\(\s*[`'"]/m.test(js), false, 'public/*.js içinde confirm( çağrısı kalmamalı');
  assert.match(js, /function confirmDialog\(/);
  assert.match(js, /role: 'alertdialog'/);
});

test('SCRUM-64: sayfa dar ekranda taşmasın diye sabit min-width yok, 1024/768 px kuralları var', () => {
  assert.equal(/body\s*\{[^}]*min-width:\s*1100px/.test(css), false);
  assert.match(css, /@media \(max-width: 1024px\)/);
  assert.match(css, /@media \(max-width: 768px\)/);
});

test('SCRUM-64: görev penceresinin üst satırı kaydırırken sabit', () => {
  assert.match(css, /\.task-modal \.modal-top \{ position: sticky; top: 0;/);
});
