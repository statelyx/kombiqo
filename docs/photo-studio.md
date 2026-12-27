# Fotoğraf stüdyosu — 0.2

## Akış

Galeri veya kamera → boyutlandırma → orijinal önizleme → iOS Vision maskeleme → şeffaf PNG → orijinal/temizlenmiş karşılaştırma → cihazda kalıcı kayıt → askı ve gölgeli kart.

İşlem sunucu veya ücretli API kullanmaz. Kamera izni yalnızca kamerayla çekme seçildiğinde istenir. Fotoğraf seçimi iptal edilirse mevcut görsel korunur.

## Uygulama

- `modules/kombiqo-cutout`: yerel Expo Swift modülü. iOS 17+ kontrolü; Vision foreground instance mask; yön normalleştirme; görüntü sınırı 1536 piksel; kırpılmış PNG. Ağ çağrısı yok.
- `src/cutout.native.ts`: isteğe bağlı native modül; Expo Go, eski iOS ve Android'de anlaşılır destek mesajı.
- `src/photos.native.ts`: JPEG ve şeffaf PNG kalıcı uygulama klasöründe tutulur. Göreli referanslar uygulama güncellemelerinde sandbox kökü değişse de çözümlenir.
- Orijinal ve temizlenmiş dosyalar birlikte saklanır. Orijinale dönüp kaydetme desteklenir. Eski dosyalar ancak yeni kayıt başarıyla yazılınca kaldırılır.

## Gerçek sınırlar

Bu, nesne ayırmadır; kıyafet yeniden üretimi veya gerçek 3D değildir. Birden fazla ön plan nesnesi birlikte seçilebilir. İnsan üzerindeki kıyafeti kişiden ayırma, elle maske boyama ve görünmeyen kısımları tamamlama bu sürümde yoktur. Önizleme uygun değilse orijinal saklanabilir.

## Cihaz kabul kontrolü

İlk macOS derlemesinde Swift derlenmesi ve modülün bağlanması kontrol edilecek. Windows'taki autolinking çözümlemesi bunu tek başına kanıtlamaz.

TestFlight'ta iOS 17+ cihazla, uçak modunda:

1. Aydınlık, düz zemindeki tişört: kenarlar, yaka ve baskı korunsun.
2. Desenli koltuk ve dağınık zemin: yanlış nesne seçimi değerlendirilip orijinale dönüş denensin.
3. Koyu kumaş, ince askı, birden fazla ürün: kalite sınırları kaydedilsin.
4. Temizleme sonrası kaydet, tamamen kapat, tekrar aç: PNG şeffaflığı ve orijinale dönüş korunsun.
5. Fotoğraf değiştir, kaldır, ürün sil: ilişkili dosyalar tutarlı kalsın.
6. Kamera iznini reddet, galeriden devam et. İşlem hatasında mevcut fotoğraf kaybolmasın.

Swift/Vision işlemi henüz bu Windows ortamında çalıştırılmadı. Kalite/hız garantisi yok; gerçek cihaz sonucu ölçülmeli.

## Ekleme akışı

Ekran `src/garment-editor.tsx`. "Yapıştır" her zaman görünen kendi düğmemizdir (`paste-button.tsx`): Apple’ın yapıştırma düğmesi iPhone’da boş yer bırakmıştı. iPhone bu yüzden yapıştırma izni sorabilir. Saydam zeminli görsel beyaz zemine alınır (`onWhite`). Kişi bir görsel verir (galeri, kamera, yapıştırma veya ürün linki), gerisi kendiliğinden yürür:

1. Telefon türü, rengi ve markayı okur. Ayakkabıda renk, açık taban ve şerit sayılmadan üst yüzeyden belirlenir. Tarz ve kullanım alanı `src/habits.ts` içindeki alışılmış değerlerle dolar.
2. `productPicture`: düz fonlu, kişisiz bir mağaza görseliyse (ayakkabı, çanta veya askıdaki kıyafet) yalnızca kesilir, yeniden çizilmez.
3. Değilse arka plan silinir ve izin varsa mağaza görünümü hazırlanır (aşağıdaki “Ütüle”).

Sonuç tek ekranda görünür; diğer alanlar kapalı “Ayrıntılar” bölümündedir. Tür seçilemezse sorulur. İyi bir görsel çıkmazsa ürünün mağaza sitesindeki görseli rica edilir. Günlük hak dolduysa veya bağlantı yoksa parça kaydedilir ve bekler.

İzin bir kez verildikten sonra bekleyen parçalar uygulama açıkken kendiliğinden hazırlanır (`waiting`): günde bir kez, en çok iki deneme. İki denemede olmayan parça için gardıropta daha net görsel istenir (`stuck`). Gün UTC’ye göre sayılır, çünkü hak o saatte yenilenir.

## Ürün linki

`src/link-page.tsx` mağazanın sayfasını uygulama içinde, kişinin gözü önünde açar (`react-native-webview`, çerçevesi `src/shop-frame.tsx`). `src/product-link.ts` sayfanın yayımladığı ürün bilgisini (JSON-LD, `og:` etiketleri), başlığını, renk ve kumaş yazısını okur. Kişi düğmeye dokununca sayfa bir kez aşağı kaydırılıp geri getirilir, çünkü mağazalar alttaki fotoğrafları geç yükler.

