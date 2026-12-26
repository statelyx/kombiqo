# Tarza göre tasarım ve askı

- `AppData.design`, “Genelde nasıl giyinirsin?” sorusunun cevabıdır. Boşsa uygulama Kombiqo'nun kendi tasarımıyla açılır.
- `src/theme.ts` her tarzın renklerini, başlık yazı tipini, köşelerini ve askı sahnesini tutar. `applyTheme` ortak `C` ve `T` değerlerini yerinde değiştirir; stil sayfaları bu yüzden `themed(() => StyleSheet.create(…))` ile kurulur. `C` veya `T` modül düzeyinde okunursa eski tasarımda kalır.
- Renk tarzdan ayrıdır (kullanıcı isteği, 26 Aralık 2026: pastellerin hepsi birbirine benziyor, koyu tonlar da olsun). `src/palettes.ts` altı koyu ve altı açık renk takımı tutar. `AppData.color` boşsa tarz kendi rengini getirir; Sokak stili koyu haki, Klasik gece laciverti açılır, diğerleri açık tondadır. Her tarz her renkle kullanılabilir. Kadın profilinde pembe tonlar önce gösterilir, seçenekler herkese aynıdır.
- Her takım birkaç ana renkten türetilir; tonlar sakin kalır, parlak ve doygun zemin kullanılmaz. Koyu takımlarda askının duvarı orta tondadır, küçük kıyafet görselleri de açık `tile` üstünde durur; siyah kıyafet böylece kaybolmaz. `white` düğme üstündeki yazıdır, giriş alanının zemini `field` olur.
- Koyu renkte klavye ve Apple'ın kendi denetimleri `Appearance.setColorScheme` ile koyuya geçer; `userInterfaceStyle` bilerek `light` kalır, çünkü görünümü telefonun ayarı değil seçilen renk belirler.
- Kontrast en az 4,5 olmalı; `tests/theme.test.ts` her tarzı ve her rengi denetler.
- Askı `expo-gl` ile çizilir: kumaş hesabı `src/cloth.ts`, çizim `src/stage-engine.ts`, dokunma `src/wardrobe-stage.tsx`. Her şey durunca çizim de durur. Çizim açılamazsa gardırop liste görünümüne döner.
- Fotoğrafı olmayan parçaların çizimleri `scripts/generate-garments.mjs` ile üretilir ve parçanın rengiyle boyanır. Fotoğrafın arka yüzü bilinmediği için kumaşın iç yüzü gösterilir.
- Yazı tipleri `@expo-google-fonts` paketlerinden gelir, SIL Open Font License altındadır ve uygulamayla birlikte paketlenir.
- Ayakkabı ve çanta gibi duran parçaların derinliği kendi dış çizgilerinden hesaplanır (`src/relief.ts`); ek görsel veya internet gerekmez. Önden bakınca görsel aynen kalır. Parmakla iki yana yaklaşık 28, yukarı ve aşağı 12 derece döner, bırakınca öne gelir. Arkası bilinmediği için tam tur dönmez. Arka planı temizlenmemiş fotoğraf düz kalır.
- Gardıropta kategori seçilince o kategoride bulunan türler ikinci satırda çıkar (`src/kinds.ts`, adlar `wardrobe-tools.ts`).
