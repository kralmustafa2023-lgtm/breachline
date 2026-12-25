# BREACHLINE v4.0.0 — 5v5 Mobil Taktik FPS

**[Resmi 3D Web Sitesi](https://breachline-online-23nzxgq42a-nw.a.run.app/)** · **[Vercel](https://relay-lime-psi.vercel.app/)** · **[GitHub Pages](https://kralmustafa2023-lgtm.github.io/breachline/)** · **[v4.0.0 APK İndir](https://github.com/kralmustafa2023-lgtm/breachline/releases/latest)**

Gerçek zamanlı çevrimiçi oda sistemine, etkileşimli 3D cephaneliğe, berrak optik dürbünlere ve 2 kemikli IK el animasyonlarına sahip Android taktik FPS oyunu.

## Öne Çıkanlar (v4.0.0)
- **Çevrimiçi Oda Sistemi (1v1 / 2v2 / 5v5 VS):** 6 haneli oda koduyla arkadaşlarınla farklı ağlardan canlı oyna (`wss://breachline-online-23nzxgq42a-nw.a.run.app/ws`). Botsuz özel VS veya bot takviyeli 5v5 desteği.
- **Berrak Optik Dürbünler & Retiküller:** `attach_scope_4x`, `attach_holo`, `attach_red_dot`, `AWM`, `M82` ve `Vector` üzerindeki opak cam/kutu engelleri tamamen temizlendi; ADS sırasında 4 çizgili crosshair gizlenerek gerçek 3D retikül öne çıkarıldı.
- **2 Kemikli Analitik IK & Gerçekçi Şarjör Değiştirme:** Lastik gibi uzayan kol hareketleri yerine doğal 2 kemikli IK, 12 vuruşlu `Reload_Rifle`, 10 vuruşlu `Reload_Pistol`, P90/pompalı/revolver/RPG özel animasyonları.
- **Kompakt Namlu Alevi & Balistik İzler:** Ekranı kaplayan büyük sarı dörtgenler yerine namlu ucunda yıldız + alev kanatçıklı kompakt flaş, ince mermi izleri ve kovan fırlatma.
- **İlk Yardım Kiti (`medkit.glb`):** Bomba İmha modunda `$350`, Ölüm Maçı modunda ücretsiz (maks 2). `3.0 sn` kullanım süresiyle `+60 HP`, 3D el animasyonu ve hızlı HUD butonu.
- **Tek Tıkla Oyun İçi Güncelleme:** GitHub Releases API üzerinden yeni sürümleri otomatik denetler.
- **VRAM (ETC2/ASTC) Optimizasyonu:** 782 adet 3D PBR doku VRAM sıkıştırmasına alındı; APK boyutu `232.6 MB` → `219.3 MB` indirildi.

## Dizin Yapısı
- `/` (kök dizin, `main` dalı) — Etkileşimli Three.js 3D resmi web sitesi (`index.html`, `styles.css`, `app.js`, `viewer3d.js`, `images/`, `models/`, `version.json` — Vercel & GitHub Pages kaynağı)
- `relay-server` dalı (`relay/`) — Google Cloud Run WebSocket oda sunucusu (`server.js` + `package.json`)

## Kurulum (Android 7.0+)
1. [BREACHLINE_v4.0.apk](https://github.com/kralmustafa2023-lgtm/breachline/releases/latest) dosyasını indir.
2. Önceki sürüm yüklüyse kaldırmadan doğrudan üzerine kur (ayarların korunur).
