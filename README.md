# Santra Arena

Üçüncü şahıs kamerasıyla oynanan 3D futbol oyunu. Görsel sahne, formalar, armalar, tribünler ve futbolcular kodla çizilir. Menüdeki **Santra Arena** düğmesiyle stadyumu üç farklı açıdan gezebilirsin.

## Hemen oyna

`public/index.html` dosyasını WebGL 2 destekleyen güncel bir tarayıcıyla aç. **Oyna → Botlarla → Maça başla** yolunu izle. Bot maçı ve stadyum turu internet gerektirmez. Maç boyutunu, süreyi ve rakip zorluğunu başlat düğmesinin hemen üstündeki satırdan değiştirebilirsin.

## Vercel'de arkadaşlarınla oyna

1. ZIP'i aç. İçindekileri bir GitHub deposuna yükle. Ana dizinde `package.json`, `vercel.json`, `api`, `src`, `licenses` ve `public` birlikte bulunmalı. Tek HTML dosyası oda sunucusunu içermez.
2. [Vercel](https://vercel.com/new) üzerinden depoyu içe aktar. Proje kökünü `package.json` bulunan klasör olarak seç. Framework alanında **Other** seçilebilir. Derleme komutu `npm run build`, çıktı klasörü `public`. Ayarlar `vercel.json` içinde hazır.
3. Projede **Fluid compute** açık olmalı. [Vercel Marketplace](https://vercel.com/marketplace) üzerinden bir Redis veritabanı bağla. Örneğin Upstash for Redis kullanabilirsin. Pub/Sub ve TCP bağlantısını desteklemesi gerekir. Sunucu bölgesi Frankfurt olduğundan yakın bir Avrupa bölgesi seçebilirsin.
4. Projenin **Settings → Environment Variables** bölümünde Production ortamında `REDIS_URL` bulunmalı. Değer genellikle `rediss://` ile başlayan, parola içeren Redis bağlantı adresidir. Entegrasyon bunu otomatik eklediyse yeniden yazmana gerek yok. `KV_URL` da okunur. HTTP REST adresi kullanma. Gizli adresi yalnızca sunucu ayarlarına gir. Kaynak koduna veya GitHub'a ekleme.
5. **Deploy** seç. Veritabanını ilk yayından sonra eklediysen **Redeploy** yap. Arkadaşlarınla aynı yayının herkese açık adresini kullan.
6. **Arkadaşlarla → Oda kur** seç. Sekiz haneli kodu ya da davet bağlantısını arkadaşlarına gönder. Oyuncular davetten veya **Kodla katıl** düğmesinden gelebilir. Maç başlamadan önce herkes istediği takım kartına basarak taraf değiştirebilir. Oda sahibi her iki takımda da en az bir kişi olunca maçı başlatabilir.

### Takımlar nasıl kurulur?

| Maç türü | Saha oyuncuları | Kaleciler |
| --- | --- | --- |
| Botlarla | 2 × 2, 5 × 5, 7 × 7 veya 11 × 11 kadrolarına göre eksik yerleri botlar doldurur | İki bot, orta seviye |
| Arkadaşlarla | Yalnızca odaya katılan kişiler. Herkes kendi tarafını seçer | İki bot, orta seviye |

Özel odada 1'e 5 için bir kişi ilk takımı, beş kişi ikinci takımı seçer. 4'e 4 için iki tarafa dörder kişi geçer. Kaleciler ekrandaki bu sayılara dahil değildir. Takımları eşitleme zorunluluğu yoktur. Oda sahibi maç menüsünden maçı bitirip aynı odaya dönerek takımların yeniden seçilmesini sağlayabilir.

Maç sürerken bir arkadaş ayrılırsa yerine saha botu eklenmez. Kısa ağ kesintilerinde oyuncunun bağlantıyı geri kurması için beklenir. Takımlardan biri tamamen boşalırsa grup odaya döner. Maça sonradan katılan kişi kod ekranında seçtiği taraftan girer.

Tek oyunculu maçta **Zorluk** rakip saha oyuncularını etkiler. Kaleciler her iki modda da aynı orta seviye tepki süresini ve uzanma mesafesini kullanır. 

### Bağlantı nasıl çalışır?

Oda sahibinin tarayıcısı fiziği ve botları hesaplar. Bu sekmeyi açık ve ön planda tut. Oda sahibi çıkarsa maç kapanır. Sekmeyi yenilemek yeni bir oturum başlatır. Kısa ağ kesintilerinde açık sayfa otomatik tekrar bağlanır. Çevrim içi maçta menüye girdiğinde diğer oyuncular oynamaya devam eder.

Vercel farklı oyuncuları farklı sunucu süreçlerine gönderebilir. Redis oda mesajlarını bu süreçler arasında taşır. Redis olmadan aynı süreçteki oyuncular bağlanabilir, diğerleri birbirini göremeyebilir. Kalıcı hesap veya maç geçmişi tutulmaz. Bu sürüm arkadaş maçlarına yöneliktir. Rekabetçi bir hile önleme sistemi içermez.

Odalara sabit bir oyuncu kotası konmadı. Fiilî kapasite, cihazların gücüne, bağlantıya ve hizmet kotalarına göre değişir. Canlı maçlar Redis işlemleri, WebSocket trafiği ve sunucu kullanımı oluşturur. Kullanım sayaçlarını takip et.

## Kontroller

| Tuş | İşlev |
| --- | --- |
| W A S D | Kameraya göre koş |
| Shift | Depar at |
| C + yön | Top sürerken çalım at. Tekrar kullanmak için kısa süre bekle |
| Sol tık veya K | Basılı tut, güç dolunca bırak ve şut çek |
| E | Pas ver veya takım arkadaşından pas iste |
| R | Yüksek pas ver |
| Boşluk | Yakındaki rakibe müdahale et |
| Sağ tuş ve sürükleme | Kamerayı çevir |
| Fare tekerleği | Kamerayı yakınlaştır veya uzaklaştır |
| F | Top takibini aç veya kapat |
| Q | Kamerayı rakip kaleye çevir |
| Esc | Maç menüsünü aç |

Hareketi sen yönetirsin. Yönü bıraktığında futbolcu durur. F tuşu yalnızca kamerayı topa döndürür. Santrada ve duran toplarda oyuncular kurala uygun konuma yerleştirilir.

Topu almak için yaklaş. Pas verirken hareket yönünü, şutta kamera yönünü kullan. Şut tuşunu basılı tutunca topun tahmini rotası görünür. Tuşu bırakırken A veya D ile köşeyi seçebilirsin. Çizgi, rakibe veya kaleciye çarpmadan önceki uçuşu gösterir. Sert vuruşlar havalanır ve yönüne göre falso alır. Rakibin kalesini kaybedersen **Q** tuşuna bas. Mobilde sol taraftaki sanal kol ile hareket et. Sağdaki boş alanda sürükleyerek kamerayı çevir. Şut düğmesi rakipteyken top kapma düğmesine dönüşür.

**Takım tasarla** bölümünde iki kulübü ayrı ayrı düzenleyebilirsin. **Futbolcum** bölümünden numaranı, adını, saç ve ten rengini değiştir. Modeli sürükleyerek formayı incele. Seçtiğin kulüplerin renkleri ve armaları formalarda, bayraklarda, tribünlerde ve panolarda görünür. Seçimler tarayıcıda saklanır. Oda sahibinin kulüp tasarımları bütün katılımcılara gönderilir.

Oyun tek süreli, hızlandırılmış bir maç sunar. Taç, korner, aut ve ofsayt için otomatik yeniden başlatma kullanır. Faul, kart, penaltı ve VAR simülasyonu yoktur.

## Bilgisayarda sunucuyu çalıştır

Node.js 22 veya 24 ile proje klasöründe şu komutları çalıştır.

```sh
npm ci
npm run build
npm test
npm start
```

[localhost:3000](http://localhost:3000) adresini iki tarayıcı penceresinde açarak deneyebilirsin. Yerel tek sunucu için Redis gerekmez. Başka bir cihaz aynı yerel ağa bağlıysa tarayıcısına sunucunun yerel IP adresini ve 3000 portunu gir. Oda kurulmazsa `/api/ws` yolunun WebSocket kabul ettiğini kontrol et. Görüntü yavaşsa oyun ayarlarından düşük kaliteyi seç.

## Proje dosyaları

- `src/main.js` menü, klavye ve dokunmatik kontroller, oda yönetimi, sesler ve maç ekranı
- `src/match.js` maç simülasyonu, top fiziği, kurallar, kaleci ve saha botları
- `src/stadium.js` stadyum, saha, ışıklar, seyirciler ve bayraklar
- `src/player.js` futbolcu modelleri, animasyonlar ve forma kaplamaları
- `src/teams.js` kulüpler, renkler ve vektör armalar
- `src/view.js` kamera ve 3D görüntü
- `api/ws.js` çevrim içi oda mesajlarını aktaran sunucu
- `build.js` bağımsız HTML çıktısını oluşturur
- `licenses` Three.js, Inter ve Barlow Condensed lisansları

## Vercel kılavuzları

- [Git deposundan yayınlama](https://vercel.com/docs/git)
- [WebSocket bağlantıları ve süre sınırları](https://vercel.com/docs/functions/websockets)
- [Redis bağlantısı](https://vercel.com/docs/redis)
