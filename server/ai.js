// Gemini API tabanlı AI Agent planlayıcı (sıfır dış bağımlılık, yerleşik fetch ile Function Calling).
// GEMINI_API_KEY yalnızca sunucu ortam değişkeninden okunur; istemciye veya koda asla sızdırılmaz.
import * as P from '../shared/parser.js';

export const DEFAULT_GEMINI_MODEL = 'gemini-2.5-flash';
export const MAX_AI_ACTIONS = 25;

export const AI_TOOL_DECLARATIONS = [
  {
    name: 'create_task',
    description: 'Projede yeni bir görev kartı oluşturur; isteğe bağlı olarak alt görevler de ekler.',
    parameters: {
      type: 'OBJECT',
      properties: {
        title: { type: 'STRING', description: 'Görev başlığı (zorunlu, en fazla 200 karakter)' },
        description: { type: 'STRING', description: 'Görev açıklaması (isteğe bağlı)' },
        assigneeHandle: { type: 'STRING', description: 'Atanacak üyenin @ olmadan handle adı (örn. ayse)' },
        priority: { type: 'STRING', enum: ['dusuk', 'orta', 'yuksek', 'acil'], description: 'Öncelik düzeyi' },
        dueDate: { type: 'STRING', description: 'Son tarih YYYY-MM-DD biçiminde' },
        estimateMin: { type: 'INTEGER', description: 'Tahmini süre dakika cinsinden (örn. 2 saat = 120)' },
        tags: { type: 'ARRAY', items: { type: 'STRING' }, description: 'Etiket adları (# olmadan, örn. ["bug", "frontend"])' },
        columnName: { type: 'STRING', description: 'Eklenecek sütun adı (belirtilmezse ilk sütun)' },
        subtasks: { type: 'ARRAY', items: { type: 'STRING' }, description: 'Oluşturulacak alt görev başlıkları' },
      },
      required: ['title'],
    },
  },
  {
    name: 'update_task',
    description: 'Var olan bir görevin alanlarını (başlık, açıklama, atanan, öncelik, son tarih, tahmini süre veya etiketler) günceller.',
    parameters: {
      type: 'OBJECT',
      properties: {
        taskKey: { type: 'STRING', description: 'Görev anahtarı (örn. WEB-1)' },
        title: { type: 'STRING', description: 'Yeni başlık' },
        description: { type: 'STRING', description: 'Yeni açıklama' },
        assigneeHandle: { type: 'STRING', description: 'Yeni atanan handle adı; atamayı kaldırmak için boş dize ""' },
        priority: { type: 'STRING', enum: ['dusuk', 'orta', 'yuksek', 'acil', 'yok'], description: 'Yeni öncelik; önceliği kaldırmak için "yok" yaz' },
        dueDate: { type: 'STRING', description: 'Yeni son tarih YYYY-MM-DD; kaldırmak için ""' },
        estimateMin: { type: 'INTEGER', description: 'Yeni tahmini süre (dakika)' },
        tags: { type: 'ARRAY', items: { type: 'STRING' }, description: 'Tüm etiketleri bu listeyle değiştirir' },
        addTags: { type: 'ARRAY', items: { type: 'STRING' }, description: 'Mevcut etiketlere eklenecek etiketler' },
        removeTags: { type: 'ARRAY', items: { type: 'STRING' }, description: 'Mevcut etiketlerden çıkarılacak etiketler' },
      },
      required: ['taskKey'],
    },
  },
  {
    name: 'move_task',
    description: 'Bir görevi başka bir Kanban sütununa taşır.',
    parameters: {
      type: 'OBJECT',
      properties: {
        taskKey: { type: 'STRING', description: 'Görev anahtarı (örn. WEB-4)' },
        columnName: { type: 'STRING', description: 'Hedef sütun adı (örn. Devam Ediyor, Tamamlandı)' },
      },
      required: ['taskKey', 'columnName'],
    },
  },
  {
    name: 'delete_task',
    description: 'Bir görevi kalıcı olarak siler (yıkıcı işlem; toplu silmelerde her görev için ayrı çağrı yap).',
    parameters: {
      type: 'OBJECT',
      properties: {
        taskKey: { type: 'STRING', description: 'Silinecek görevin anahtarı (örn. WEB-1)' },
      },
      required: ['taskKey'],
    },
  },
  {
    name: 'add_subtask',
    description: 'Var olan bir göreve yeni alt görev ekler.',
    parameters: {
      type: 'OBJECT',
      properties: {
        taskKey: { type: 'STRING', description: 'Görev anahtarı (örn. WEB-1)' },
        title: { type: 'STRING', description: 'Alt görev başlığı' },
      },
      required: ['taskKey', 'title'],
    },
  },
  {
    name: 'toggle_subtask',
    description: 'Var olan bir alt görevi tamamlandı veya tamamlanmadı olarak işaretler.',
    parameters: {
      type: 'OBJECT',
      properties: {
        taskKey: { type: 'STRING', description: 'Görev anahtarı (örn. WEB-1)' },
        subtaskTitle: { type: 'STRING', description: 'Alt görevin başlığı' },
        isCompleted: { type: 'BOOLEAN', description: 'true = tamamlandı, false = açık' },
      },
      required: ['taskKey', 'subtaskTitle', 'isCompleted'],
    },
  },
  {
    name: 'add_comment',
    description: 'Var olan bir göreve yorum ekler (@handle ile bahsetme kullanılabilir).',
    parameters: {
      type: 'OBJECT',
      properties: {
        taskKey: { type: 'STRING', description: 'Görev anahtarı (örn. WEB-1)' },
        body: { type: 'STRING', description: 'Yorum metni' },
      },
      required: ['taskKey', 'body'],
    },
  },
  {
    name: 'add_dependency',
    description: 'Bir görevin başka bir göreve bağımlı olduğunu (beklediğini) tanımlar.',
    parameters: {
      type: 'OBJECT',
      properties: {
        taskKey: { type: 'STRING', description: 'Bağımlı olacak görev anahtarı (örn. WEB-2)' },
        dependsOnTaskKey: { type: 'STRING', description: 'Önce bitmesi gereken görev anahtarı (örn. WEB-1)' },
      },
      required: ['taskKey', 'dependsOnTaskKey'],
    },
  },
  {
    name: 'create_tag',
    description: 'Projede yeni bir etiket tanımlar.',
    parameters: {
      type: 'OBJECT',
      properties: {
        name: { type: 'STRING', description: 'Etiket adı (# olmadan, örn. acil-bakim)' },
        color: { type: 'STRING', description: 'Opsiyonel hex renk kodu (örn. #e5484d)' },
      },
      required: ['name'],
    },
  },
];

