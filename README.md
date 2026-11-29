# Kaunos Voice Studio

Mobil öncelikli, tarayıcı tabanlı vokal kayıt ve düzenleme aracı.

## Özellikler
- Tarayıcı üzerinden mikrofon kaydı, canlı seviye göstergesi ve süre sayacı
- Yerel oynatma, 48 kHz / 16-bit WAV ve 192 kbps MP3 dışa aktarma
- Gürültü seviyesi tahmini, yumuşak noise gate, high-pass filtre ve compressor ile temel vokal temizliği
- Otomatik ton tahmini ve manuel ton/gam seçimiyle temel monofonik AutoTune
- Doğal ve Hard/Trap perde düzeltme karakteri
- Compressor, presence EQ, reverb ve delay efektleri
- Orijinal kayıt ile işlenmiş kopya arasında geçiş
- Kayıt ve efekt işleme cihazda yapılır; ses dosyaları sunucuya yüklenmez

## Sınırlar ve ses kalitesi
Bu proje profesyonel bir DAW veya AI kaynak ayırma sistemi değildir. Noise gate, sessiz aralıklardaki sabit dip sesi azaltmaya yarar; vokalle aynı anda gelen müzik, trafik veya başka konuşmaları temiz biçimde ayıramaz. Güçlü temizlik sessiz hecelerin kuyruklarını etkileyebilir.

AutoTune algoritması tek sesli vokal için temel perde takibi ve nota yaklaştırma uygular. Akorlar, yoğun beat, çift vokal ve çok sesli kaynaklarda doğru sonuç garanti edilmez. Hard/Trap modu daha hızlı ve belirgin nota yaklaştırması verir; doğal mod daha yumuşaktır.

WAV dışa aktarma 48 kHz / 16-bit PCM'dir. 48 kHz'e dönüştürme, mikrofonun veya tarayıcının kaydetmediği ayrıntıyı geri getirmez. Gerçek kayıt kalitesi cihaz mikrofonuna, tarayıcıya ve ortama bağlıdır. MP3 kodlayıcı CDN üzerinden yüklenir; MP3 indirmek için internet bağlantısı gerekir.

## Çalıştırma
GitHub Pages'i `main` dalı ve kök klasör (`/(root)`) ile etkinleştir. Siteyi HTTPS üzerinden aç ve mikrofon izni ver. Güncel Chrome/Android veya Safari/iOS önerilir.
