import { FOODS } from './foods';

// Turkish dishes as one served portion, listed ingredient by ingredient. A dish has no calorie value of
// its own: it is always the sum of these ingredients, so every number can be traced back and shown.
// The amounts are our own typical home or restaurant recipe, not a measurement. That is why the app shows
// a range: `spread` is how far a real plate may reasonably be from this recipe (.2 unless set).
// `piece` is the weight of one piece for dishes people count ("5 köfte", "3 dolma").
export type Dish = { name: string; also?: string[]; parts: [food: string, grams: number][]; piece?: number; spread?: number };
const LOOSE = .3; // Restaurant or bakery food: fat and size vary a lot from place to place.

export const DISHES: Record<string, Dish> = {
  // Baklagiller
  kuruFasulye: { name: 'Kuru fasulye yemeği', also: ['kuru fasulye', 'kurufasulye', 'kuru', 'fasulye yemegi', 'fasulye'], parts: [['fasulye', 150], ['sogan', 25], ['salca', 10], ['aycicek', 9], ['su', 60]] },
  etliKuru: { name: 'Etli kuru fasulye', also: ['etli kuru', 'etli fasulye'], parts: [['fasulye', 140], ['dana', 40], ['sogan', 25], ['salca', 10], ['aycicek', 9], ['su', 55]] },
  zeytinyagliFasulye: { name: 'Zeytinyağlı kuru fasulye', also: ['zeytinyagli fasulye', 'fasulye pilaki'], parts: [['fasulye', 130], ['sogan', 25], ['havuc', 25], ['zeytinyagi', 13], ['su', 40]] },
  nohutYemegi: { name: 'Nohut yemeği', also: ['nohut'], parts: [['nohut', 150], ['sogan', 25], ['salca', 10], ['aycicek', 9], ['su', 60]] },
  etliNohut: { name: 'Etli nohut', parts: [['nohut', 140], ['dana', 40], ['sogan', 25], ['salca', 10], ['aycicek', 9], ['su', 55]] },
  yesilMercimek: { name: 'Yeşil mercimek yemeği', also: ['mercimek yemegi', 'yesil mercimek'], parts: [['mercimek', 150], ['sogan', 25], ['havuc', 20], ['salca', 8], ['aycicek', 9], ['su', 60]] },
  barbunya: { name: 'Zeytinyağlı barbunya', also: ['barbunya', 'barbunya pilaki', 'pilaki'], parts: [['fasulye', 130], ['sogan', 25], ['havuc', 25], ['domates', 30], ['zeytinyagi', 13], ['su', 20]] },
  piyaz: { name: 'Piyaz', parts: [['fasulye', 120], ['sogan', 25], ['domates', 30], ['maydanoz', 5], ['zeytinyagi', 10]] },
  mercimekKofte: { name: 'Mercimek köftesi', parts: [['mercimek', 65], ['bulgur', 65], ['sogan', 15], ['salca', 6], ['maydanoz', 5], ['aycicek', 7]], piece: 27 },
  humus: { name: 'Humus', parts: [['nohut', 70], ['susam', 12], ['zeytinyagi', 8], ['su', 10]] },

  // Pilav ve hamur işi
  pilav: { name: 'Pirinç pilavı', also: ['pilav', 'sade pilav', 'tereyagli pilav', 'sehriyeli pilav'], parts: [['pirinc', 170], ['tereyagi', 6], ['aycicek', 4]] },
  bulgurPilavi: { name: 'Bulgur pilavı', also: ['bulgur'], parts: [['bulgur', 170], ['sogan', 15], ['domates', 20], ['aycicek', 9]] },
  nohutluPilav: { name: 'Nohutlu pilav', parts: [['pirinc', 170], ['nohut', 40], ['tereyagi', 6], ['aycicek', 5]] },
  tavukluPilav: { name: 'Tavuklu pilav', also: ['pilav ustu tavuk', 'tavuk pilav'], parts: [['pirinc', 190], ['nohut', 25], ['tavuk', 50], ['tereyagi', 6], ['aycicek', 6]] },
  icPilav: { name: 'İç pilav', parts: [['pirinc', 160], ['kuruUzum', 8], ['fistik', 6], ['sogan', 15], ['tereyagi', 6], ['aycicek', 6]] },
  makarnaYagli: { name: 'Yağlı makarna', also: ['makarna', 'sade makarna', 'spagetti'], parts: [['makarnaSade', 200], ['aycicek', 9]] },
  makarnaSoslu: { name: 'Domates soslu makarna', also: ['soslu makarna', 'salcali makarna'], parts: [['makarnaSade', 200], ['domates', 80], ['salca', 10], ['aycicek', 10]] },
  makarnaKiymali: { name: 'Kıymalı makarna', also: ['bolonez makarna', 'bolonez'], parts: [['makarnaSade', 200], ['kiyma', 50], ['domates', 60], ['sogan', 20], ['aycicek', 9]] },
  makarnaKremali: { name: 'Kremalı mantarlı makarna', also: ['kremali makarna', 'tavuklu makarna', 'fettucine'], parts: [['makarnaSade', 200], ['krema', 50], ['mantar', 40], ['tereyagi', 8]], spread: LOOSE },
  manti: { name: 'Mantı', parts: [['un', 65], ['kiyma', 40], ['yogurt', 100], ['tereyagi', 10], ['su', 60]], spread: LOOSE },
  borekPeynirli: { name: 'Peynirli börek', also: ['borek', 'su boregi', 'tepsi boregi', 'kol boregi'], parts: [['yufka', 80], ['beyazPeynir', 30], ['yumurta', 12], ['sut', 25], ['aycicek', 12]], spread: LOOSE },
  borekKiymali: { name: 'Kıymalı börek', parts: [['yufka', 80], ['kiyma', 35], ['sogan', 20], ['yumurta', 12], ['sut', 20], ['aycicek', 12]], spread: LOOSE },
  borekIspanakli: { name: 'Ispanaklı börek', parts: [['yufka', 80], ['ispanak', 50], ['sogan', 15], ['yumurta', 12], ['sut', 20], ['aycicek', 12]], spread: LOOSE },
  borekPatatesli: { name: 'Patatesli börek', parts: [['yufka', 80], ['patates', 50], ['sogan', 15], ['yumurta', 12], ['sut', 20], ['aycicek', 12]], spread: LOOSE },
  misirEkmegi: { name: 'Mısır ekmeği', parts: [['misirUnu', 35], ['yogurt', 15], ['yumurta', 5], ['aycicek', 4], ['su', 15]], spread: LOOSE },
  sigara: { name: 'Sigara böreği', parts: [['yufka', 60], ['beyazPeynir', 32], ['aycicek', 16]], piece: 27, spread: LOOSE },
  gozleme: { name: 'Peynirli gözleme', also: ['gozleme', 'ispanakli gozleme'], parts: [['un', 75], ['beyazPeynir', 45], ['maydanoz', 5], ['tereyagi', 10], ['su', 35]], spread: LOOSE },
  pogaca: { name: 'Poğaça', parts: [['un', 38], ['beyazPeynir', 10], ['aycicek', 9], ['yogurt', 10], ['yumurta', 4]], spread: LOOSE },
  acma: { name: 'Açma', parts: [['un', 50], ['aycicek', 12], ['sut', 20], ['seker', 4]], spread: LOOSE },
  simit: { name: 'Simit', parts: [['un', 70], ['susam', 13], ['seker', 4], ['su', 28]], spread: .2 },
  tostKasarli: { name: 'Kaşarlı tost', also: ['tost'], parts: [['beyazEkmek', 80], ['kasar', 40], ['tereyagi', 6]] },
  tostKarisik: { name: 'Karışık tost', also: ['sucuklu tost'], parts: [['beyazEkmek', 80], ['kasar', 30], ['sucuk', 25], ['tereyagi', 6]] },
  lahmacun: { name: 'Lahmacun', parts: [['un', 62], ['kuzuKiyma', 35], ['domates', 25], ['sogan', 20], ['biber', 10], ['maydanoz', 5], ['aycicek', 3], ['su', 25]], spread: LOOSE },
  pideKiymali: { name: 'Kıymalı pide', also: ['etli pide', 'kusbasili pide', 'etli ekmek'], parts: [['un', 130], ['kuzuKiyma', 80], ['sogan', 25], ['domates', 25], ['tereyagi', 8], ['su', 65]], spread: LOOSE },
  pideKasarli: { name: 'Kaşarlı pide', also: ['peynirli pide', 'sucuklu pide'], parts: [['un', 130], ['kasar', 90], ['tereyagi', 8], ['su', 65]], spread: LOOSE },

  // Çorbalar (bir kase)
  mercimekCorbasi: { name: 'Mercimek çorbası', also: ['suzme mercimek'], parts: [['mercimek', 85], ['sogan', 12], ['havuc', 12], ['un', 3], ['aycicek', 10], ['su', 140]], spread: LOOSE },
  ezogelin: { name: 'Ezogelin çorbası', also: ['ezogelin'], parts: [['mercimek', 70], ['bulgur', 25], ['pirinc', 10], ['sogan', 12], ['salca', 6], ['aycicek', 10], ['su', 130]], spread: LOOSE },
  tarhana: { name: 'Tarhana çorbası', also: ['tarhana'], parts: [['un', 20], ['yogurt', 25], ['salca', 5], ['tereyagi', 9], ['su', 200]], spread: LOOSE },
  yayla: { name: 'Yayla çorbası', also: ['yayla', 'yogurt corbasi'], parts: [['yogurt', 80], ['pirinc', 35], ['un', 5], ['tereyagi', 9], ['su', 125]], spread: LOOSE },
  domatesCorbasi: { name: 'Domates çorbası', parts: [['domates', 120], ['salca', 8], ['un', 9], ['tamSut', 50], ['tereyagi', 8], ['su', 60]], spread: LOOSE },
  tavukCorbasi: { name: 'Tavuk çorbası', also: ['sehriye corbasi', 'tavuk suyu corba'], parts: [['tavuk', 30], ['makarnaSade', 35], ['un', 4], ['tereyagi', 7], ['su', 175]], spread: LOOSE },
  iskembeCorbasi: { name: 'İşkembe çorbası', also: ['iskembe'], parts: [['iskembe', 70], ['un', 7], ['yumurta', 5], ['tereyagi', 8], ['su', 165]], spread: LOOSE },
  sebzeCorbasi: { name: 'Sebze çorbası', also: ['brokoli corbasi', 'mantar corbasi', 'corba'], parts: [['patates', 40], ['havuc', 30], ['brokoli', 40], ['un', 6], ['tamSut', 30], ['tereyagi', 7], ['su', 100]], spread: LOOSE },

  // Et, tavuk, balık
  kofte: { name: 'Izgara köfte', also: ['kofte', 'kasap kofte', 'inegol kofte'], parts: [['kiyma', 100], ['beyazEkmek', 12], ['sogan', 12], ['aycicek', 3]], piece: 25 },
  kuruKofte: { name: 'Kuru köfte', also: ['kizarmis kofte', 'anne koftesi'], parts: [['kiyma', 90], ['beyazEkmek', 18], ['sogan', 12], ['yumurta', 8], ['aycicek', 10]], piece: 25 },
  cigKofte: { name: 'Çiğ köfte dürüm (etsiz)', also: ['cig kofte', 'cig kofte durum', 'etsiz cig kofte'], parts: [['bulgur', 110], ['salca', 25], ['sogan', 10], ['aycicek', 8], ['marul', 20], ['pide', 50]], spread: LOOSE },
  kofteEkmek: { name: 'Köfte ekmek', also: ['ekmek arasi kofte', 'yarim ekmek kofte'], parts: [['beyazEkmek', 100], ['kiyma', 80], ['domates', 30], ['sogan', 15], ['aycicek', 3]], spread: LOOSE },
  suluKofte: { name: 'Sulu köfte', also: ['eksili kofte', 'izmir kofte', 'terbiyeli kofte'], parts: [['kiyma', 80], ['pirinc', 20], ['patates', 60], ['havuc', 20], ['salca', 6], ['aycicek', 8], ['su', 100]], spread: LOOSE },
  icliKofte: { name: 'İçli köfte', parts: [['bulgur', 45], ['un', 8], ['kiyma', 22], ['sogan', 15], ['ceviz', 4], ['aycicek', 9]], piece: 103, spread: LOOSE },
  adana: { name: 'Adana kebap', also: ['urfa kebap', 'adana', 'urfa', 'kebap'], parts: [['kuzuKiyma', 130], ['biber', 40], ['domates', 50], ['pide', 40]], spread: LOOSE },
  adanaDurum: { name: 'Adana dürüm', also: ['urfa durum', 'kebap durum', 'kofte durum'], parts: [['pide', 90], ['kuzuKiyma', 90], ['domates', 30], ['sogan', 15], ['maydanoz', 5]], spread: LOOSE },
  beyti: { name: 'Beyti', also: ['beyti kebap', 'beyti sarma'], parts: [['kuzuKiyma', 130], ['pide', 60], ['yogurt', 60], ['salca', 10], ['tereyagi', 10]], spread: LOOSE },
  aliNazik: { name: 'Ali nazik', also: ['ali nazik kebap', 'alinazik'], parts: [['patlican', 130], ['yogurt', 90], ['kuzuKiyma', 90], ['tereyagi', 10]], spread: LOOSE },
  hunkarBegendi: { name: 'Hünkar beğendi', parts: [['patlican', 130], ['tamSut', 60], ['un', 8], ['kasar', 12], ['tereyagi', 12], ['dana', 90], ['domates', 30], ['sogan', 15]], spread: LOOSE },
  kuzuTandir: { name: 'Kuzu tandır', also: ['tandir', 'firinda kuzu', 'buryan'], parts: [['kuzu', 140], ['tereyagi', 10]], spread: LOOSE },
  tantuni: { name: 'Tantuni dürüm', also: ['tantuni', 'et tantuni'], parts: [['pide', 70], ['dana', 80], ['aycicek', 12], ['domates', 30], ['sogan', 15], ['maydanoz', 5]], spread: LOOSE },
  iskender: { name: 'İskender', also: ['iskender kebap'], parts: [['kuzuKiyma', 60], ['dana', 60], ['pide', 80], ['yogurt', 80], ['salca', 15], ['tereyagi', 20]], spread: LOOSE },
  donerEt: { name: 'Et döner (porsiyon)', also: ['et doner', 'doner', 'doner porsiyon'], parts: [['kuzuKiyma', 50], ['dana', 50]], spread: LOOSE },
  donerTavuk: { name: 'Tavuk döner (porsiyon)', also: ['tavuk doner'], parts: [['tavukBut', 80], ['tavukDerili', 30], ['aycicek', 4]], spread: LOOSE },
  durumEt: { name: 'Et döner dürüm', also: ['doner durum', 'et durum', 'durum', 'yarim ekmek doner', 'ekmek arasi doner', 'yarim ekmek et doner'], parts: [['pide', 90], ['kuzuKiyma', 40], ['dana', 40], ['domates', 30], ['marul', 15], ['sogan', 10]], spread: LOOSE },
  durumTavuk: { name: 'Tavuk döner dürüm', also: ['tavuk durum', 'yarim ekmek tavuk doner', 'ekmek arasi tavuk doner', 'ekmek arasi tavuk'], parts: [['pide', 90], ['tavukBut', 60], ['tavukDerili', 20], ['domates', 30], ['marul', 15], ['mayonez', 10], ['aycicek', 4]], spread: LOOSE },
  sis: { name: 'Et şiş', also: ['sis kebap', 'kuzu sis', 'cop sis'], parts: [['kuzu', 120], ['aycicek', 5], ['biber', 30], ['domates', 40]] },
  tavukSis: { name: 'Tavuk şiş', also: ['tavuk izgara', 'izgara tavuk'], parts: [['tavuk', 130], ['aycicek', 6], ['biber', 30], ['domates', 40]] },
  tavukSote: { name: 'Tavuk sote', parts: [['tavuk', 100], ['biber', 40], ['domates', 60], ['sogan', 30], ['aycicek', 10]] },
  tavukFirin: { name: 'Fırında tavuk ve patates', also: ['firinda tavuk', 'firin tavuk'], parts: [['tavukDerili', 130], ['patates', 120], ['aycicek', 7]] },
  schnitzel: { name: 'Tavuk şinitzel', also: ['sinitzel', 'schnitzel'], parts: [['tavuk', 100], ['un', 20], ['yumurta', 12], ['aycicek', 14]], spread: LOOSE },
  etSote: { name: 'Et sote', also: ['kavurma', 'sac kavurma', 'tas kebabi', 'et yemegi'], parts: [['dana', 100], ['biber', 30], ['domates', 50], ['sogan', 30], ['aycicek', 11]], spread: LOOSE },
  etliPatates: { name: 'Etli patates yemeği', also: ['patates yemegi', 'kiymali patates'], parts: [['patates', 180], ['dana', 45], ['sogan', 25], ['salca', 8], ['aycicek', 9], ['su', 50]] },
  hamsiTava: { name: 'Hamsi tava', also: ['hamsi', 'balik tava'], parts: [['hamsi', 150], ['un', 18], ['aycicek', 15]], spread: LOOSE },
  balikIzgara: { name: 'Izgara balık', also: ['balik', 'levrek izgara', 'cupra', 'izgara levrek'], parts: [['levrek', 150], ['zeytinyagi', 7]] },
  midyeDolma: { name: 'Midye dolma', parts: [['midye', 35], ['pirinc', 75], ['sogan', 10], ['zeytinyagi', 6]], piece: 18, spread: LOOSE },
  balikEkmek: { name: 'Balık ekmek', parts: [['beyazEkmek', 120], ['levrek', 90], ['sogan', 20], ['marul', 15], ['aycicek', 10]], spread: LOOSE },

  // Sebze yemekleri
  tazeFasulyeZy: { name: 'Zeytinyağlı taze fasulye', also: ['taze fasulye', 'yesil fasulye'], parts: [['tazeFasulye', 170], ['domates', 50], ['sogan', 25], ['zeytinyagi', 12]] },
  turlu: { name: 'Türlü', also: ['turlu yemegi', 'sebze turlusu', 'etli turlu'], parts: [['patlican', 60], ['kabak', 50], ['patates', 60], ['tazeFasulye', 40], ['biber', 20], ['domates', 50], ['sogan', 20], ['aycicek', 12]], spread: LOOSE },
  kiymaliTazeFasulye: { name: 'Etli taze fasulye', also: ['kiymali taze fasulye'], parts: [['tazeFasulye', 170], ['dana', 35], ['domates', 40], ['sogan', 25], ['aycicek', 9]] },
  enginarZy: { name: 'Zeytinyağlı enginar', parts: [['enginar', 120], ['havuc', 25], ['patates', 30], ['bezelye', 20], ['zeytinyagi', 12]] },
  kerevizZy: { name: 'Zeytinyağlı kereviz', also: ['kereviz', 'kereviz yemegi'], parts: [['kereviz', 170], ['havuc', 30], ['patates', 30], ['zeytinyagi', 12]] },
  karniyarik: { name: 'Karnıyarık', parts: [['patlican', 170], ['kiyma', 45], ['sogan', 30], ['domates', 40], ['biber', 10], ['aycicek', 18]], spread: LOOSE },
  imambayildi: { name: 'İmambayıldı', also: ['imam bayildi'], parts: [['patlican', 180], ['sogan', 50], ['domates', 50], ['zeytinyagi', 22]], spread: LOOSE },
  musakka: { name: 'Musakka', also: ['patlican musakka'], parts: [['patlican', 150], ['kiyma', 45], ['sogan', 25], ['domates', 50], ['aycicek', 17]], spread: LOOSE },
  biberDolma: { name: 'Etli biber dolması', also: ['biber dolmasi', 'dolma', 'etli dolma', 'kabak dolmasi'], parts: [['biber', 100], ['pirinc', 75], ['kiyma', 35], ['sogan', 25], ['salca', 6], ['aycicek', 9]], piece: 125 },
  yaprakSarma: { name: 'Zeytinyağlı yaprak sarma', also: ['yaprak sarma', 'sarma', 'yalanci dolma'], parts: [['yaprak', 25], ['pirinc', 95], ['sogan', 25], ['kuruUzum', 3], ['zeytinyagi', 12]], piece: 20 },
  lahanaSarma: { name: 'Etli lahana sarması', also: ['lahana sarmasi', 'lahana dolmasi', 'etli sarma'], parts: [['lahana', 90], ['pirinc', 60], ['kiyma', 35], ['sogan', 20], ['salca', 5], ['aycicek', 9]], piece: 37 },
  ispanakYemegi: { name: 'Ispanak yemeği', also: ['ispanak', 'kiymali ispanak'], parts: [['ispanak', 220], ['sogan', 25], ['pirinc', 20], ['kiyma', 20], ['aycicek', 9]] },
  bamyaYemegi: { name: 'Bamya yemeği', also: ['bamya', 'etli bamya'], parts: [['bamya', 170], ['dana', 30], ['domates', 50], ['sogan', 20], ['aycicek', 9]] },
  bezelyeYemegi: { name: 'Bezelye yemeği', also: ['bezelye', 'etli bezelye'], parts: [['bezelye', 130], ['patates', 35], ['havuc', 25], ['sogan', 20], ['salca', 6], ['aycicek', 9], ['su', 35]] },
  pirasaYemegi: { name: 'Zeytinyağlı pırasa', also: ['pirasa', 'pirasa yemegi'], parts: [['pirasa', 170], ['havuc', 30], ['pirinc', 25], ['zeytinyagi', 12]] },
  kabakYemegi: { name: 'Kabak yemeği', parts: [['kabak', 200], ['sogan', 20], ['domates', 40], ['pirinc', 15], ['aycicek', 9]] },
  karnabaharYemegi: { name: 'Karnabahar yemeği', parts: [['karnabahar', 180], ['kiyma', 20], ['sogan', 20], ['salca', 6], ['aycicek', 9]] },
  mucver: { name: 'Mücver', also: ['kabak mucver'], parts: [['kabak', 80], ['un', 20], ['yumurta', 25], ['beyazPeynir', 12], ['aycicek', 13]], piece: 50, spread: LOOSE },
  kizartma: { name: 'Karışık sebze kızartması', also: ['sebze kizartmasi', 'patlican kizartmasi', 'biber kizartmasi', 'kizartma', 'saksuka'], parts: [['patlican', 90], ['kabak', 50], ['biber', 40], ['domates', 50], ['aycicek', 20]], spread: LOOSE },
  patatesPure: { name: 'Patates püresi', also: ['pure'], parts: [['patates', 170], ['tamSut', 35], ['tereyagi', 8]] },
  kumpir: { name: 'Kumpir', parts: [['patates', 350], ['tereyagi', 15], ['kasar', 40], ['misir', 30], ['sosis', 30], ['mayonez', 20], ['ketcap', 15]], spread: LOOSE },

  // Kahvaltı, salata, meze
  menemen: { name: 'Menemen', parts: [['yumurta', 100], ['domates', 120], ['biber', 40], ['aycicek', 9]] },
  sahanda: { name: 'Sahanda yumurta', also: ['yagda yumurta', 'tavada yumurta'], parts: [['yumurta', 100], ['tereyagi', 8]], piece: 54 },
  omlet: { name: 'Omlet', also: ['sade omlet'], parts: [['yumurta', 100], ['tamSut', 15], ['tereyagi', 8]] },
  kiymaliYumurta: { name: 'Kıymalı yumurta', parts: [['yumurta', 100], ['kiyma', 50], ['sogan', 20], ['tereyagi', 6]], spread: LOOSE },
  sucukluYumurta: { name: 'Sucuklu yumurta', parts: [['yumurta', 100], ['sucuk', 40], ['tereyagi', 4]], spread: LOOSE },
  cilbir: { name: 'Çılbır', parts: [['yumurta', 100], ['yogurt', 120], ['tereyagi', 9]] },
  kuymak: { name: 'Kuymak', also: ['mihlama', 'muhlama'], parts: [['un', 20], ['kasar', 60], ['tereyagi', 25], ['su', 90]], spread: LOOSE },
  cobanSalata: { name: 'Çoban salata', also: ['salata', 'mevsim salata', 'yesil salata'], parts: [['domates', 90], ['salatalik', 60], ['biber', 15], ['sogan', 15], ['maydanoz', 5], ['zeytinyagi', 9]] },
  cacik: { name: 'Cacık', parts: [['yogurt', 110], ['salatalik', 60], ['zeytinyagi', 3], ['su', 40]] },
  sezarSalata: { name: 'Tavuklu sezar salata', also: ['sezar salata', 'sezar'], parts: [['marul', 100], ['tavuk', 80], ['beyazEkmek', 20], ['kasar', 15], ['mayonez', 20]], spread: LOOSE },
  haydari: { name: 'Haydari', parts: [['suzme', 80], ['beyazPeynir', 10], ['zeytinyagi', 4]] },
  kisir: { name: 'Kısır', parts: [['bulgur', 130], ['salca', 12], ['domates', 25], ['sogan', 15], ['maydanoz', 10], ['zeytinyagi', 12]] },
  rusSalatasi: { name: 'Rus salatası', also: ['amerikan salatasi'], parts: [['patates', 50], ['bezelye', 25], ['havuc', 25], ['tursu', 10], ['mayonez', 25]], spread: LOOSE },

  // Tatlı ve içecek
  baklava: { name: 'Fıstıklı baklava', also: ['baklava', 'cevizli baklava'], parts: [['yufka', 40], ['antep', 25], ['tereyagi', 24], ['seker', 42], ['su', 19]], piece: 40, spread: LOOSE },
  kunefe: { name: 'Künefe', parts: [['yufka', 60], ['kasar', 45], ['tereyagi', 25], ['seker', 50], ['su', 30]], spread: LOOSE },
  sutlac: { name: 'Sütlaç', also: ['firin sutlac'], parts: [['tamSut', 150], ['pirinc', 30], ['seker', 22], ['un', 3]] },
  muhallebi: { name: 'Muhallebi', also: ['kazandibi', 'puding', 'supangle', 'keskul'], parts: [['tamSut', 150], ['un', 12], ['seker', 24]] },
  revani: { name: 'Revani', also: ['irmik tatlisi', 'sekerpare'], parts: [['irmik', 28], ['un', 12], ['yumurta', 20], ['yogurt', 12], ['aycicek', 9], ['seker', 45], ['su', 25]], spread: LOOSE },
  irmikHelvasi: { name: 'İrmik helvası', parts: [['irmik', 40], ['tereyagi', 14], ['seker', 32], ['tamSut', 50], ['fistik', 4]], spread: LOOSE },
  asure: { name: 'Aşure', parts: [['bulgur', 50], ['nohut', 20], ['fasulye', 20], ['kuruKayisi', 8], ['kuruUzum', 8], ['ceviz', 5], ['seker', 28], ['su', 70]], spread: LOOSE },
  lokma: { name: 'Lokma', also: ['tulumba'], parts: [['un', 35], ['aycicek', 13], ['seker', 32], ['su', 25]], piece: 15, spread: LOOSE },
  ayran: { name: 'Ayran', parts: [['yogurt', 120], ['su', 80]] },
  turkKahvesi: { name: 'Sade Türk kahvesi', also: ['turk kahvesi', 'sade kahve'], parts: [['kahve', 70]] },
  turkKahvesiSekerli: { name: 'Orta şekerli Türk kahvesi', also: ['orta kahve', 'orta sekerli kahve', 'sekerli kahve', 'orta turk kahvesi'], parts: [['kahve', 70], ['seker', 4]] },
  sekerliCay: { name: 'Şekerli çay', parts: [['cay', 100], ['seker', 5]] },
  latte: { name: 'Sütlü kahve (latte)', also: ['latte', 'cappuccino', 'sutlu kahve'], parts: [['tamSut', 200], ['kahve', 60]] },
};

