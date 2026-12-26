# Uygulama akışı

Her özelliğin tek yeri vardır; diğer sayfalar oraya bağlanır.

| Sekme | Bölümler |
| --- | --- |
| Bugün | Hava, saat saat hava, günün kombini, “Bugün giydim”, “Kirliye at”, sıradaki öğün, su, spor, sıradaki ilaç veya vitamin, günün planları |
| Gardırop | Parçalarım (tam ekran da açılır), Kapsüller, İçgörü (unuttukların, dolabını açacak parçalar ve “Almadan önce sor” dahil), sağ üstte kirli sepeti (`docs/laundry.md`). Her parçanın kendi sayfası vardır. “+” kıyafet, internetten alınanlar, almak istediğin parça veya kapsül ekler |
| Kombin | Keşfet (ilham fotoğrafı dahil), Haftam (yedi günün kombini), Planım (gün planları ve seyahatler), Kayıtlı |
| Dengem | Bugün, Menüm, Hedefim, Sağlık (ilaç ve vitamin programı, `docs/health.md`) |
| Profil | Tarz, kombin çizgileri, sana yakışan renkler (`docs/colouring.md`), tercihler ve ayarlar |

## Günün kombini

`daily.ts` önce güne konmuş kombini (`settledOutfit`), yoksa öneriyi verir. Bugün sayfası ve araç takımı aynı sonucu kullanır. Her kombin “Güne koy” ile önümüzdeki yedi günden birine konur; plan kimliği `gun-<tarih>` olur (`day-planner.ts`). “Bugün giydim” giyim sayısını artırır ve `worn` alanını yazar; ikinci dokunuş sayılmaz.

## Günün ilk açılışı

`greeting.tsx` günde bir kez, başka sayfa açık değilken ve o gün henüz bir şey giyilmemişken çıkar. Gün `greeted.ts` içinde, yedeğin dışında tutulur. Uygulamaya yeni gelen kişi ilk gün karşılanmaz. Tahmin için en çok 2,5 saniye beklenir.

## Sabah kombin bildirimi

`morning.ts` haftanın her günü için ayrı bir metin verir; yedi haftalık yerel bildirim olarak kurulur (`syncMorning`), böylece uygulama açılmasa da sürer. Metin önceden yazıldığı için hava, parça adı veya kişinin giyinip giyinmediği hakkında bir şey söylemez. Dolap kombin veremiyorsa kurulmaz. `AppData.morning`: saat, boşsa istenmiyor, yoksa henüz sorulmadı (Bugün sayfasındaki kart sorar). Saat Profil › Bildirimler ve widget’ta değişir. Dokununca Bugün açılır. iPhone’un 64 bildirim sınırı üç hatırlatma arasında paylaşılır (`docs/health.md`).

## Tarih ve saat

`when.tsx` gün şeridini, ay görünümünü ve `clock.tsx` içindeki saati birleştirir. Akrep saati, yelkovan beşer dakikayı değiştirir; yelkovan 12'yi geçince saat de ilerler (`clock-math.ts`). Başlangıç değişince bitiş aynı süreyle kayar. Bitiş başlangıçtan önceyse ertesi gündür.

## Almak istediklerim ve seyahat

`Garment.wanted` olan parça günün kombinine girmez; Haftam ve seyahatte istenirse kullanılır, giyilince kendiliğinden dolabın parçası olur. `trip-page.tsx` yer ve tarih alır, kombinleri `trip.ts` kurar. Tahmini olmayan günlerde “mevsim ortalaması” yazar.

## Yarına hazırım ve haftalık karne

