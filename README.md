# Hicret Kuaför

**Canlı site:** https://hicretkuafor.feyzanurtaskin.com  
**GitHub deposu:** https://github.com/feyzanurtaskin/hicret-kuafor

## Proje amacı

Hicret Kuaför, İstanbul Sultangazi'deki bir erkek kuaförü için hazırlanmış bir tanıtım ve online randevu sitesidir. Ziyaretçi hizmetleri ve fiyatları inceleyebilir, galeriden beğendiği modeli seçebilir, uygun gün ve saate randevu alabilir, aldığı randevuyu sorgulayıp iptal edebilir. Proje, CEN303 Web Mobil Programlama dersinin final projesidir ve herhangi bir framework kullanmadan HTML, CSS ve JavaScript ile yapılmıştır.

## Sayfalar

| Sayfa | Dosya | İçerik |
|---|---|---|
| Ana Sayfa | index.html | Buğulu ayna efektli giriş alanı, en yakın boş randevu saati, öne çıkan hizmetler, ustalar ve sıkça sorulan sorular |
| Hizmetler | hizmetler.html | Hizmet arama, kategori filtresi, tekli ve 4 seanslık paket fiyatı arasında geçiş |
| Galeri | galeri.html | Stil filtresi, favorilere ekleme, klasik/modern karşılaştırma kaydırıcısı, "Bu modeli iste" bağlantısı |
| Randevu | randevu.html | Hizmet ve usta seçimi, resmî tatilleri kapatan takvim, dolu saat kontrolü, hava tahmini, yazıyla hızlı tarih seçimi ("yarın akşam 7" gibi), 4 haneli onay kodu |
| Randevularım | randevularim.html | Onay kodu ve telefon numarasıyla randevu sorgulama ve iptal etme |
| İletişim | iletisim.html | Doğrulamalı iletişim formu, alanlara tepki veren maskot, taslak kaydetme, harita ve çalışma saatleri |
| 404 | 404.html | Bulunamayan sayfalar için yönlendirme |

## Gereksinimler ve karşılandığı yerler

| Gereksinim | Yer |
|---|---|
| En az 3 sayfa, ortak menü | 7 sayfa; menü örn. index.html:27 |
| Semantik etiketler | index.html:20 (header), :52 (main), :53 (section), :85 (article), :139 (footer); randevu.html:146 (aside) |
| Meta viewport | her sayfanın 5. satırı |
| Doğrulama nitelikli form | randevu.html:113–136, iletisim.html:68–99 |
| Anlamlı alt metinleri | index.html:66, galeri.html:67 |
| Tek CSS dosyası, :root değişkenleri | css/style.css:1 |
| Flexbox ve Grid | css/style.css:80 (flex), :754 (grid) |
| En az 2 kırılım noktası | css/style.css:2573 (768px), :2609 (1024px) |
| Mobil menü | css/style.css:473, js/main.js:255 |
| Geçiş ve animasyonlar | css/style.css:87 (transition), :2462–2563 (keyframes) |
| :hover ve :focus | css/style.css:123, :135 |
| Harici JS, inline olay yok | js/ klasörü |
| En az 3 olay türü | click, input, change, submit, keydown, storage — js/booking.js:941–949, js/my-bookings.js:241 |
| JSON'dan createElement ile içerik | js/main.js:75, js/services.js:40 |
| Arama ve filtreleme | js/services.js:77, js/gallery.js:88 |
| classList kullanımı | js/main.js:263 |
| fetch ve async/await | js/main.js:45, js/booking.js:351, :563 |
| Yükleniyor ve hata durumları | js/main.js:91, :97; js/services.js:171, :186 |
| localStorage | js/main.js:10–20 (tema), js/gallery.js:138 (favoriler) |
| preventDefault ile doğrulama | js/booking.js:759, js/contact.js:320 |
| Alan yanında hata mesajı | js/main.js:135 |
| Başarı geri bildirimi | js/booking.js:802, js/contact.js:366 |
| Güvenlik: yalnızca textContent | innerHTML kullanılmadı |

## Kullanılan API'ler

