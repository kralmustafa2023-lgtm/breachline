BREACHLINE v5.2.2 (versionCode 11) Downloads Branch
==================================================

1. BREACHLINE_patch_v5.2.2.pck (979.5 KB / 0.96 MB)
   Oyun içi tek tıkla delta güncelleme paketi (v5.2.1 yüklüyse oyunu silmeden anında uygulanır).
   SHA-256: 02ad1c74800c0d4368cb12450ba04c7097c4ce36154896746804a1b1b9ba777e
   minBaseVersionCode: 10

2. BREACHLINE_v5.2.2.apk (93.9 MB)
   Android 8.0+ 64-bit tam kurulum (v5.2.0 / v5.2.1 ile aynı imza anahtarı).

3. BREACHLINE_v5.2.2_Windows.zip (80.5 MB)
   Windows 10/11 64-bit tam kurulum.

4. BREACHLINE_v5.2.2_GDScript_Patches.zip
   Tüm 20 yama GDScript dosyası ve patch_meta.json.

v5.2.2 Yenilikler:
- AAA Sinematik Işıklandırma (Godot 4.8 GLES3 Compatibility):
  * ACES yerine AgX ton eşleme + kontrast eğrisi (aşırı parlama/beyazlaşma giderildi)
  * Godot 4.8 GLES3 yerel SSAO temas gölgeleri
  * 1D filmik renk düzeltme LUT eğrisi
  * GLOW_BLEND_MODE_SCREEN (gökyüzündeki softlight siyah lekesi ve sisli bloom giderildi)
  * Gölge yıkanmasına yol açan gölgesiz MapSkyBounceLight kaldırıldı
  * Mobil gölge haritası 2x netleştirildi (1024 -> 2048)
  * Pürüzlülük (roughness) ezilmesi ve mat yüzey aşırı parlama (specular) düzeltildi
  * Havuz suyundaki nokta parlamalar yumuşatılarak gerçekçi turkuaz derinlik verildi
