# Kirli sepeti ve unuttukların

## Kirli sepeti

- `Garment.laundry` doğruysa parça sepettedir. Hiçbir öneriye girmez: günün kombini, araç takımı, Keşfet, Haftam, seyahat, spor.
- Sepete koymanın ve temizlemenin tek yolu `setLaundry` (`src/laundry.ts`). Temizlenince `washedAt`, o anki `wearCount` olur; aradaki fark “yıkamadan beri kaç kez giydin” sayısıdır. Bu alan gelmeden önceki giymeler bilinmediği için sayılmaz.
- “Bugün giydim”den sonra “Kirliye at” o günün parçalarını sorar. Vakti gelmiş olanlar seçili gelir, karar kişinindir.
- Bugüne konmuş bir kombinin parçası sepetteyse `settledOutfit` onu atlar, yerine temiz bir öneri gelir ve Bugün sayfası bunu söyler (`heldUp`). “Yıkandı” seçilen kombini geri getirir. Sonraki günlerin kombini değişmez, yalnızca işaretlenir: o güne kadar yıkanabilir.
- Sepetteyken giyilen parça temiz sayılır ve sepetten çıkar.

Kaç giyişte bir sorulacağı (`wearsBeforeWash`): tişört, atlet, body, tayt, eşofman, saten ve beyaz üst 1; gömlek, polo, bluz, şort 2; geri kalanı 3. Kaynak: American Cleaning Institute, “Do I need to wash this?” (cleaninginstitute.org) ve aynı kurumun önerilerini aktaran Utah State University yazısı, 26 Aralık 2026’da okundu. Gömlek için kaynak “birkaç kez” der; 2 bizim seçimimiz. Dış giyim, ayakkabı ve çanta kendiliğinden önerilmez.

Sepet, renk ve kumaşa göre ayrılır (`loads`). Yıkama derecesi söylenmez, narin parçada etikete bakılması istenir.

## Unuttukların

- `waitingPieces` (`src/forgotten.ts`) kişinin kendi parçalarını son giyilme gününe, hiç giyilmediyse eklenme gününe göre sıralar. 21 gün ve üstü unutulmuş sayılır.
- Örnek parça, alınmak istenen parça, sepetteki parça ve şu anki havada giyilmeyecek parça listeye girmez: aralıkta yazlık elbise unutulmuş değildir.
- Eklenme günü parçanın kimliğinden, kapsül parçalarında `addedAt` alanından okunur. İkisi de yoksa ilk giyilişe kadar listelenmez.
- `freshOutfits` parça için en çok üç kombin verir: kayıtlı, planlı ve son giyilen kombinler çıkarılır, kalanlardan birbirine en az benzeyenler seçilir. Üç kombin çıkmazsa sayfa gerçek sayıyı söyler.
- “Şimdilik gösterme” parçayı 30 gün listeden çıkarır (`restUntil`), önerilerden çıkarmaz.
- Üç haftayı dolduran parça yoksa İçgörü en çok bekleyen iki parçayı gösterir ve bunu açıkça söyler.
