# Tarza göre tasarım ve askı

- `AppData.design`, “Genelde nasıl giyinirsin?” sorusunun cevabıdır. Boşsa uygulama Kombiqo'nun kendi tasarımıyla açılır.
- `src/theme.ts` her tarzın renklerini, başlık yazı tipini, köşelerini ve askı sahnesini tutar. `applyTheme` ortak `C` ve `T` değerlerini yerinde değiştirir; stil sayfaları bu yüzden `themed(() => StyleSheet.create(…))` ile kurulur. `C` veya `T` modül düzeyinde okunursa eski tasarımda kalır.
- Bütün tasarımlar açık ve yumuşak pastel tonlardadır; koyu veya doygun zemin kullanılmaz (kullanıcı kararı, 25 Aralık 2026).
- Kontrast en az 4,5 olmalı; `tests/theme.test.ts` her tarzı denetler.
- Askı `expo-gl` ile çizilir: kumaş hesabı `src/cloth.ts`, çizim `src/stage-engine.ts`, dokunma `src/wardrobe-stage.tsx`. Her şey durunca çizim de durur. Çizim açılamazsa gardırop liste görünümüne döner.
- Fotoğrafı olmayan parçaların çizimleri `scripts/generate-garments.mjs` ile üretilir ve parçanın rengiyle boyanır. Fotoğrafın arka yüzü bilinmediği için kumaşın iç yüzü gösterilir.
- Yazı tipleri `@expo-google-fonts` paketlerinden gelir, SIL Open Font License altındadır ve uygulamayla birlikte paketlenir.
- Ayakkabı ve çanta gibi duran parçaların derinliği kendi dış çizgilerinden hesaplanır (`src/relief.ts`); ek görsel veya internet gerekmez. Önden bakınca görsel aynen kalır. Parmakla iki yana yaklaşık 28, yukarı ve aşağı 12 derece döner, bırakınca öne gelir. Arkası bilinmediği için tam tur dönmez. Arka planı temizlenmemiş fotoğraf düz kalır.
- Gardıropta kategori seçilince o kategoride bulunan türler ikinci satırda çıkar (`src/kinds.ts`, adlar `wardrobe-tools.ts`).
