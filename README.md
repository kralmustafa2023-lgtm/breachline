# BREACHLINE v5.2.0 — 5v5 Taktik FPS (Android & Windows PC)

**[Resmi 3D Web Sitesi](https://breachline-online-23nzxgq42a-nw.a.run.app/)** · **[Vercel](https://relay-lime-psi.vercel.app/)** · **[GitHub Pages](https://kralmustafa2023-lgtm.github.io/breachline/)** · **[v5.2.0 Sürüm Notları](https://github.com/kralmustafa2023-lgtm/breachline/releases/tag/v5.2.0)**

Gerçek zamanlı çevrimiçi oda sistemine, çapraz platform Android + Windows PC desteğine, etkileşimli 3D cephaneliğe ve yenilenen PUBG kalitesinde ışıklandırmaya sahip taktik FPS oyunu.

## Öne Çıkanlar (v5.2.0)
- **PUBG Kalitesinde Işıklandırma:** Tüm haritalarda `ACES` ton eşleme, gökyüzü kaynaklı ambient ve IBL yansımaları, karşı açıdan gökyüzü dolgu ışığı (bounce light), HDR glow, atmosferik sis ve dengeli renk/kontrast profili.
- **AQUA CQB (Havuz) Haritası FPS İyileştirmesi:** Optimize su shaderı (`depth_draw_opaque`, `cull_back`, daha az trig işlemi), opak gökyüzü yansımalı dış camlar, aktif occlusion culling (`use_occlusion_culling = true`) ve güvenli yüzey culling.
- **Anlık Donma / Takılma Düzeltmeleri:** Silah/eklenti/bomba/VFX ön yükleme, `bot_sync` paket başına en fazla 2 yeni bot oluşturma, `BuyMenu` içinde önbellekli `StyleBoxFlat`, 20 Hz aim-assist raycast throttling ve bot step-up fizik önbelleklemesi.
- **Market Fiyat & Ekonomi Düzeltmesi:** Çevrimiçi TDM odalarının yerel modu kalıcı olarak değiştirmesi engellendi; Bomba İmha ve TDM modlarında tüm eşyalar gerçek fiyatlarıyla satılır (TDM başlangıç `$5,000`, yeniden doğma minimum `$2,200`, öldürme ödülleri aktif) ve uyumsuz eklentiler (`WeaponDB.is_attachment_allowed`) engellenir.
- **Çapraz Platform Çevrimiçi Oda Sistemi (1v1 / 2v2 / 5v5 VS):** Android ve Windows bilgisayarlardan 6 haneli oda koduyla aynı maça katıl (`wss://breachline-online-23nzxgq42a-nw.a.run.app/ws`).

## Dizin Yapısı
- `/` (kök dizin, `main` dalı) — Etkileşimli Three.js 3D resmi web sitesi (`index.html`, `styles.css`, `app.js`, `viewer3d.js`, `images/`, `models/`, `version.json`)
- `downloads` dalı — Doğrudan APK (`94.0 MB`), Windows ZIP (`80.6 MB`) ve GDScript yama paketi (`159.9 KB`) dağıtım dalı
- `relay-server` dalı (`relay/`) — Google Cloud Run WebSocket oda sunucusu (`server.js` + `package.json`)

## Kurulum
### Android 8.0+ (arm64-v8a)
1. [BREACHLINE_v5.2.0.apk](https://raw.githubusercontent.com/kralmustafa2023-lgtm/breachline/downloads/BREACHLINE_v5.2.0.apk) (`94.0 MB`) dosyasını indir.
2. **Önemli Not:** `v5.2.0` APK'sı yeni sürüm imza anahtarıyla imzalandığı için cihazında `v5.1.1` veya daha eski bir sürüm yüklüyse **eski sürümü bir kez kaldırıp** `v5.2.0`'ı kurman gerekir.

### Windows 10/11 (64-bit PC)
1. [BREACHLINE_v5.2.0_Windows.zip](https://raw.githubusercontent.com/kralmustafa2023-lgtm/breachline/downloads/BREACHLINE_v5.2.0_Windows.zip) (`80.6 MB`) arşivinin tamamını bir klasöre çıkart (`BREACHLINE.exe` ve `BREACHLINE.pck` aynı klasörde olmalı).
2. `BREACHLINE.exe` dosyasını çalıştır (Windows SmartScreen uyarısı çıkarsa *Ek bilgi → Yine de çalıştır*).
3. **Kontroller:** `WASD` Hareket · `Fare` Nişan/Ateş · `Sağ Tık` Dürbün · `Shift` Yavaş Yürüme · `Space` Zıpla · `C/Ctrl` Eğil · `R` Şarjör · `H` İlk Yardım (+60 HP) · `E` C4/Eşya Al · `B` Market · `1-5` Silah · `Tab` Skor · `Esc` Menü · `F11` Tam Ekran.
