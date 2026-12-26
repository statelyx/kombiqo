# Tarza göre tasarım ve askı

- `AppData.design`, “Genelde nasıl giyinirsin?” sorusunun cevabıdır. Boşsa uygulama Kombiqo'nun kendi tasarımıyla açılır.
- `src/theme.ts` her tarzın renklerini, başlık yazı tipini, köşelerini ve askı sahnesini tutar. `applyTheme` ortak `C` ve `T` değerlerini yerinde değiştirir; stil sayfaları bu yüzden `themed(() => StyleSheet.create(…))` ile kurulur. `C` veya `T` modül düzeyinde okunursa eski tasarımda kalır.
- Renk tarzdan ayrıdır (kullanıcı isteği, 26 Aralık 2026: pastellerin hepsi birbirine benziyor, koyu tonlar da olsun). `src/palettes.ts` altı koyu ve altı açık renk takımı tutar. `AppData.color` boşsa tarz kendi rengini getirir; Sokak stili koyu haki, Klasik gece laciverti açılır, diğerleri açık tondadır. Her tarz her renkle kullanılabilir. Kadın profilinde pembe tonlar önce gösterilir, seçenekler herkese aynıdır.
- Her takım birkaç ana renkten türetilir; tonlar sakin kalır, parlak ve doygun zemin kullanılmaz. Koyu takımlarda askının duvarı orta tondadır, küçük kıyafet görselleri de açık `tile` üstünde durur; siyah kıyafet böylece kaybolmaz. `white` düğme üstündeki yazıdır, giriş alanının zemini `field` olur.
- Koyu renkte klavye ve Apple'ın kendi denetimleri `Appearance.setColorScheme` ile koyuya geçer; `userInterfaceStyle` bilerek `light` kalır, çünkü görünümü telefonun ayarı değil seçilen renk belirler.
- Kontrast en az 4,5 olmalı; `tests/theme.test.ts` her tarzı ve her rengi denetler.
- Askı `expo-gl` ile çizilir (`src/stage-engine.ts`), dokunma `src/wardrobe-stage.tsx` içindedir. Her şey durunca çizim de durur. Çizim açılamazsa gardırop liste görünümüne döner.
- Askı esnemeyen, tek parça bükülmüş parlak bir metal raydır; sol alttan sağ yukarıya doğru süzülür (kullanıcı isteği, 26 Aralık 2026: esneyen ip sanal duruyordu, sağa inen düz boru daha az güzeldi). Çizgisi `stage-engine.ts` içindeki `rise` ve `along`. Ray yerinde durur, kıyafetler üzerinde kayar. Altında ince bir ışık çizgisi vardır; öndeki parçanın üstünde daha parlaktır ve kaydırınca hareketin önünden koşar. Geridekiler biraz daha loştur (`lit`). Metal `METAL` içinden gelir: pirinç, çelik, siyah. Durağan sahnelerdeki ray `src/rail.tsx`.
- Sıradaki kıyafetleri ekran kartı eğer; telefon her parça için yalnız iki yay hesaplar (`src/sway.ts`). Hareket geçen süreye göre bulunur, 60 ve 120 Hz ekranda aynıdır. Elle çekilen kumaş hesabı (`src/cloth.ts`) yalnız tek parça sayfasında çalışır.
- Görsel açmak çizimi kısa süre durdurur. Bu yüzden görseller sıra dururken tek tek, altı parça ileriye ve geriye hazırlanır; hızlı geçerken yalnız ekrana gireni açılır. Sayfanın geri kalanı sıra yavaşlayınca yenilenir.
- `assets/garments` içindeki stüdyo görselleri 1,5 kat büyütülmüş ve kenarları düzeltilmiştir; saydam pikseller de parçanın rengini taşır, yoksa kenarda koyu çizgi çıkar. Yöntem proje dosyalarında `kapsul/uretim/buyut/`.
- Fotoğrafı olmayan parçaların çizimleri `scripts/generate-garments.mjs` ile üretilir ve parçanın rengiyle boyanır. Fotoğrafın arka yüzü bilinmediği için kumaşın iç yüzü gösterilir.
- Yazı tipleri `@expo-google-fonts` paketlerinden gelir, SIL Open Font License altındadır ve uygulamayla birlikte paketlenir.
- Ayakkabı ve çanta gibi duran parçaların derinliği kendi dış çizgilerinden hesaplanır (`src/relief.ts`); ek görsel veya internet gerekmez. Önden bakınca görsel aynen kalır. Parmakla iki yana yaklaşık 28, yukarı ve aşağı 12 derece döner, bırakınca öne gelir. Arkası bilinmediği için tam tur dönmez. Arka planı temizlenmemiş fotoğraf düz kalır.
- Gardıropta kategori seçilince o kategoride bulunan türler ikinci satırda çıkar (`src/kinds.ts`, adlar `wardrobe-tools.ts`).

## Kaydırma ve açılış (26 Aralık 2026, kullanıcı videosundan)