`src/product-finder.ts` ilk 12 fotoğrafı telefona indirip telefonda inceler ve kişinin olmadığı, düz zeminde tek başına duran çekimi arar. Bulursa `productPicture` onu keser ve askısı yoksa bizim askımıza (`assets/hangers/`) asar; hiçbir şey çizilmez, sunucu kullanılmaz. Önce bütün fotoğraflarda düz zemin ve dik duruş aranır (`pose` 0), sonra renkli zemin ya da eğik duruş da kabul edilir ve eğik kıyafet doğrultulur (`pose` 1). Hiçbiri yoksa ürünün en net göründüğü fotoğraf alınır, kıyafet kesilir ve stüdyo servisine gider. Birden çok ürün gösteren "look" sayfalarında kişi kendi ürününü seçer. Mağaza engellerse basılı tutup kopyalama yolu gösterilir; engeli aşmaya çalışılmaz.

**Askıya oturtma** (`GarmentPixels.hung`): `neck` yakanın iki köşesini ve iç kenarlarını bulur; askı bu açıklığın içine iner: ortası yakanın üstünde görünür, kolları yakanın iç kenarında kaybolur, yakanın arkası askının altında kalır, yaka uçları askının omzuna doğru kıvrılır. Kıyafet yeterince açıksa askının alt çubuğu da görünür. Askının ve yakanın yumuşak gölgesi eklenir; ölçü, başlangıç gardırobundaki lacivert ceketin duruşudur. Balıkçı yakada ya da yaka bulunamazsa askı bütünüyle arkada durur. `removeRim` koyu kumaşın kenarında kalan açık zemini siler. Uzun palto ve elbise rafta biraz daha uzun durur (`hangFor`).

**Ütüle** (`ironed`, parça sayfasında ve düzenlemede): yalnızca kişi isteyince çalışır. Giyilmemiş parça askısız, "yalnızca kırışığı gider" yönergesiyle gönderilir (`bare`, Worker’ın `shop: false` yolu) ve telefonda bizim askımıza asılır. Sonuç `strays` 0,1’in altında değilse kullanılmaz; logo kapatılmaz, benzeri konmaz. Kişi ütülü ve ütüsüz hâli karşılaştırıp seçer.

Eklenen parça hemen askıda kendi grubunun sonunda yerini alır, ama ham kesim hiçbir ekranda gösterilmez (`displayed`): görseli hazır olana kadar yerinde türünün ve renginin sade çizimi durur, üstünde "görseli sırada", "iznini bekliyor" ya da "net görsel ister" yazar. Yalnızca düzenleme ekranı kişinin üzerinde çalıştığı fotoğrafı gösterir (`raw`).

Durum (25 Aralık 2026): buluttaki tarayıcıda Boyner’in bir ürün sayfası bir kez okundu, sonraki denemeler reddedildi; Zara reddetti; Mavi yurt dışı sitesine yönlendirdi. Üçü de gerçek iPhone’da henüz denenmedi.

### Mağaza tarayıcısı

"Mağazada gez" ürün linki istemez: mağaza listesi, adres ve arama kutusu, geri/ileri ve Google vardır. Kurallar `src/shop-browser.ts` içinde. Bilinen mağazalar hemen açılır; tanınmayan site önce örtülü yüklenir ve yalnızca bir şey satıyorsa (`sells`: sepet ve fiyat ya da ürün verisi) gösterilir. Google aramaları her zaman mağazalarla sınırlanır (`searchFor`) ve güvenli arama açıktır. Böylece tarayıcı bütün internete açılmaz; Apple bütün internete açılan tarayıcıya 16+ yaş sınırı verir, uygulama 13+. Bu sınırları kaldıran, App Store Connect'teki "Unrestricted Web Access" yanıtını da değiştirmelidir. Amazon kapalıdır.

## İnternetten aldıklarım

`src/shop-import.tsx`: kişi mağazayı seçer, mağazanın kendi sayfasında giriş yapar, siparişlerini açar ve düğmeye dokunur. `READ_ORDERS` (`src/order-read.ts`) yalnızca o an açık sayfadaki görselleri ve yanlarındaki yazıları okur; bir şeye tıklamaz, başka sayfa açmaz. `readPurchases` kıyafetleri ayıklar; adres, fiyat ve sipariş numarası atılır. Kişi seçer, telefon görselleri indirir (`largerPictures` önce büyüğünü dener), adı okunamayan parçanın türünü telefondaki ağ bulur. Parçalar gardıroba girer, mağaza görünümleri sırayla hazırlanır.