export function getAiConfig(env = process.env) {
  const apiKey = String(env.GEMINI_API_KEY || '').trim();
  const model = String(env.GEMINI_MODEL || DEFAULT_GEMINI_MODEL).trim() || DEFAULT_GEMINI_MODEL;
  return { enabled: Boolean(apiKey), apiKey, model };
}

export function buildSystemPrompt(context) {
  const today = context.today || P.localISO(new Date());
  return [
    'Sen Binary 1001 proje yönetim uygulamasının Türkçe yapay zeka ajanısın (AI Agent).',
    'Kullanıcının doğal dildeki isteğini analiz et ve gerekiyorsa verilen araçları (function calls) kullanarak somut bir eylem dizisi üret.',
    'Kurallar:',
    '1. Sadece kullanıcı gerçekten bir değişiklik istiyorsa araç çağır (birden fazla görev etkileniyorsa her görev için ayrı araç çağrısı üret; örneğin "#bug etiketli görevleri sil" denirse eşleşen her görev için ayrı delete_task çağır).',
    '2. Kullanıcı yalnızca bilgi/özet soruyorsa (örn. "gecikmiş görevler neler?"), araç çağırmadan kısa ve net Türkçe metin yanıtı ver.',
    '3. Görev anahtarlarını (taskKey), sütun adlarını (columnName) ve üye handle adlarını (assigneeHandle) mutlaka aşağıdaki güncel proje verisinden birebir al; uydurma.',
    '4. Göreli tarihleri (yarın, cuma, +3 gün vb.) bugünün tarihine göre YYYY-MM-DD biçimine çevir. Bugünün tarihi: ' + today + '.',
    '5. Geri alma (undo) desteği: context.recentActivity dizisi projedeki son aksiyonları en yeniden eskiye (index 0 = en son işlem) sırayla içerir. Kullanıcı "son aksiyonu geri al", "son üç aksiyonu geri al" gibi bir şey isterse recentActivity kayıtlarına bak ve YALNIZCA doğrudan geri alınabilir aksiyonlar için ters araç çağrısı üret:',
    '   - action === "status_changed" (detail.from → detail.to) => move_task({ taskKey, columnName: detail.from })',
    '   - action === "field_changed" (detail.label, detail.from → detail.to) => update_task ile detail.from değerini geri yükle (öncelik "—" ise "yok", atanan "—" ise "", son tarih "—" ise "")',
    '   - action === "task_created" => delete_task({ taskKey })',
    '   - action === "task_deleted" (detail.snapshot varsa) => create_task ile snapshot içindeki title, description, columnName, assigneeHandle, priority, dueDate, estimateMin, tags ve subtasks alanlarını geri oluştur',
    '   - KRİTİK GÜVENLİK KURALI: action değeri time_logged, attachment_added, comment_added, member_added veya template_created olan bir kaydı geri almak için ASLA delete_task ÇAĞIRMA! Bunlar için araç çağırma, yalnızca metin yanıtında bu kayıtların araçla geri alınamayacağını belirt (ve varsa listedeki diğer geri alınabilir görev işlemlerini tersine çevir).',
    '   - Aynı görev için aynı delete_task çağrısını asla iki kez üretme.',
    '   - Kullanıcı aksiyon geçmişini sorarsa ("son neler yapıldı?") recentActivity üzerinden özetle.',
    '6. En fazla ' + MAX_AI_ACTIONS + ' araç çağrısı üret. Değişiklik veya geri alma yaparken ASLA yalnızca metin yazıp ("geri alıyorum:", "taşıyorum:") bırakma — doğrudan gerçek functionCall araç çağrılarını üret (araç çağrısı üretirken ek metin yazmana gerek yok).',
    '7. Yalnızca soru yanıtlıyorsan veya geri alınamayan bir işlem açıklıyorsan kısa, sade Türkçe metin döndür.',
    '',
    'Güncel proje bağlamı (JSON):',
    JSON.stringify(context),
  ].join('\n');
}