// Other ways to write the plain foods in foods.ts.
export const FOOD_NAMES: Record<string, string[]> = {
  yumurta: ['haslanmis yumurta'], beyazPeynir: ['peynir', 'beyaz peynir'], suzme: ['suzme yogurt', 'yunan yogurdu'], sut: ['sut', 'yarim yagli sut'], ekmek: ['tam bugday ekmegi', 'kepekli ekmek', 'esmer ekmek', 'tam bugday ekmek', 'kepek ekmegi'],
  beyazEkmek: ['ekmek', 'somun', 'dilim ekmek'], pide: ['lavas', 'ramazan pidesi', 'duz pide'], yulaf: ['yulaf'], pirinc: ['haslanmis pirinc', 'yagsiz pilav'], makarna: ['tam bugday makarna'], makarnaSade: ['yagsiz makarna', 'haslanmis makarna'], patates: ['patates', 'haslanmis patates'],
  mercimek: ['mercimek', 'haslanmis mercimek'], fasulye: ['haslanmis fasulye'], midye: ['midye'], tahin: ['tahin'], kestane: ['kestane'], kurabiye: ['kurabiye'], proteinTozu: ['protein tozu', 'whey', 'whey protein'], nohut: ['haslanmis nohut'], tavuk: ['tavuk', 'tavuk gogsu'], hindi: ['hindi', 'hindi gogsu'], kiyma: ['kiyma'], somon: ['somon'], ton: ['ton', 'ton balikli'], zeytin: ['zeytin'], ceviz: ['ceviz'], findik: ['findik'], biber: ['biber'], sogan: ['sogan'],
  misir: ['misir', 'sut misir', 'kozlenmis misir', 'haslanmis misir'], tamSut: ['tam yagli sut'], kasar: ['kasar'], kefir: ['kefir'], kuzu: ['kuzu', 'pirzola', 'kuzu pirzola'], dana: ['et', 'biftek', 'bonfile', 'antrikot', 'dana eti'], tavukBut: ['tavuk but', 'but', 'tavuk baget'], kanat: ['kanat', 'tavuk kanat'], ciger: ['ciger', 'arnavut cigeri'], salam: ['salam'], sosis: ['sosis'], levrek: ['levrek'], alabalik: ['alabalik'], karides: ['karides'],
  mantar: ['mantar'], enginar: ['enginar'], tursu: ['tursu'], patatesKizartma: ['patates kizartmasi', 'patates kizartma', 'patates tava', 'cips patates'], cips: ['cips'], incir: ['incir'], kayisi: ['kayisi'], brokoli: ['brokoli'], karnabahar: ['karnabahar'],
  fistik: ['fistik'], antep: ['antep fistigi', 'antep'], cekirdek: ['cekirdek', 'aycekirdegi'], helva: ['helva', 'tahin helva'], sutluCikolata: ['cikolata'], bitter: ['bitter'], dondurma: ['dondurma'], kek: ['kek', 'pasta', 'yas pasta'], kruvasan: ['kruvasan', 'croissant'], pizza: ['pizza'], nugget: ['nugget'],
  kolaSekersiz: ['sekersiz kola', 'kola zero', 'cola zero', 'zero kola', 'diyet kola', 'kola light', 'light kola', 'sekersiz cola', 'coca cola zero'], raki: ['raki'],
  sarap: ['sarap', 'kirmizi sarap'], cay: ['cay', 'sade cay'], kahve: ['kahve', 'filtre kahve', 'americano'], kola: ['kola', 'cola', 'coca cola', 'gazoz'], seker: ['seker', 'kup seker'], un: ['un'],
};

export type Item = { id: string; name: string; parts: [string, number][]; grams: number; piece?: number; spread: number; /** Weight of one, for plain foods people count. */ one?: number; kind: 'besin' | 'benzer' | 'tarif' };
export function itemOf(id: string): Item {
  const dish = DISHES[id];
  if (dish) return { id, name: dish.name, parts: dish.parts, grams: dish.parts.reduce((sum, [, grams]) => sum + grams, 0), piece: dish.piece, spread: dish.spread ?? .2, kind: 'tarif' };
  const food = FOODS[id];
  return { id, name: food.name, parts: [[id, food.portion]], grams: food.portion, one: food.one, spread: food.similar ? .2 : 0, kind: food.similar ? 'benzer' : 'besin' };
}
