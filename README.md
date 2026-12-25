# BREACHLINE v4.0.0 — 5v5 Taktik FPS (Android & Windows PC)

**[Resmi 3D Web Sitesi](https://breachline-online-23nzxgq42a-nw.a.run.app/)** · **[Vercel](https://relay-lime-psi.vercel.app/)** · **[GitHub Pages](https://kralmustafa2023-lgtm.github.io/breachline/)** · **[v4.0.0 İndir (APK & Windows PC)](https://github.com/kralmustafa2023-lgtm/breachline/releases/latest)**

Gerçek zamanlı çevrimiçi oda sistemine, çapraz platform Android + Windows PC desteğine, etkileşimli 3D cephaneliğe, berrak optik dürbünlere ve 2 kemikli IK el animasyonlarına sahip taktik FPS oyunu.

## Öne Çıkanlar (v4.0.0)
- **Çapraz Platform Çevrimiçi Oda Sistemi (1v1 / 2v2 / 5v5 VS):** 6 haneli oda koduyla arkadaşlarınla Android telefonlardan ve Windows bilgisayarlardan aynı odaya katıl (`wss://breachline-online-23nzxgq42a-nw.a.run.app/ws`). Botsuz özel VS veya bot takviyeli 5v5 desteği.
- **Doğal Windows 64-bit (PC) Sürümü (`BREACHLINE_v4.0_Windows.zip` — `120.8 MB`):** Mobil dokunmatik butonlar gizli, fare kilidi, `WASD` + `Shift` yavaş yürüme + `Ctrl`/`C` eğilme + `F11` tam ekran + `H` ilk yardım + `B` market + `Tab` skor + `Esc` menü.
- **Berrak Optik Dürbünler & Retiküller:** `attach_scope_4x`, `attach_holo`, `attach_red_dot`, `AWM`, `M82` ve `Vector` üzerindeki opak cam/kutu engelleri tamamen temizlendi; ADS sırasında 4 çizgili crosshair gizlenerek gerçek 3D retikül öne çıkarıldı.
- **2 Kemikli Analitik IK & Gerçekçi Şarjör Değiştirme:** Lastik gibi uzayan kol hareketleri yerine doğal 2 kemikli IK, 12 vuruşlu `Reload_Rifle`, 10 vuruşlu `Reload_Pistol`, P90/pompalı/revolver/RPG özel animasyonları.
- **Kompakt Namlu Alevi & Balistik İzler:** Ekranı kaplayan büyük sarı dörtgenler yerine namlu ucunda yıldız + alev kanatçıklı kompakt flaş, ince mermi izleri ve kovan fırlatma.
- **İlk Yardım Kiti (`medkit.glb`):** Bomba İmha modunda `$350`, Ölüm Maçı modunda ücretsiz (maks 2). `3.0 sn` kullanım süresiyle `+60 HP`, 3D el animasyonu ve hızlı HUD butonu.
- **Tek Tıkla Oyun İçi Güncelleme:** GitHub Releases API üzerinden Android için `.apk`, Windows için `.zip`/`.exe` paketlerini otomatik denetler.
- **VRAM (ETC2/ASTC & S3TC) Optimizasyonu:** 782 adet 3D PBR doku VRAM sıkıştırmasına alındı; Android APK `232.6 MB` → `219.3 MB`, Windows PC paketi `120.8 MB` ZIP.

## Dizin Yapısı
- `/` (kök dizin, `main` dalı) — Etkileşimli Three.js 3D resmi web sitesi (`index.html`, `styles.css`, `app.js`, `viewer3d.js`, `images/`, `models/`, `version.json` — Vercel & GitHub Pages kaynağı)
- `relay-server` dalı (`relay/`) — Google Cloud Run WebSocket oda sunucusu (`server.js` + `package.json`)

## Kurulum
### Android 7.0+
1. [BREACHLINE_v4.0.apk](https://github.com/kralmustafa2023-lgtm/breachline/releases/latest) (`219.3 MB`) dosyasını indir.
2. Önceki sürüm yüklüyse kaldırmadan doğrudan üzerine kur (ayarların korunur).

### Windows 10/11 (64-bit PC)
1. [BREACHLINE_v4.0_Windows.zip](https://github.com/kralmustafa2023-lgtm/breachline/releases/latest) (`120.8 MB`) arşivinin tamamını bir klasöre çıkart (`BREACHLINE.exe` ve `BREACHLINE.pck` aynı klasörde olmalı).
2. `BREACHLINE.exe` dosyasını çalıştır (Windows SmartScreen uyarısı çıkarsa *Ek bilgi → Yine de çalıştır*).
3. **Kontroller:** `WASD` Hareket · `Fare` Nişan/Ateş · `Sağ Tık` Dürbün · `Shift` Yavaş Yürüme · `Space` Zıpla · `C/Ctrl` Eğil · `R` Şarjör · `H` İlk Yardım (+60 HP) · `E` C4 · `B` Market · `1-5` Silah · `Tab` Skor · `Esc` Menü · `F11` Tam Ekran.

