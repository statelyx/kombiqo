# Uygulama akışı

Her özelliğin tek yeri vardır; diğer sayfalar oraya bağlanır.

| Sekme | Bölümler |
| --- | --- |
| Bugün | Hava, saat saat hava, günün kombini, “Bugün giydim”, sıradaki öğün, su, spor, sıradaki ilaç veya vitamin, günün planları |
| Gardırop | Parçalarım (tam ekran da açılır), Kapsüller, İçgörü (dolabını açacak parçalar dahil). Her parçanın kendi sayfası vardır. “+” kıyafet, internetten alınanlar, almak istediğin parça veya kapsül ekler |
| Kombin | Keşfet (ilham fotoğrafı dahil), Haftam (yedi günün kombini), Planım (gün planları ve seyahatler), Kayıtlı |
| Dengem | Bugün, Menüm, Hedefim, Sağlık (ilaç ve vitamin programı, `docs/health.md`) |
| Profil | Tarz, kombin çizgileri, tercihler ve ayarlar |

## Günün kombini

`daily.ts` önce güne konmuş kombini (`settledOutfit`), yoksa öneriyi verir. Bugün sayfası ve araç takımı aynı sonucu kullanır. Her kombin “Güne koy” ile önümüzdeki yedi günden birine konur; plan kimliği `gun-<tarih>` olur (`day-planner.ts`). “Bugün giydim” giyim sayısını artırır ve `worn` alanını yazar; ikinci dokunuş sayılmaz.

## Günün ilk açılışı

`greeting.tsx` günde bir kez, başka sayfa açık değilken ve o gün henüz bir şey giyilmemişken çıkar. Gün `greeted.ts` içinde, yedeğin dışında tutulur. Uygulamaya yeni gelen kişi ilk gün karşılanmaz. Tahmin için en çok 2,5 saniye beklenir.

## Tarih ve saat

`when.tsx` gün şeridini, ay görünümünü ve `clock.tsx` içindeki saati birleştirir. Akrep saati, yelkovan beşer dakikayı değiştirir; yelkovan 12'yi geçince saat de ilerler (`clock-math.ts`). Başlangıç değişince bitiş aynı süreyle kayar. Bitiş başlangıçtan önceyse ertesi gündür.

## Almak istediklerim ve seyahat

`Garment.wanted` olan parça günün kombinine girmez; Haftam ve seyahatte istenirse kullanılır, giyilince kendiliğinden dolabın parçası olur. `trip-page.tsx` yer ve tarih alır, kombinleri `trip.ts` kurar. Tahmini olmayan günlerde “mevsim ortalaması” yazar.

## Kod

- `src/app.tsx`: sekmeler, bölümler ve sayfa geçişleri. `discover`, `openWardrobe`, `openOutfits`, `openBalance` başka sayfadan doğru bölümü açar.
- `src/page-ui.tsx`: sayfa başlığı, bölüm seçici, satır, tam sayfa ve alt sayfa.
- `src/outfit-rack.tsx`: kombinin askıda görünümü; her yerde aynı bileşen.
- iPhone aynı anda tek kök modal açar. Bir sayfadan diğerine geçerken önce kapat, sonra `next(...)` ile aç.
- Kapsüllerde yalnızca görselleri tamamlanmış mevsimler görünür.
- `src/hold-scroll.tsx`: içindeki bir şeyin sabit tutabildiği sayfa. Askıda parmağın ilk yönü ya askıyı gezdirir ya sayfayı kaydırır, ikisini birden yapmaz.
- Arka planı temizlenmemiş fotoğraf (`isRaw`) kombinlerde gösterilmez.
