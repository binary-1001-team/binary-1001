// Demo görev komutları. Tarihler "bugün"e göre hesaplanır; böylece demo hangi gün çalıştırılırsa
// çalıştırılsın gecikmiş görev rozeti de görünür (yılsız ^GG.AA kuralı yılbaşına yakın aylarda
// gelecek yıla yuvarlanıyordu).
import { addDays, localISO } from '../shared/parser.js';

export function demoCommands(today = localISO(new Date())) {
  const yesterday = addDays(today, -1);
  return [
    'Login sayfası mobilde çöküyor @ayse #bug #frontend !yuksek ^yarin ~4s',
    'Haftalık sprint sunumu @mehmet ^cuma !orta ~2s',
    'API dokümantasyonunu güncelle #backend !dusuk',
    `Ödeme ekranı hata veriyor @ayse #bug !acil ^${yesterday} ~6s`, // dün: gecikmiş
    'Ana sayfa tasarımı @mehmet #frontend !orta ^+5 ~8s',
    'Veritabanı yedekleme betiği #backend @ayse !yuksek ^+2 ~3s',
  ];
}
