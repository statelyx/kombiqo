# Sağlık: ilaç ve vitamin programı

Kod: `src/health.ts` (plan ve hatırlatma hesabı), `src/health-page.tsx` (ekran ve form), `src/reminders.native.ts` (telefon bildirimleri). Kayıt `AppData.health` alanındadır; kalori planından bağımsızdır, 18 yaş altına ve özel sağlık durumu olanlara da açıktır.

## Bilerek konan sınır
Uygulama ilaç, doz veya sıklık önermez. Kişi adı, haftada kaç gün ve günde kaç kez alacağını girer; uygulama yalnızca günlere yerleştirir. Formdaki hazır adlar yalnızca isimdir. Saatler başlangıç değeridir ve ekranda reçeteye göre değiştirilmesi istenir. Kaçırılan doz için yönlendirme yapılmaz.

## Plan
- `spreadDays`: seçilen gün sayısını haftaya en eşit aralıklarla dağıtır. İlk gün, o günün saati geçmediyse bugün, geçtiyse yarındır.
- `start` ve `end` Türkiye saatiyle birer andır. Eklendiği andan önceki saatler kaçırılmış görünmez. Süreli kullanım ilk dozdan itibaren tam gün sayılır; akşam başlayan 7 günlük plan da bütün dozlarını alır.
- Gün veya saat değişirse plan o andan yeniden başlar; yalnızca ad veya miktar değişirse başlangıç ve bitiş korunur.
- `dates` doluysa plan haftalık değil, yalnızca o tarihlerdedir; `days` o tarihlerin günlerini tutar ki eski sürümler de kaydı okuyabilsin. Son tarihin günü bitince plan biter.

## Hatırlatmalar
- Süresiz planlar günlük veya haftalık tekrar eder, uygulama açılmasa da sürer. Aynı saatte alınanlar tek bildirimde birleşir.
- Süreli planların her dozu ayrı bildirimdir ve bitince susar. iPhone bir uygulama için en çok 64 bekleyen bildirim tutar; ilaçlar 55'te durur (7'si sabah kombin bildirimine, 1'i akşam hatırlatmasına, 1'i haftalık karneye ayrılır), kalanı uygulama açıldıkça eklenir ve ekranda hangi doza kadar kurulduğu yazar.
- Tekrarlayan hatırlatma, doz erken işaretlense de o gün çalar.
- Ses uygulamanın kendi kısa “ding” sesidir: `assets/sounds/kombiqo_ding.wav`, `scripts/generate-reminder-sound.py` üretir. Sessiz modda veya Odak açıkken çalmaz. Akşam hatırlatması sessizdir.
- Bildirim izni kapalıysa Sağlık sayfası bunu söyler.