| API | Kullanım | Dosya |
|---|---|---|
| data/data.json | Hizmetler, ustalar, galeri ve SSS içerikleri | js/main.js:45 |
| Nager.Date | Türkiye resmî tatillerini takvimde kapatmak | js/booking.js:2 |
| Open-Meteo | Randevu günü için İstanbul hava tahmini | js/booking.js:3 |
| OpenStreetMap | İletişim sayfasındaki harita | iletisim.html:121 |

Hiçbir API anahtar gerektirmez.

## Notlar

- Randevu ve iletişim formu bir sunucuya bağlı değildir. Kayıtlar tarayıcının localStorage alanında tutulur; bu yüzden randevu yalnızca alındığı cihazdan sorgulanabilir.
- Canlı sitede ve yerel sunucuda (ör. VS Code Live Server) veriler fetch ile data/data.json dosyasından okunur. index.html dosyasına çift tıklanarak açıldığında tarayıcı fetch'i engellediği için aynı verileri içeren data/data.js kullanılır.

## Performans

PageSpeed Insights sonuçları (mobil ve masaüstü): Performans 100, Erişilebilirlik 100, En İyi Uygulamalar 100, SEO 100.

## Ekran görüntüleri

| Sayfa | Masaüstü | Telefon |
|---|---|---|
| Ana Sayfa | <img src="img/ekran/index-masaustu.webp" alt="Ana Sayfa sayfası, masaüstü görünümü" width="560"> | <img src="img/ekran/index-telefon.webp" alt="Ana Sayfa sayfası, telefon görünümü" width="180"> |
| Hizmetler | <img src="img/ekran/hizmetler-masaustu.webp" alt="Hizmetler sayfası, masaüstü görünümü" width="560"> | <img src="img/ekran/hizmetler-telefon.webp" alt="Hizmetler sayfası, telefon görünümü" width="180"> |
| Galeri | <img src="img/ekran/galeri-masaustu.webp" alt="Galeri sayfası, masaüstü görünümü" width="560"> | <img src="img/ekran/galeri-telefon.webp" alt="Galeri sayfası, telefon görünümü" width="180"> |
| Randevu | <img src="img/ekran/randevu-masaustu.webp" alt="Randevu sayfası, masaüstü görünümü" width="560"> | <img src="img/ekran/randevu-telefon.webp" alt="Randevu sayfası, telefon görünümü" width="180"> |
| Randevularım | <img src="img/ekran/randevularim-masaustu.webp" alt="Randevularım sayfası, masaüstü görünümü" width="560"> | <img src="img/ekran/randevularim-telefon.webp" alt="Randevularım sayfası, telefon görünümü" width="180"> |
| İletişim | <img src="img/ekran/iletisim-masaustu.webp" alt="İletişim sayfası, masaüstü görünümü" width="560"> | <img src="img/ekran/iletisim-telefon.webp" alt="İletişim sayfası, telefon görünümü" width="180"> |
| 404 | <img src="img/ekran/404-masaustu.webp" alt="404 sayfası, masaüstü görünümü" width="560"> | <img src="img/ekran/404-telefon.webp" alt="404 sayfası, telefon görünümü" width="180"> |

## Görseller

Fotoğraflar Unsplash'ten alınmıştır: Nathon Oski, Jeppe Mønster, Mr Shave, Agustin Fernandez, Josh Marty, syahmi syahir, Stephan Louis, Lance Reis, Ahmad Ebadi, GN Group, Hai Phung, Gulom Nazarov, Andrea Donato.

## Yapay zekâ kullanımı

Bu projede bir yapay zekâ kodlama asistanından yararlanıldı. Asistan; sayfa yapısının planlanmasında, HTML, CSS ve JavaScript kodunun ve site metinlerinin yazılmasında, hataların düzeltilmesinde, testlerde, commit'lerin hazırlanmasında ve bu README'nin yazılmasında kullanıldı. Konuyu ve işletme bilgilerini ben belirledim, tasarımı ve fotoğrafları sunulan seçenekler arasından ben seçtim; her aşama benim onayımla ilerledi ve siteyi yayına ben aldım. Tasarım için uberdesigner.ai'deki ücretsiz tasarımlardan fikir alındı; kod kopyalanmadı.
