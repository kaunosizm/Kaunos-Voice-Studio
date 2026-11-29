# Kaunos Voice Studio — Multitrack V3

Tarayıcıda çalışan, mobil öncelikli çok kanallı ses kayıt ve düzenleme stüdyosu.

## Bu sürümde
- Birden fazla vokal, beat ve enstrüman kanalı oluşturma
- WAV/MP3 ve tarayıcının desteklediği ses dosyalarını kanallara aktarma
- Aynı kanala birden fazla ses parçası ekleme
- Zaman çizelgesinde ses parçalarını sürükleyerek konumlandırma
- Play, Stop, playhead konumu ve yakınlaştırma
- Kanal başına Mute, Solo, volume, pan ve kanal adı
- Beat çalarken seçili vokal kanalına mikrofon kaydı ekleme
- Kulaklıkla canlı mikrofon monitoring seçeneği
- Kanal FX ayarları ve Clean Vocal, Trap Vocal, Dark Vocal, Radio presetleri
- Projeyi IndexedDB üzerinde cihazda saklama ve yeniden açma
- Stereo WAV mix dışa aktarma

## Kullanım
1. Siteyi HTTPS üzerinden aç.
2. Beat dosyalarını içe aktar veya Beat kanalına ekle.
3. Vokal kanalı oluştur ve seç.
4. Kulaklık tak. Gerekirse Girişi Dinle seçeneğini aç.
5. Playhead konumunu seçip Record düğmesine bas. Kayıt durduğunda yeni klip seçili kanala yerleşir.
6. Kaydet ile projeyi cihazda sakla; Mix indir ile stereo WAV oluştur.

## Bilinen sınırlamalar
- Bu, tarayıcı tabanlı bir DAW başlangıç sürümüdür; masaüstü DAW seviyesinde değildir.
- Canlı monitoring gecikmesi cihaz, tarayıcı ve ses çıkışına bağlıdır. Bluetooth kulaklık gecikmeyi artırabilir; kablolu kulaklık önerilir.
- Tarayıcı arka plana alındığında veya ekran kilitlendiğinde kayıt/oynatma durabilir.
- Proje dosyaları varsayılan olarak kullanılan tarayıcının IndexedDB alanında saklanır. Tarayıcı verileri temizlenirse yerel proje verileri de silinebilir.
- Kayıt codec'i tarayıcı tarafından belirlenir. Mix dışa aktarma 48 kHz stereo WAV üretir.
- FX ayarları canlı kanal zincirinde ve mix çıktısında kısmen uygulanır. AutoTune kontrolü arayüzde hazırdır ancak bu V3 sürümünde gerçek perde düzeltme motoru henüz bağlı değildir.
- Kayıt için mikrofon izni gerekir. Ses dosyaları bir sunucuya yüklenmez.
