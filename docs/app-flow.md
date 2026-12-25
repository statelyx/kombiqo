# Uygulama akışı

Her özelliğin tek yeri vardır; diğer sayfalar oraya bağlanır.

| Sekme | Bölümler |
| --- | --- |
| Bugün | Hava, günün kombini, “Bugün giydim”, sıradaki öğün, su, spor, günün planları |
| Gardırop | Parçalarım, Kapsüller, İçgörü. Her parçanın kendi sayfası vardır. “+” kıyafet, almayı düşündüğün parça veya kapsül ekler |
| Kombin | Keşfet (ilham fotoğrafı dahil), Planım (gün planları ve valizler), Kayıtlı |
| Dengem | Bugün, Menüm, Hedefim |
| Profil | Tarz, tercihler ve ayarlar |

## Günün kombini

`daily.ts` önce güne konmuş kombini (`settledOutfit`), yoksa öneriyi verir. Bugün sayfası ve araç takımı aynı sonucu kullanır. Her kombin “Güne koy” ile önümüzdeki yedi günden birine konur; plan kimliği `gun-<tarih>` olur (`day-planner.ts`). “Bugün giydim” giyim sayısını artırır ve `worn` alanını yazar; ikinci dokunuş sayılmaz.

## Kod

- `src/app.tsx`: sekmeler, bölümler ve sayfa geçişleri. `discover`, `openWardrobe`, `openOutfits`, `openBalance` başka sayfadan doğru bölümü açar.
- `src/page-ui.tsx`: sayfa başlığı, bölüm seçici, satır, tam sayfa ve alt sayfa.
- `src/outfit-rack.tsx`: kombinin askıda görünümü; her yerde aynı bileşen.
- iPhone aynı anda tek kök modal açar. Bir sayfadan diğerine geçerken önce kapat, sonra `next(...)` ile aç.
- Kapsüllerde yalnızca görselleri tamamlanmış mevsimler görünür.