- İkisi de Bugün sayfasından açılır. Akşam 18.00–04.00 arasında “Yarına hazırım”, pazar ve pazartesi “Haftalık karnem” kombinin hemen altına gelir; diğer zamanlarda sayfanın sonundadır.
- `tomorrow.ts` + `tomorrow-page.tsx`: yarının havası, kombini, öğünleri, dozları ve planları. Hiçbir şeyi ayrıca saklamaz; kombin “hazırım” deyince `placeOutfit` ile güne konur. Gece yarısından sonra 04.00'e kadar hedef, başlayan gündür.
- `report.ts` + `report-page.tsx`: pazartesi–pazar. Pazartesi günü biten hafta açılır, en çok üç hafta geriye gidilir (doz işaretleri 30 gün saklanır). Kayıt olmayan gün doldurulmaz. Kalori ortalamasına yalnızca kayıt olan ve bitmiş günler girer. Dozlar bugünkü programa göre sayılır: program değiştiyse öncesinden yalnızca işaretlenenler görünür.
- Giyim geçmişi `AppData.wears`: günde bir kayıt, son 60 gün, yalnızca `markWorn` yazar, `wearLog` okur.
- Paylaşılan kart kıyafetlerle başlar. Beslenme ve ilaç düzeni kişi açarsa, yalnızca sayı ve yüzde olarak eklenir; ilaç adı, kalori ve kilo karta hiç girmez.
- Bildirimler: akşam hatırlatması “Yarına hazırım”ı, `kombiqo-karne` (pazar 20.00, sessiz, kapalı gelir) karneyi açar. Başka sayfa açıksa onun kapanması beklenir (`asked`).

## Almadan önce sor

Gardırop › “+” ve İçgörü'den açılır (`shopping-check.tsx`, hesap `buy-advice.ts`). Ürün, linkle (`LinkPage`), yapıştırarak veya fotoğrafla gelir; hepsi telefonda çalışır ve kişi “Almak istediklerime ekle” demedikçe hiçbir şey kaydedilmez.

- **Tahmin yok.** Tür, renk ve kategori bilinmeden yanıt verilmez, eksik olan sorulur.
- **Kişinin kendi dolabı.** Örnek parçalar ve “almak istiyorum” parçaları sayılmaz. Hiç kendi parçası yoksa örnek dolapla denenir ve bu yazılır. Çamaşırdaki veya görseli bekleyen parça da onundur, hesaba girer.
- **Benzeri.** Tür, renk, kumaş, desen ve bilinen kesim karşılaştırılır; fotoğraflar karşılaştırılmaz ve öyle denmez. Türü belli olmayan parça varsa “benzeri yok” denmez.
- **Kombin sayısı.** Ürünle kurulan, kıyafeti veya ayakkabısı farklı olan kombinler (soğuk, ılık ve sıcak gün için). Yalnız palto veya çanta değişince yeni kombin sayılmaz. Arama sınırına gelinirse “en az” yazar.
- **En iyiler arasında mı?** Büyük dolapta hemen her şeyle onlarca kombin olur; bu yüzden ürün zorlanmadan da önerilere giriyor mu diye ayrıca bakılır. Girmiyorsa bu açıkça söylenir. Çanta, aksesuar ve elbisede söylenmez, çünkü sıralama onları alt üst ile kıyaslamaz.
- Dolapta ayakkabı veya alt yoksa ürün suçlanmaz, “Bunu söylemek için erken” denir.

## Kod

- `src/app.tsx`: sekmeler, bölümler ve sayfa geçişleri. `discover`, `openWardrobe`, `openOutfits`, `openBalance` başka sayfadan doğru bölümü açar.
- `src/page-ui.tsx`: sayfa başlığı, bölüm seçici, satır, tam sayfa ve alt sayfa.
- `src/outfit-view.tsx`: kombinin giyilmiş görünümü; her yerde aynı bileşen.
- iPhone aynı anda tek kök modal açar. Bir sayfadan diğerine geçerken önce kapat, sonra `next(...)` ile aç.
- Kapsüllerde yalnızca görselleri tamamlanmış mevsimler görünür.
- `src/hold-scroll.tsx`: içindeki bir şeyin sabit tutabildiği sayfa. Askıda parmağın ilk yönü ya askıyı gezdirir ya sayfayı kaydırır, ikisini birden yapmaz.
- Arka planı temizlenmemiş fotoğraf (`isRaw`) kombinlerde gösterilmez.

