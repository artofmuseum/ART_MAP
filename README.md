# İstanbul Tarih Katmanları Haritası (Prototip)

İstanbul ve Türkiye odaklı, dönem (Osmanlı, Bizans, Roma, Antik, Höyük) ve durum (Ayakta, Yıkılmış, Yer Altında) filtreleri olan, kümelenmiş (cluster) marker'lı bir web haritası. Yönetim paneli ile GeoJSON veri içe/dışa aktar, düzenle ve harita üzerinde önizle.

## Canlı Önizleme (Lokal)

```bash
# Proje kökünde çalıştırın
python3 -m http.server 5173
# Tarayıcı:
# Harita:  http://localhost:5173/
# Admin:   http://localhost:5173/admin.html
```

## Özellikler
- Dönem filtreleri: Osmanlı, Bizans (Doğu Roma), Roma, Antik Dönem, Höyükler
- Durum filtreleri: Günümüzde ayakta, yıkılmış, toprak altında
- Marker cluster ile performanslı gösterim (Leaflet.markercluster)
- Baz harita modları: Otomatik (tek dönem seçiliyken uygun stil) veya manuel seçim (OSM, Positron, Voyager, Terrain, Toner)
- İstanbul’a yakınlaş / Türkiye’ye yakınlaş kısayolları
- Yönetim paneli (`admin.html`):
  - GeoJSON içe aktar (dosya), tablo üzerinden düzenle, haritada önizle
  - Yeni kayıt ekle/sil
  - Dışa aktar: `places.geojson`

## Dosya Yapısı
```
ART_MAP/
├─ index.html           # Harita sayfası (kontroller + Leaflet)
├─ admin.html           # Yönetim paneli
├─ styles.css           # Basit ve net bir arayüz için stiller
├─ js/
│  ├─ app.js            # Harita, filtreler, baz katmanlar, kümeler
│  └─ admin.js          # Admin paneli tabloları ve önizleme
└─ data/
   └─ places.geojson    # Örnek veri (FeatureCollection)
```

## Veri Şeması (GeoJSON Feature.properties)
```json
{
  "name": "Metin",
  "era": "ottoman | byzantine | roman | ancient | mound",
  "status": "extant | destroyed | underground",
  "description": "Kısa açıklama",
  "mediaUrl": "(opsiyonel) görsel"
}
```

## Geliştirme Notları
- Filtre seti `js/app.js` içindeki `ERAS` ve `STATUSES` dizilerinden yönetilir.
- Çok veri olduğunda `data/places.geojson` yerine bir API’dan dinamik çekmeye uygundur.
- Poligon/çizgi desteği eklemek için `L.geoJSON` ayarlarını genişletmek yeterlidir.

## GitHub’a Yükleme
Depo: `artofmuseum/ART_MAP` (boş depo)

Aşağıdaki iki yöntemden birini kullanabilirsiniz.

### 1) Git + Kişisel Erişim Anahtarı (PAT)
```bash
cd /home/yusuf/Desktop/ART_MAP
# Git’i başlatın
git init
git add -A
git commit -m "feat: ilk prototip (harita + admin + veri)"
# Varsayılan dal
git branch -M main
# Uzak repo ekle (HTTPS)
git remote add origin https://github.com/artofmuseum/ART_MAP.git
# Push (PAT ile kimlik doğrulama isteyecek)
git push -u origin main
```
> Not: Push sırasında kullanıcı adı olarak GitHub kullanıcı adınızı, parola olarak da PAT anahtarınızı kullanın. PAT oluşturma: GitHub > Settings > Developer settings > Personal access tokens (classic) > repo izinleri.

### 2) GitHub CLI (gh) ile (önerilir)
```bash
cd /home/yusuf/Desktop/ART_MAP
# Login (tek seferlik)
gh auth login
# Uzak ekleyin ve push
git init && git add -A && git commit -m "feat: ilk prototip"
git branch -M main
git remote add origin https://github.com/artofmuseum/ART_MAP.git
git push -u origin main
```

## GitHub Pages Yayınlama (İsteğe Bağlı)
1. GitHub’da depo ayarlarına (Settings) girin.
2. Pages bölümünde Source: `Deploy from a branch` seçin.
3. Branch: `main` ve `/ (root)` dizinini seçin.
4. Kaydedin. 1-2 dk içinde site şu formatta yayınlanır: `https://artofmuseum.github.io/ART_MAP/`

> Admin sayfası statik olduğundan Pages üzerinde de çalışır (dosyadan okuma yaptığı için aynı depodaki `data/places.geojson` kullanılabilir). CORS için aynı origin avantaj sağlar.

## Yol Haritası
- Kimlik doğrulamalı gerçek admin (Next.js/Remix + Prisma + Postgres) ve rol bazlı yetkilendirme
- Arama, zaman çizelgesi (time slider), çok dilli arayüz
- Poligon/çizgi katmanları (surlar, antik kent sınırları)
- Görsel/video galeri bileşenleri, kaynakça/atıf alanları

## Lisans
TBD (varsayılan olarak proje sahibinin tüm hakları saklıdır). İstenirse MIT olarak güncellenebilir.