- Kaydırma `src/glide.ts` içindedir: bir normal kaydırma bir parça, hızlı kaydırma en çok üç parça ilerletir ve satır hedefini asla geçip geri dönmez. Hassasiyet: `PER_PIECE`, `landing`.
- Öndeki parça yerinde kalır: araya parça girince ya da çıkınca `setItems` numaraları kaydırır, ekranda bir şey oynamaz. Sekme değişince, tam ekrandan ya da parça sayfasından dönünce satır son parçada açılır (`at`).
- Önceki günlerden bekleyen fotoğrafların mağaza görünümü sessizce hazırlanır: yazı, bildirim ve yer değiştirme yoktur; `atRest` satır dururken çalışmasını sağlar. O gün eklenenlerin bilgisi sahnenin altında görünür.
- Her parçanın küçük bir kopyası vardır ve hareket hâlinde de yüklenir; keskin resim yalnızca satır dururken açılır. `src/starters.ts` içine resim ekleyince `python3 scripts/small-pictures.py` çalıştırılır (test bunu denetler). Kullanıcı fotoğraflarının küçük kopyasını telefon yapar (`src/small-photo.native.ts`).
- Açılış resmi, kayıtlar ve yazı tipleri hazır olana kadar kalır; arada "hazırlanıyor" sayfası yoktur.
- Yeni parçanın askısında "NEW" etiketi sallanır (`label`, `assets/tag-new.png`); listede ve küçük resimlerde `src/new-tag.tsx`. Kimin yeni olduğuna `src/newcomers.ts` karar verir: bu girişte eklenen ya da askıya ilk kez çıkan parça. Uygulama yeniden açılınca, ya da üç saatten uzun arka planda kalıp dönülünce etiket kalkar. Örnek parçalar ve yedekten gelenler etiketsizdir.

## Smoothness: 120 Hz, and no work in the way of a finger

- **The screen's own pace.** `CADisableMinimumFrameDurationOnPhone` allows more than 60 Hz. React Native's timers and expo-gl still do not ask for it, so `SmoothDisplay.swift` in `modules/kombiqo-cutout` asks for 80 to 120 Hz for every display link that names no rate of its own. It starts before the app does.
- **Choosing outfits never holds up a tap.** `recommend` can take a phone longer than ten frames. It keeps its results (`src/ahead.ts`); the key holds everything the answer depends on, so a new picture or a day worn does not count as a new question. A new field on `Garment` that says nothing about style belongs in `markOf` in `src/stylist.ts`.
- `useAhead` gives a page the known result at once, else works it out in portions of 5 ms while the earlier result stays on screen. Never call `recommend`, `dailyOutfits`, `choicesFor` or `buyingIdeas` in a render or `useMemo` without it. What the pages will need is prepared in `app.tsx` while nobody touches the wardrobe.
- **Tabs and segments** light up at once (`useSwitch`) and build what they open between frames. Long pages of racks grow row by row (`useGrowing`).
- **The stage** asks the graphics chip nothing while it moves: every `get…` of expo-gl makes JavaScript wait until the chip has caught up. The still parts of the rail lie on the chip (`fixed`), and one wait per frame keeps old frames from queueing behind the finger.

## Outfits are dressed, not hung

User, 26 December 2026: pieces side by side on a rail look foolish; an outfit must look like one set, as in the best apps, and there must be no line under the hourly weather. Popular flat lays and the rivals' screens (Acloset, MIRRA) share the order of the body, no hanger, plain ground, one soft shadow.

- `src/outfit-view.tsx` draws every outfit in the app; `src/dress.ts` decides who lies over whom. Sizes there are widths of the body, measured from the neck, so any garment fits any other. A tee or shirt goes under the waistband when a jacket covers its sides; a knit falls over it. The first of two tops is the outer one: a knit with a shirt's collar over it, or an open shirt over a tee. In a wide frame the shoes stand beside the legs, which leaves the clothes larger.
- `scripts/worn-pictures.py` makes `assets/garments/worn/` and `src/worn-pictures.ts`: sample pieces without hanger, jackets with an open front plus their lining, shirts with collar and open front. **Run it after adding to `src/starters.ts`**; it stops with a message when a new outline has no entry. Recolours only need their name in the family's list. A test checks that nothing is missing.
- The person's own pictures: `modules/kombiqo-cutout/ios/WornGarment.swift` does the same on the phone, from the finished picture, without a network (`wornPicture`). `src/worn-photo.native.ts` keeps the results in the cache; `src/app.tsx` prepares them while nobody touches the screen. When it cannot tell hanger from cloth (wooden brown wool, for one) it says so, and the picture is shown with its hook covered.
- Hours stand side by side as time, sky, degrees (`src/hourly-weather.tsx`). The greeting shows three parts of the day, or one sentence when nothing changes. Icon and sentence look at the same hours (`skyOf`, `outlook`), so a dry day never carries a rain cloud.
- `WornGarment.swift` and `GarmentPixels.swift` compile with Swift on Linux too, which is how they were tried: 37 pictures, among them four made by the studio. One failed, a tobacco brown turtleneck, whose colour is that of the wood.