## Karşılama

- `welcome.tsx` akışı yönetir: beş tanıtım sayfası (`intro.tsx`), ardından ad, cinsiyet, boy ve kilo, tarz, kombin çizgileri ve hazır sayfası. Tanıtım “Geç” ile atlanır; tarz ve çizgiler “Geç” ile, ad ve ölçüler daha sessiz bir seçenekle boş bırakılabilir (Apple 5.1.1: kişisel bilgi zorunlu tutulmaz).
- Tanıtım telefonda bir kez çıkar (`greeted.ts` içindeki `kombiqo-welcome`, yedeğe girmez). Yarıda bırakılırsa sonraki açılış sorulardan devam eder. Güncellemeyle gelen kullanıcı da bir kez görür, cevapları dolu gelir ve kapatabilir. Profil → “Karşılamayı ve soruları yeniden aç” hepsini yeniden gösterir.
- Beş sayfayı hiç kopmayan tek bir metal çizgi bağlar (`intro-line.ts`): önce askı rayı, sonra kombini taşıyan ray, tabağın çevresi, günün çemberi ve en sonda bir askı olur. Üzerinde bir ışık koşar; çemberlerdeki çizgiler ışık geçtikçe yanar. Askıdaki kıyafetler her an eğrinin üstünde kayar.
- Bütün hareket tek bir kaydırma değerinden türetilir ve iPhone'da ekran kartında yürür. “Hareketi Azalt” açıksa salınım ve giriş hareketleri yapılmaz.
- Tabaktaki kalori aralığı Dengem'in kendi hesabıdır (`mealText`), elle yazılmış sayı değildir. Tanıtımda reklam, üyelik, abonelik veya verinin nerede durduğu hakkında söz verilmez (kullanıcı, 26 Aralık 2026: ileride reklam alınabilir).
- İkinci sayfada kıyafetlere veya “Başka göster”e dokununca kombin değişir (`LOOKS`). Son sayfadaki askıda önceki sayfalar üç etiket olarak geri gelir; kombin etiketi kişinin bıraktığı kombini gösterir.
- Cinsiyet sorusundaki kadın ve erkek çizimleri `people.tsx` içindedir; boyları ekranda kalan yere göre büyür. Tarz sayfasında renkler tek sıradır ve yana kayar. Sayfanın düğmenin altında devamı varsa alt kenar solar ve bir ok görünür.
- Koşan ışık (`Glow`) düz renkli halkalardan yapılır: dışa doğru saydamlaşan degrade iPhone'da parlak ortasını kaybediyordu (1.9.0).
- Profil → “Çıkış yap” (`sign-out.ts`) telefonu ilk kurulduğu güne döndürür: kayıt, fotoğraflar, küçük kopyalar, önbellek, hatırlatmalar, gösterilmiş bildirimler ve araç takımı temizlenir, uygulama baştan kurulur ve karşılama açılır. Hesap olmadığı için bu kalıcı silmedir; önce yedek önerilir. “Tüm verilerimi sil” aynı yolu kullanır. Hiçbir şey silmeden bakmak için “Karşılamayı ve soruları yeniden aç” vardır.
- Hazır sayfasından önce `welcome-news.tsx` kişiye neyi haber verelim diye sorar: sabah kombini, havaya göre giyinme, ilaç saati, yarına hazırlık. Yalnızca açık bırakılanlar için iPhone'un kendi izin pencereleri açılır; hayır diyen de devam eder. Konum satırı, hava servisi her yer için yanıt veriyorsa (`anyPlaceWorks`) görünür; aynı denetim “Bulunduğum yer” seçeneğinde de vardır.
- Cevapları `welcome-data.ts` uygular. Boy ve kilonun tek yeri vardır: plan varsa Dengem, yoksa `profile.body`; okumak için `bodyOf`. Boy değişince sağlıksız kalan hedef `fitTarget` ile en yakın sağlıklı değere çekilir.
