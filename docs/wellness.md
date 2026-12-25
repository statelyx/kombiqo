# Dengem: kalori, menü ve hedef adımları

Kod: `src/wellness.ts` (hesap), `src/avoid.ts` (yenmeyecekler), `src/food-catalog.ts` (kategoriler ve simgeler), `src/foods.ts` (besinler ve öğünler), `src/wellness-page.tsx` (ekran).

## Hesap
- Dinlenme enerjisi: Mifflin-St Jeor. Cinsiyet belirtilmezse iki sabitin ortası (-78) kullanılır.
- Günlük ihtiyaç: dinlenme enerjisi × 1,2 / 1,375 / 1,55 / 1,725.
- Kilo verme: haftada 0,25 veya 0,5 kg (1 kg ≈ 7.700 kcal). Kas: günde +250 kcal. Diğer hedefler: koruma.
- Protein: 1,6 g/kg (koruma hedefinde 1,2), en fazla BKİ 25'e denk gelen kilo üzerinden. Yağ enerjinin %30'u, kalan karbonhidrat.

## Bilerek konan sınırlar
Bunlar kullanıcının güvenliği ve App Store 1.4.1 için var; kaldırmadan önce düşün.
- 18 yaş altına ve özel sağlık durumu işaretleyenlere kalori, kilo hedefi veya menü gösterilmez.
- Hedef kilo BKİ 18,5'in altına inemez. Kilo alma hedefi BKİ 30'u geçemez.
- Kalori hedefi 1.200 (kadın) / 1.500 (diğer) altına ve günlük ihtiyacın %75'inin altına inmez.
- Yöntem, kaynaklar ve doktora danışma notu ekranda görünür.

## Öğünler
Öğünlerin ayrı bir kalori değeri yoktur, toplamlar her zaman malzemelerden hesaplanır. Menü her gün farklı üçer seçeneğe bakar ve kalori ile protein hedefine en yakın dörtlüyü seçer. Yeni öğün eklerken testler her beslenme biçimi ve tek tek her kısıtlama için en az iki seçenek kaldığını denetler. Çok sayıda kısıtlama birlikte seçilip bir öğün boş kalırsa o öğün atlanır ve ekranda söylenir.

## Yenmeyecekler
- Liste `src/avoid.ts` içindedir. Anahtarlar kullanıcının kaydında saklanır, adları değiştirilmemeli.
- Seçilenler menüden çıkar; eklenen yemeğin tarifinde varsa uyarı görünür.
- Hardal, kereviz, acı bakla ve yumuşakçalar listede yok: malzeme kayıtlarımız bunları izlemiyor, sunmak yanlış güven verirdi. Ekranda etiketi okuma uyarısı vardır, kaldırılmamalı.

## Besin değerlerinin kaynağı
- Tek tek besinler: USDA FoodData Central SR Legacy (kamu malı). Her kayıtta `fdc` numarası vardır; `node scripts/check-foods.mjs <klasör>` değerleri indirilen listeyle karşılaştırır.
- Kaşar ve sucuk listede yok; en yakın ürünle (provolone, kuru salam) hesaplanır ve ekranda "tahmin" diye görünür.
- Türk yemekleri (`src/dishes.ts`): bizim yazdığımız tipik tarifin malzeme toplamı. Laboratuvar ölçümü değildir. Ekranda aralık gösterilir: ev yemeklerinde ±%20, çorba, hamur işi, döner, kızartma ve tatlılarda ±%30. Bu paylar da bizim varsayımımızdır.
- TürKomp kullanılmaz: sitesinde tüm hakları saklıdır, ticari kullanım TÜBİTAK ile ayrı sözleşme ister. İzin alınmadan değer kopyalanmamalı.
- Yazıyla giriş (`src/meal-text.ts`) cihazda çalışır. Tanınmayan kelime sessizce atlanmaz, kullanıcıya gösterilir.

## App Store
- Uygulama kategorisi Sağlık ve Fitness yapılırsa App Store Connect'te "Regulated Medical Devices" beyanı istenir. Kombiqo tıbbi cihaz değildir.
- Yaş derecelendirmesindeki tıbbi/sağlık konuları sorusu bu bölüme göre yeniden yanıtlanmalıdır.
- Veri cihazdan çıkmadığı için gizlilik etiketinde sağlık verisi "toplanıyor" sayılmaz. Bu değişirse etiket de değişmelidir.
