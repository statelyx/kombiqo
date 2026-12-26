# Gün planı ve kombin panosu

Sayfaların yeri: docs/app-flow.md

- Gün planı (Kombin › Planım): Türkiye saatiyle tarih, başlangıç/dönüş saati, şehir, mekân, açık/kapalı alan ve etkinlik planı. Geceyi aşan saat aralığı desteklenir. Planlar cihazda/yedekte saklanır.
- İsteğe bağlı telefon takvimi: izin yalnızca düğmeye dokununca istenir; seçilen gündeki etkinlikler gösterilir, yalnızca kullanıcının seçtiği etkinlik forma aktarılır. Takvim metinleri sunucuya gönderilmez. Çok günlük etkinlikler günlük planlara ayrılmalıdır.
- MET Norway: mevcut Cloudflare Worker (`server/weather.mjs`) üzerinden, CC BY 4.0 atfıyla. Telefonlar MET'e doğrudan gitmez; MET'in kullanım koşulları mobil uygulamalardan bunu ister. Yer ya "Bulunduğum yer" (izinle, `src/location.ts`) ya da 81 ilden biridir (`src/cities.ts`, GeoNames koordinatları, CC BY 4.0). Worker her koordinat için yanıtı Expires süresince saklar, herkes için günde en fazla 20.000, bağlantı başına 1.000 kaynak isteği yapar; yeni tahmin alınamazsa 12 saate kadar eski tahmini alındığı saatle verir. Telefon son tahminini son saati geçene kadar (yaklaşık 9 gün) kullanır, aşağıya bak. Saatler Türkiye saatidir, yurt dışında da öyle gösterilir. 1.9.0 ve öncesi yalnızca 12 şehir adını gönderir, Worker onları da tanır. Yeni Worker, yeni sürüm yayımlanmadan önce panele konmalıdır.
- Saat aralığının tamamı güncel saatlik tahminle kapsanmıyorsa elle giriş sunulur. Sıcaklık, yağış ve rüzgâr kullanılır; hissedilen sıcaklık hesaplanmaz. Kayıtlı tahmin tarihsel bir anlık görüntüdür; düzenlemede yeniden istenir.
- MET yaklaşık 2,5 günden sonra altı saatlik adımlara geçer; `hoursOver()` (`src/day-planner.ts`) bu adımları o saatlere yayar, böylece Haftam'da yedi günün de havası görünür.
- **Kimse havayı beklemez** (`src/weather-client.ts`, `src/use-weather.ts`): son tahminler açılış resminin arkasında belleğe alınır (`loadWeather`), sayfalar `lastWeather` ile anında gösterir, yenisi arkada gelir. Bağlantı yoksa son tahmin kalır; 3 saatten eskiyse yanında ne zamana ait olduğu yazar (`ageNote`). Bağlantı gelince en geç 5 dakikada bir denenir, uygulamaya dönünce hemen. Sayfada `fetchWeather` beklenmez, `useForecast` kullanılır.
- Yeni tahmin görünen havayı değiştirir, kombini değiştirmez: `useSteady` kombinlerin seçildiği tahmini (`chosenWith`) uygulama arka plana geçene, gün değişene veya uzak bir yere gidilene kadar tutar.
- Uygulama kapalıyken `src/background-weather.ios.ts` (expo-background-task) havayı ve widget'ı yeniler. Zamanına iOS karar verir, çoğunlukla gece. Konuma bakmaz, son bilinen yeri kullanır. Kullanıcı uygulamayı yukarı kaydırıp kapatırsa çalışmaz. Yalnızca gerçek iPhone'da denenebilir.
- Bugün sayfasındaki giyim cümlesi (`advice`, `src/look.ts`) gösterilen kombine bakar; üstünde olmayan parçayı giyiyormuş gibi anlatmaz. Widget yalnızca havaya bakar.
- Anahtar ve yazı alanı için `src/controls.tsx` kullanılır; doğrudan react-native'den alınmaz.
- Kıyafetlerde sıcak tutma, mevsim ve yağmura uygunluk etiketleri. Eksik etiketlerde kullanıcıya bilgi verilir. Çamaşırdaki parçalar önerilmez. Soğuk/yağış/rüzgâr koşullarında mevcut uygun dış giyim eklenir. Öneriler cihazda hesaplanır.
- Kombin panosu: sürükleme, ölçek, döndürme, erişilebilir yön düğmeleri, üç hazır düzen, PNG dışa aktarma. iOS sistem paylaşım ekranı, web indirme. Düzen kombinle birlikte saklanır. Plandan düzenlenen kombin gün planına da kaydedilir.
- Valiz: her eşsiz kıyafet için kalıcı hazır/eksik işareti ve toplam; çamaşırdaki parça uyarısı.
- İlham: geçici fotoğraf, cihazdaki analizden ipuçları, kullanıcının kategori/renk/tarz onayı ve kendi gardırobundan üç etiket eşleşmesi. Birden fazla parça için aynı fotoğrafla ayrı eşleştirme yapılır. Birebir görsel benzerlik veya tüm görünümün otomatik anlaşılması iddiası yoktur.

Yeni native bağımlılıklar: expo-calendar, expo-sharing, react-native-view-shot. Yeni iOS derlemesi gerekir; mevcut kurulu TestFlight sürümüne web yenilemesiyle gelmez. Web takvim yerine elle planlama sunar.

Doğrulama: `npm run check`, `npm run export:web`; manuel web hava ve pano akışları. iOS takvim izni, ret akışı ve PNG paylaşımı fiziksel cihazda kontrol edilmelidir.

Kaynaklar: https://api.met.no/doc/TermsOfService · https://api.met.no/doc/License · https://docs.expo.dev/versions/v57.0.0/sdk/calendar/