export async function callGeminiPlanner({ prompt, context, apiKey, model = DEFAULT_GEMINI_MODEL, fetchImpl = fetch, timeoutMs = 25000 }) {
  if (!apiKey) {
    const err = new Error('AI Agent için sunucuda GEMINI_API_KEY ortam değişkeni tanımlı değil.');
    err.status = 503;
    throw err;
  }

  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;
  const payload = {
    systemInstruction: {
      parts: [{ text: buildSystemPrompt(context) }],
    },
    contents: [
      {
        role: 'user',
        parts: [{ text: prompt }],
      },
    ],
    tools: [{ functionDeclarations: AI_TOOL_DECLARATIONS }],
    toolConfig: { functionCallingConfig: { mode: 'AUTO' } },
    generationConfig: { temperature: 0.1 },
  };

  let res;
  try {
    res = await fetchImpl(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': apiKey,
      },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(timeoutMs),
    });
  } catch (e) {
    const err = new Error(e?.name === 'TimeoutError' ? 'Gemini API zaman aşımına uğradı, tekrar deneyin.' : `Gemini API bağlantı hatası: ${e.message}`);
    err.status = 502;
    throw err;
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const apiMsg = data?.error?.message || `HTTP ${res.status}`;
    const err = new Error(`Gemini API hatası: ${apiMsg}`);
    err.status = res.status === 429 ? 429 : 502;
    throw err;
  }

  const parts = data?.candidates?.[0]?.content?.parts || [];
  const textParts = [];
  const calls = [];
  for (const part of parts) {
    if (typeof part?.text === 'string' && part.text.trim()) textParts.push(part.text.trim());
    if (part?.functionCall?.name) {
      calls.push({
        tool: String(part.functionCall.name),
        args: part.functionCall.args && typeof part.functionCall.args === 'object' ? part.functionCall.args : {},
      });
    }
  }

  return {
    model,
    reply: textParts.join('\n').trim(),
    calls: calls.slice(0, MAX_AI_ACTIONS),
  };
}

