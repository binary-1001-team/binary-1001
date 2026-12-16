// Arayüz kuralları — tarayıcıda (public/app.js) ve testlerde ortak kullanılan saf fonksiyonlar.

/**
 * Üst çubuktaki "⚡ Hızlı görev" düğmesi görünsün mü? (FR-03)
 * - Bir proje açıksa: o projedeki yetkiye bakılır (İzleyici görev oluşturamaz).
 * - Proje açık değilse (ana sayfa, proje listesi): yönetici ya da en az bir projede
 *   İzleyici dışında rolü olan kullanıcı görev oluşturabilir.
 */
export function canShowQuickTask({ me, proj, projects } = {}) {
  if (!me) return false;
  if (proj) return !!proj.can?.writeTask;
  if (me.isAdmin) return true;
  return (projects || []).some((p) => p.role !== 'izleyici');
}

/**
 * Oturum denetimi (GET /api/me) gerekli mi? (FR-01)
 * Çıkış yapılmış ya da oturumu süresi dolmuş biliniyorsa sunucuya yeniden sormak
 * gereksiz bir 401 isteği üretir.
 */
export function needsSessionCheck({ me, anon } = {}) {
  return !me && !anon;
}
