# Dengem: kalori, menü ve hedef adımları

Kod: `src/wellness.ts` (hesap), `src/avoid.ts` (yenmeyecekler), `src/food-catalog.ts` (kategoriler ve simgeler), `src/foods.ts` (besinler ve öğünler), `src/table.ts` (kişinin kendi sofrası), `src/moves.ts` (antrenmanlar), `src/wellness-setup.tsx` (üç adımlı sorular), `src/wellness-page.tsx` (ekran), `src/wellness-ui.tsx` (ortak parçalar).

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
Öğünlerin ayrı bir kalori değeri yoktur, toplamlar her zaman malzemelerden hesaplanır. Menü her gün farklı beşer seçeneğe bakar ve kalori ile protein hedefine en yakın dörtlüyü seçer. Yeni öğün eklerken testler her beslenme biçimi ve tek tek her kısıtlama için en az iki seçenek kaldığını denetler. Çok sayıda kısıtlama birlikte seçilip bir öğün boş kalırsa o öğün atlanır ve ekranda söylenir.

## Kişinin sofrası
- Kurulum normal bir günde yenenleri ve evde bulunan yiyecekleri sorar; ikisi de isteğe bağlıdır.
- Yazılan öğünler gün aşırı menüye girer, porsiyonları kalori hedefine göre ayarlanır. Kalan öğünlerde işaretlenen yiyeceklere en yakın tarifler seçilir.
- Tatlı, cips, gazlı içecek ve alkol kaydedilir ama menüye konmaz. Yenmeyecekler listesindekiler de konmaz.
- "Şimdiki düzenin" toplamı yalnızca en az üç öğün yazıldıysa hedefle karşılaştırılır.

## Antrenman ve süre tahmini
- Antrenmanlar iş saatleriyle çakışmaz; süre 10, 20, 30 veya 45 dakikadır. 18 yaş altına ve özel sağlık durumu olanlara plan verilmez.
- Yakılan enerji: (MET − 1) × kilo × saat. Dinlenirken zaten harcanan bölüm sayılmaz. MET aralıkları 2024 Adult Compendium'dan gelir.
- Süre bir aralıktır. Hızlı uç menünün ve yüksek yakımın tam etkisini, yavaş uç menü etkisinin %75'ini ve düşük yakımın %50'sini sayar. Bu paylar bizim varsayımımızdır; vücudun ortalama %28 telafi ettiğini bulan Careau 2021 yön gösterdi. Ekranda da yazar.
- Haftada 3 gün ve üzeri spor yaptığını söyleyenlerde antrenman süreyi kısaltmaz, çünkü günlük ihtiyaçta zaten sayılmıştır.
- Süre yalnızca kilo hedefi olanlara gösterilir. "Daha sıkı" hedefi için tarih verilmez.

## Yenmeyecekler
- Liste `src/avoid.ts` içindedir. Anahtarlar kullanıcının kaydında saklanır, adları değiştirilmemeli.
- Seçilenler menüden çıkar; eklenen yemeğin tarifinde varsa uyarı görünür.
- Hardal, kereviz, acı bakla ve yumuşakçalar listede yok: kereviz ve midye bazı tariflerde kayıtlı ama hepsinde izlenmiyor, sunmak yanlış güven verirdi. Ekranda etiketi okuma uyarısı vardır, kaldırılmamalı.

## Besin değerlerinin kaynağı
- Tek tek besinler: USDA FoodData Central SR Legacy (kamu malı). Her kayıtta `fdc` numarası vardır; `node scripts/check-foods.mjs <klasör>` değerleri indirilen listeyle karşılaştırır.
- Kaşar ve sucuk listede yok; en yakın ürünle (provolone, kuru salam) hesaplanır ve ekranda "tahmin" diye görünür.
- Türk yemekleri (`src/dishes.ts`): bizim yazdığımız tipik tarifin malzeme toplamı. Laboratuvar ölçümü değildir. Ekranda aralık gösterilir: ev yemeklerinde ±%20, çorba, hamur işi, döner, kızartma ve tatlılarda ±%30. Bu paylar da bizim varsayımımızdır.
- TürKomp kullanılmaz: sitesinde tüm hakları saklıdır, ticari kullanım TÜBİTAK ile ayrı sözleşme ister. İzin alınmadan değer kopyalanmamalı.
- Yazıyla giriş (`src/meal-text.ts`) cihazda çalışır. Tanınmayan kelime sessizce atlanmaz, kullanıcıya gösterilir. Adın yalnızca bir parçası tanınıyorsa ("perde pilavı") tahmin yürütülmez, adın tamamı sorulur. Kısa kelimelerde aynı uzunlukta yazım hatası düzeltilmez: "türlü" ile "turşu" karışıyordu. Birimsiz 50 ve üzeri sayı gram sayılır ("200 pilav"), 12 porsiyondan fazlası sorulur. Bir tanenin ağırlığı (`Food.one`, `Item.one`) bizim tipik ev ölçümüzdür, USDA değeri değildir.

## App Store
- Uygulama kategorisi Sağlık ve Fitness yapılırsa App Store Connect'te "Regulated Medical Devices" beyanı istenir. Kombiqo tıbbi cihaz değildir.
- Yaş derecelendirmesindeki tıbbi/sağlık konuları sorusu bu bölüme göre yeniden yanıtlanmalıdır.
- Veri cihazdan çıkmadığı için gizlilik etiketinde sağlık verisi "toplanıyor" sayılmaz. Bu değişirse etiket de değişmelidir.