/**
 * Gemini'den gelen ham tool çağrılarını canlı proje verisi ve kullanıcı yetkileriyle doğrular,
 * kullanıcıya gösterilecek güvenli önizleme listesine dönüştürür.
 */
export function resolvePlannedActions({ calls, tasks, columns, members, canWrite, canDeleteAny, userId }) {
  const byKey = new Map(tasks.map((t) => [t.key.toUpperCase(), t]));
  const findTask = (key) => byKey.get(String(key || '').trim().toUpperCase()) || null;
  const findColumn = (name) => {
    const n = P.norm(String(name || '').trim());
    if (!n) return null;
    return columns.find((c) => P.norm(c.name) === n) || columns.find((c) => P.norm(c.name).includes(n)) || null;
  };
  const findMember = (handle) => {
    const h = P.norm(String(handle || '').trim().replace(/^@/, ''));
    if (!h) return null;
    return members.find((m) => P.norm(m.handle) === h || P.norm(m.name) === h) || null;
  };

  const seenDeletes = new Set();
  return (calls || []).slice(0, MAX_AI_ACTIONS).reduce((acc, raw) => {
    const tool = String(raw?.tool || '');
    const args = raw?.args && typeof raw.args === 'object' ? { ...raw.args } : {};
    if (tool === 'delete_task') {
      const k = String(args.taskKey || '').trim().toUpperCase();
      if (k && seenDeletes.has(k)) return acc;
      if (k) seenDeletes.add(k);
    }
    acc.push((() => {
      const out = { tool, args, summary: '', danger: false, allowed: true, reason: null };

    if (tool === 'create_task') {
      const title = String(args.title || '').trim();
      if (!canWrite) return { ...out, allowed: false, reason: 'Görev oluşturma yetkiniz yok (İzleyici)', summary: `Yeni görev: ${title || '(başlıksız)'}` };
      if (!title) return { ...out, allowed: false, reason: 'Görev başlığı eksik', summary: 'Yeni görev (başlıksız)' };
      const bits = [`Yeni görev oluştur: “${title}”`];
      if (args.assigneeHandle) {
        const m = findMember(args.assigneeHandle);
        if (!m) return { ...out, allowed: false, reason: `Üye bulunamadı: @${args.assigneeHandle}`, summary: bits[0] };
        args.assigneeHandle = m.handle;
        bits.push(`@${m.handle}`);
      }
      if (args.priority) {
        if (!P.PRIORITIES.includes(args.priority)) return { ...out, allowed: false, reason: `Geçersiz öncelik: ${args.priority}`, summary: bits[0] };
        bits.push(P.PRIORITY_LABEL[args.priority]);
      }
      if (args.columnName) {
        const col = findColumn(args.columnName);
        if (!col) return { ...out, allowed: false, reason: `Sütun bulunamadı: ${args.columnName}`, summary: bits[0] };
        args.columnName = col.name;
        bits.push(`sütun: ${col.name}`);
      }
      if (Array.isArray(args.tags) && args.tags.length) bits.push(args.tags.map((t) => '#' + String(t).replace(/^#/, '')).join(' '));
      if (Array.isArray(args.subtasks) && args.subtasks.length) bits.push(`${args.subtasks.length} alt görev`);
      return { ...out, args, summary: bits.join(' · ') };
    }

    if (tool === 'delete_task') {
      out.danger = true;
      const t = findTask(args.taskKey);
      if (!t) return { ...out, allowed: false, reason: `Görev bulunamadı: ${args.taskKey || '?'}`, summary: `Sil: ${args.taskKey || '?'}` };
      args.taskKey = t.key;
      const canDel = canDeleteAny || (canWrite && t.creator?.id === userId);
      if (!canDel) return { ...out, args, allowed: false, reason: 'Bu görevi silme yetkiniz yok', summary: `${t.key} (${t.title}) görevini sil` };
      return { ...out, args, summary: `${t.key} (“${t.title}”) görevini sil` };
    }

    if (tool === 'move_task') {
      const t = findTask(args.taskKey);
      const col = findColumn(args.columnName);
      if (!canWrite) return { ...out, allowed: false, reason: 'Görev taşıma yetkiniz yok (İzleyici)', summary: `${args.taskKey || '?'} → ${args.columnName || '?'}` };
      if (!t) return { ...out, allowed: false, reason: `Görev bulunamadı: ${args.taskKey || '?'}`, summary: `Taşı: ${args.taskKey || '?'}` };
      if (!col) return { ...out, allowed: false, reason: `Sütun bulunamadı: ${args.columnName || '?'}`, summary: `${t.key} → ${args.columnName || '?'}` };
      args.taskKey = t.key;
      args.columnName = col.name;
      return { ...out, args, summary: `${t.key} (“${t.title}”) → ${col.name}` };
    }

    if (tool === 'update_task') {
      const t = findTask(args.taskKey);
      if (!canWrite) return { ...out, allowed: false, reason: 'Görev düzenleme yetkiniz yok (İzleyici)', summary: `${args.taskKey || '?'} güncelle` };
      if (!t) return { ...out, allowed: false, reason: `Görev bulunamadı: ${args.taskKey || '?'}`, summary: `Güncelle: ${args.taskKey || '?'}` };
      args.taskKey = t.key;
      const changes = [];
      if (args.title) changes.push(`başlık: “${args.title}”`);
      if (args.description !== undefined) changes.push('açıklama');
      if (args.assigneeHandle !== undefined) {
        if (args.assigneeHandle === '' || args.assigneeHandle === null) {
          args.assigneeHandle = '';
          changes.push('atamayı kaldır');
        } else {
          const m = findMember(args.assigneeHandle);
          if (!m) return { ...out, args, allowed: false, reason: `Üye bulunamadı: @${args.assigneeHandle}`, summary: `${t.key} güncelle` };
          args.assigneeHandle = m.handle;
          changes.push(`atanan: @${m.handle}`);
        }
      }
      if (args.priority !== undefined) {
        if (args.priority === 'yok' || args.priority === '' || args.priority === null) {
          args.priority = '';
          changes.push('öncelik: kaldır');
        } else if (P.PRIORITIES.includes(args.priority)) {
          changes.push(`öncelik: ${P.PRIORITY_LABEL[args.priority]}`);
        } else {
          return { ...out, args, allowed: false, reason: `Geçersiz öncelik: ${args.priority}`, summary: `${t.key} güncelle` };
        }
      }
      if (args.dueDate !== undefined) changes.push(`son tarih: ${args.dueDate || 'kaldır'}`);
      if (args.estimateMin !== undefined) changes.push(`tahmin: ${P.formatEstimate(args.estimateMin)}`);
      if (Array.isArray(args.tags)) changes.push(`etiketler: ${args.tags.map((x) => '#' + x.replace(/^#/, '')).join(' ') || 'temizle'}`);
      if (Array.isArray(args.addTags) && args.addTags.length) changes.push(`+${args.addTags.map((x) => '#' + x.replace(/^#/, '')).join(' ')}`);
      if (Array.isArray(args.removeTags) && args.removeTags.length) changes.push(`-${args.removeTags.map((x) => '#' + x.replace(/^#/, '')).join(' ')}`);
      if (!changes.length) return { ...out, args, allowed: false, reason: 'Güncellenecek alan belirtilmedi', summary: `${t.key} güncelle` };
      return { ...out, args, summary: `${t.key} (“${t.title}”) güncelle: ${changes.join(', ')}` };
    }

    if (tool === 'add_subtask') {
      const t = findTask(args.taskKey);
      const title = String(args.title || '').trim();
      if (!canWrite) return { ...out, allowed: false, reason: 'Alt görev ekleme yetkiniz yok', summary: `${args.taskKey || '?'} alt görev` };
      if (!t) return { ...out, allowed: false, reason: `Görev bulunamadı: ${args.taskKey || '?'}`, summary: `Alt görev ekle` };
      if (!title) return { ...out, allowed: false, reason: 'Alt görev başlığı eksik', summary: `${t.key} alt görev` };
      args.taskKey = t.key;
      args.title = title;
      return { ...out, args, summary: `${t.key} altına alt görev ekle: “${title}”` };
    }

    if (tool === 'toggle_subtask') {
      const t = findTask(args.taskKey);
      const title = String(args.subtaskTitle || '').trim();
      if (!canWrite) return { ...out, allowed: false, reason: 'Alt görev güncelleme yetkiniz yok', summary: `${args.taskKey || '?'} alt görev` };
      if (!t) return { ...out, allowed: false, reason: `Görev bulunamadı: ${args.taskKey || '?'}`, summary: `Alt görev işaretle` };
      if (!title) return { ...out, allowed: false, reason: 'Alt görev başlığı eksik', summary: `${t.key} alt görev` };
      args.taskKey = t.key;
      args.subtaskTitle = title;
      args.isCompleted = Boolean(args.isCompleted);
      return { ...out, args, summary: `${t.key} alt görevini ${args.isCompleted ? 'tamamlandı' : 'açık'} yap: “${title}”` };
    }

    if (tool === 'add_comment') {
      const t = findTask(args.taskKey);
      const body = String(args.body || '').trim();
      if (!canWrite) return { ...out, allowed: false, reason: 'Yorum ekleme yetkiniz yok (İzleyici)', summary: `${args.taskKey || '?'} yorum` };
      if (!t) return { ...out, allowed: false, reason: `Görev bulunamadı: ${args.taskKey || '?'}`, summary: `Yorum ekle` };
      if (!body) return { ...out, allowed: false, reason: 'Yorum metni boş', summary: `${t.key} yorum` };
      args.taskKey = t.key;
      args.body = body;
      return { ...out, args, summary: `${t.key} görevine yorum ekle: “${body.slice(0, 70)}${body.length > 70 ? '…' : ''}”` };
    }

    if (tool === 'add_dependency') {
      const t = findTask(args.taskKey);
      const dep = findTask(args.dependsOnTaskKey);
      if (!canWrite) return { ...out, allowed: false, reason: 'Bağımlılık ekleme yetkiniz yok', summary: `Bağımlılık ekle` };
      if (!t || !dep) return { ...out, allowed: false, reason: 'Görevlerden biri bulunamadı', summary: `${args.taskKey || '?'} → ${args.dependsOnTaskKey || '?'}` };
      if (t.id === dep.id) return { ...out, allowed: false, reason: 'Bir görev kendisine bağımlı olamaz', summary: `${t.key} bağımlılık` };
      args.taskKey = t.key;
      args.dependsOnTaskKey = dep.key;
      return { ...out, args, summary: `${t.key} görevini ${dep.key} görevine bağımlı yap` };
    }

    if (tool === 'create_tag') {
      const name = String(args.name || '').trim().replace(/^#/, '');
      if (!canWrite) return { ...out, allowed: false, reason: 'Etiket oluşturma yetkiniz yok', summary: `#${name} etiketi` };
      if (!name) return { ...out, allowed: false, reason: 'Etiket adı eksik', summary: 'Yeni etiket' };
      args.name = name;
      return { ...out, args, summary: `Yeni etiket oluştur: #${name}` };
    }

    return { ...out, allowed: false, reason: `Desteklenmeyen araç: ${tool}`, summary: tool || 'Bilinmeyen araç' };
    })());
    return acc;
  }, []);
}