- Oturum `incognito` açılır: pencere kapanınca silinir. Sayfa içeriği sunucuya gitmez.
- `src/shops.ts` yalnızca ana sayfaları tutar, logo kullanılmaz. Amazon koşulları hesap bilgisinin başka uygulamalar için kullanılmasını ve veri toplama araçlarını yasakladığı için kapalıdır.
- App Store kuralı 5.2.2, üçüncü taraf hizmeti kullanan uygulamadan hizmetin koşullarınca izinli olmasını ister. Diğer mağazaların koşulları okunamadı; inceleme bu yüzden reddederse `src/app.tsx` içindeki tek satır kaldırılınca özellik kapanır.
- Gerçek bir hesapla henüz denenmedi. Okuyucu üç örnek sayfa düzeninde sınandı.

## Ütüle

İlk dokunuş telefonda ütüler (`ironPicture`, Swift'te `GarmentPixels.ironed`): ürünün kendi fotoğrafındaki kat gölgeleri azaltılır, bundan ince olan doku ile daha belirgin olan yazı ve dikişe dokunulmaz. Hiçbir piksel yeniden çizilmez, internet ve günlük hak gerekmez. Çok buruşuk ürünü düzleştiremez; onun için "stüdyoda ütüle" vardır, aşağıda anlatılan o yoldur. Stüdyo renkleri artık ton ton geri çekilir (`lockColour`): koyu gri zemini laciverte çevirdiği görülmüştü.

“Ütüle”, kullanıcının izniyle kesilmiş ve en çok 511 piksele küçültülmüş parçayı düz bir fon üzerinde `kombiqo-studio` Worker’ına (`server/studio.mjs`) gönderir; türü ve rengi de gider. Worker görseli Cloudflare Workers AI üzerindeki FLUX.2 klein 4B modeline iletir ve saklamaz. Fon silme, rengi fotoğrafa sabitleme, denetim ve kırpma telefonda yapılır (`GarmentPixels.swift`).

Hedef, mağaza sitesindeki tek ürün fotoğrafıdır:

- **Kıyafet** gerçek bir askıda, önden, düz ve simetrik durur. Askı görselin parçasıdır; çengelin ucu üst kenarda ve yatayda ortadadır (gerekirse kenara boşluk eklenir). Fiyat ve karton etiketleri silinir.
- **Ayakkabı** yandan görünür. Parlak deride renkli fon yansıdığı için fon gridir; gri fon renkle silinemez, telefonda Vision ile kesilir.
- **Kişi üzerindeki parça** (`worn`) boş gösterilir; el, kol veya başka kıyafetin kapattığı yerleri model tamamlar. Bu yerler tahmindir.
- **Aynı ürün**: servis aynı fotoğrafı her seferinde biraz farklı çizer (montun arkasını çizdiği, atlete panel eklediği görüldü). `finishPress` sonucu fotoğrafla renk ve desen payı bakımından karşılaştırır (`strays`, 0 aynı). 0,08’e kadar kabul edilir; üstündeyse bir kez daha çizilir ve yakın olan seçilir; 0,3 ve üstü kullanılmaz. Eşikler 5 gerçek parçanın 8 çiziminden çıkarıldı.
- **Logo**: servis parçayı logosu yüzünden reddederse yazılar komşu kumaşla kapatılır (`coverLogos`) ve aynı kıyafet logosuz çizilir; “Benzer görsel” diye işaretlenir.
- **Benzeri** (`similar`): bunların hiçbiri olmazsa ve mağazanın kendi fotoğrafı da kullanılamıyorsa (`pose` 2) aynı tür, renk ve kumaşta bir parça istenir ve “Benzer görsel” diye işaretlenir. Tür ve renk sabit listelerden seçilir, serbest metin kabul edilmez.

Kişinin kendi çektiği kıyafet fotoğrafı düz zeminde bile olsa ütülenir, çünkü bütün parçalar aynı görünmelidir. Ayakkabı ve çanta düzgün çekilmişse olduğu gibi kesilir.

`productPicture` zayıf sonucu geri çevirir: kıyafette ince bir çengel ve en az 0,85 simetri, ayakkabıda tek parça hâlinde yatay bir görünüm aranır. Renk tonu fotoğraftan 0,09’dan fazla saparsa sonuç kullanılmaz. Ayrıntı değişimini (kaybolan bir fermuar gibi) denetim göremez.

- Ücretsiz plan günde 10.000 nöron verir; bu, bütün kullanıcılar için toplam yaklaşık 80–85 görseldir ve 00:00 UTC’de yenilenir. Bir parça çoğunlukla bir ya da iki, logo reddinde ve benzerinde en çok beş görsel harcar. Kişi başı günlük sınır 20’dir. Sınır dolunca ücret oluşmaz, temizlenmiş fotoğraf kalır.
- Model büyük marka logolu parçaları reddedebilir.
- Sonuç yapay zekâ çizimidir: küçük yazı, etiket, ince şerit, cep, kol ve yaka ayrıntısı değişebilir. Orijinal her zaman saklanır ve seçilebilir.
- Kesimde yarı saydam kalan yerlere fon rengi sızabilir. Vision kesimi gerçek iPhone’da sınanmalıdır.

## Başlangıç ürünleri

`assets/garments/` içindeki 14 görsel aynı modelle, yalnızca metinden üretildi; gerçek bir ürünün fotoğrafı değildir, marka veya logo taşımaz.
