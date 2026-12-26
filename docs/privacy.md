# Kombiqo — veri davranışı

Bu belge mevcut uygulamanın teknik veri davranışını açıklar; mağaza gizlilik formu hazırlanırken mevcut sürüm esas alınmalıdır.

- Kıyafet fotoğrafları, renk/tarz seçimleri, gardırop ve kayıtlı kombinler cihazda tutulur.
- Fotoğraf stüdyosu desteklenen iPhone'larda Apple Vision ile cihaz üzerinde çalışır; fotoğraflar Kombiqo sunucusuna veya harici yapay zekâ API'sine yüklenmez.
- Uygulamada hesap, reklam SDK'sı, kullanıcı davranışı analitiği veya bulut eşitleme yoktur.
- Kamera yalnızca kullanıcı kamerayla fotoğraf çekmeyi seçtiğinde istenir. Galeri seçimi sistem fotoğraf seçicisiyle yapılır.
- Bir ürün silindiğinde ilişkili kayıtlı kombinler kaldırılır; fotoğraf dosyaları yeni gardırop kaydı başarıyla yazıldıktan sonra temizlenir.
- Uygulamanın silinmesi veya tarayıcı verilerinin temizlenmesi verileri kaybettirebilir. İşletim sisteminin yedekleme davranışı cihaz ayarlarına bağlıdır.
- TestFlight/Apple'ın kendi tanılama ve dağıtım süreçleri uygulamanın yerel kayıt mekanizmasından ayrıdır.

Kullanıcıya dönük metin `docs/gizlilik.html`, destek sayfası `docs/destek.html` dosyasındadır. Uygulama bu sayfalara `src/links.ts` üzerinden bağlanır. Sayfalar https://kombiqo.statelyx.workers.dev adresinde yayındadır; `docs/` değişince `node scripts/build-site.mjs` çıktısı Cloudflare'deki `kombiqo` Worker'ına yeniden konmalıdır.

## İsteğe bağlı akıllı ekleme

Cihazdaki Vision ve renk analizi fotoğrafı dışarı göndermez. Sonuçlar kısa süreli bellekte tutulur; kullanıcı kabul etmeden gardırop değiştirilmez. Cloudflare Workers AI çevrimiçi servisi yapılandırılmıştır; gönderim anahtarı varsayılan olarak kapalıdır. Kullanıcı açıkça izin verirse (seçim cihazda saklanır, Ayarlar'dan kapatılabilir) yalnızca seçilen küçültülmüş fotoğraf, ekranda belirtilen analiz sağlayıcılarına aracı sunucu üzerinden gönderilir; profil ve gardırop gönderilmez. Aracı sunucu fotoğraf dosyası/gövde logu tutmaz; sonuç önbelleği en fazla bir saattir. Kota kontrolü için güne göre özetlenmiş IP sayacı Cloudflare Durable Object içinde tutulur; ertesi gün yenilenir. Harici sağlayıcının veri işlemesi kendi koşullarına tabidir. Uygulama düzeyinde onay geri alınması sonraki işlemleri durdurur; daha önce gönderilen verilerin sağlayıcıdaki saklanmasını geri almaz.


## Gün planı, hava ve paylaşım
Gün planları ve seçilerek aktarılan telefon takvimi bilgileri cihazda saklanır; buluta gönderilmez. Takvim izni yalnızca kullanıcı ilgili özelliği açarsa istenir. Hava tahmini için seçilen il merkezinin adı ve koordinatı ya da kullanıcı "Bulunduğum yer"i seçip izin verdiyse telefonun 0,05 dereceye (yaklaşık 5 km) yuvarlanmış koordinatı Cloudflare üzerindeki `kombiqo-analysis` Worker'ına gider; Worker MET Norway'e yalnızca koordinatı iletir. Konum yalnızca uygulama kullanılırken ve yaklaşık doğrulukla istenir (`NSLocationDefaultAccuracyReduced`). Yerin adı aynı yuvarlanmış koordinatla Apple'dan (CLGeocoder) alınır. Son 10 yer telefonda `kombiqo-places` anahtarında durur, yedeğe koordinat girmez, "Tüm verilerimi sil" ile silinir. Worker tahminleri koordinata göre saklar ve iki gün istenmeyenleri siler; istek başına IP sayacı yalnızca bellektedir. App Store gizlilik yanıtı: Yaklaşık konum (Coarse Location), App Functionality, kimliğe bağlı değil, izleme için kullanılmıyor. İlham fotoğrafı cihazda analiz edilir ve bu akışta harici analiz servisine gönderilmez. Kombin PNG dosyası yalnızca kullanıcı paylaşım işlemini seçtiğinde sistem paylaşım ekranına verilir.


## Dengem (kilo ve beslenme)
Karşılamada söylenen boy ve kilo, Dengem planı kurulana kadar profilde (`profile.body`), plan kurulunca yalnızca Dengem kaydında durur. Söylemek zorunlu değildir; plan yokken Profil → Kişisel bilgilerim içinde boş bırakılarak silinir.
Boy, kilo geçmişi, yaş, cinsiyet, hedef, beslenme tercihi, özel sağlık durumu işareti, alışılmış öğünler, iş saatleri, antrenman planı ve günlük kayıtlar gardıropla aynı yerel kayıtta tutulur; hiçbir sunucuya gönderilmez. AsyncStorage iOS'ta varsayılan olarak iCloud yedeğinin dışındadır (`RCTAsyncStorageExcludeFromBackup` ayarı değiştirilmemeli; App Store 5.1.3(ii)). HealthKit kullanılmaz. Kullanıcının aldığı yedek bu kayıtları içerir. Dengem sayfasından ayrıca silinebilir.


## Sana yakışan renkler
Seçilen ten, saç ve göz rengi ile kumaş cevapları `profile.coloring` içinde, yerel kayıtta durur; hiçbir sunucuya gönderilmez, yedeğe girer, sayfasından silinir. İsteğe bağlı özçekim yalnızca ekranda gösterilir: kayda, yedeğe ve hiçbir sunucuya girmez; seçicinin önbellekteki kopyası sayfa kapanınca silinir (`src/selfie.native.ts`). Uygulama fotoğraftan ten rengi okumaz, yüz tanıma yapmaz.


## Sağlık (ilaç ve vitamin programı)
İlaç, vitamin ve takviyelerin adı, miktarı, günleri, saatleri ve işaretlenen dozlar aynı yerel kayıtta tutulur; hiçbir sunucuya gönderilmez. Hatırlatmalar yerel bildirimdir. Kullanıcının aldığı yedek bu kayıtları içerir. Sağlık bölümünden ayrıca silinebilir.
