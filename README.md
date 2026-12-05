# Erdo UI
> Erdo uygulamalarının ortak his kiti: aynı dokunma dili, farklı kişilik.

**Canlı vitrin:** `erdoganfurkan10-maker.github.io/erdo-ui` (Pages açılınca). Sağ üstten SportTrack®, FoodTrack® ve örnek bir 3. uygulama arasında geç.

## Problem
[SportTrack®](https://github.com/erdoganfurkan10-maker/SportTrack) ve [FoodTrack®](https://github.com/erdoganfurkan10-maker/FoodTrack) aynı aileden, ama ortak parçalar iki uygulama arasında **elle** taşınıyordu:

- SportTrack'in parmağı takip eden sayfa geçişi FoodTrack'e kopyalandı.
- FoodTrack'in renk blok kartları ve kayıt listesi SportTrack'e kopyalandı.

Her iyileştirme iki kere yapılıyor, kopyalar zamanla birbirinden kopuyordu. Yeni bir uygulama da ya sıfırdan başlayacak ya da üçüncü bir kopya olacaktı.

## Yaklaşım
**Kit uygulamaları değiştirmez, uygulamalardan öğrenir.**

```
SportTrack 4.6 ─┐                         ┌─→ 3. uygulama
                ├─→ (kopyala) erdo-ui ────┤
FoodTrack 1.0.2 ┘   en olgun hâller       └─→ 4. uygulama
```

- SportTrack ve FoodTrack kendi kodlarıyla çalışmaya devam eder; kite bağlı değiller, bozulma riski yok.
- Bir uygulamada geliştirilip beğenilen parça kite kopyalanır. Her parçanın kaynağı [KAYNAKLAR.md](KAYNAKLAR.md)'de.
- Yeni uygulamalar ilk günden kitle başlar.

### İki katman
| Çekirdek: her uygulamada aynı | Kişilik: uygulama kendi seçer |
|---|---|
| Helvetica, 4 yazı boyu, 4'ün katı boşluklar | Palet |
| Tek hareket eğrisi, üç süre | Çizgi kalınlığı (`--edge`) |
| Parmağı takip eden, bulanıklaşan sayfa geçişi | Köşeler (`--r`, `--r-card`) |
| Yüzen hap menü, zincirleme kaydırma, kaydırınca saklanma | Kart dili: kenarsız blok ↔ çerçeveli (`--card-line`) |
| Dokun = eylem, basılı tut = ayrıntı | Kart ve ad boyu (`--card-h`, `--card-name`) |
| Akıllı kartlar: saate ve alışkanlığa göre sıra | Kart halkası (`--card-ring`) |
| 4 satırlık liste, boş yuvalar, iki adımda silme + geri al | Menü göstergesi: koyu kopya ↔ ters çeviren (`data-ind="blend"`) |
| Panel, bildirim, açılış, çevrimdışı + "Yeni sürüm hazır" | İmza bileşeni (harita, kalori halkası…) kitte yok, uygulamanın |
| Dynamic Island payı, ekranın gerçek altı, yakınlaşma kapalı | Açık / koyu tema |

## Yeni uygulama başlatmak
```sh
./yeni-uygulama.sh StudyTrack ../StudyTrack
```
`starter/` şablonunu kopyalar, kiti `erdo/` klasörüne koyar ve adları değiştirir. Sonra:
1. `theme.css`'te kişiliği seç (palet, çizgi, kart dili).
2. `icons/` klasörüne 180, 192, 512 px simgeleri koy.
3. `app.js`'te kendi sayfalarını ve imza bileşenini yaz.
4. GitHub'a gönder, Pages'i aç, iPhone'da **Paylaş → Ana Ekrana Ekle**.

Kit güncellenirse yeni uygulamanın `erdo/` klasörüne iki dosyayı tekrar kopyalamak yeter; uygulama kendi isteğiyle günceller.

## Dosyalar
| Dosya | Ne |
|---|---|
| `erdo-ui.css` | Çekirdek + bileşen stilleri, kişilik token'larının varsayılanları |
| `erdo-ui.js` | Ortak davranışlar (`Erdo.app`, `Erdo.cards`, `Erdo.rank`, `Erdo.sheet`, `Erdo.toast`…) |
| `themes/` | SportTrack, FoodTrack ve örnek kişilik dosyaları |
| `starter/` | Yeni uygulama şablonu (PWA, service worker, manifest) |
| `index.html` | Vitrin |

## AI ile nasıl çalıştım
Fikir ve kararlar benim: renklerin her uygulamada serbest kalması, ortak olanın tasarım elemanları ve kullanım hissi olması, mevcut iki uygulamaya dokunulmaması. Claude iki uygulamanın kodunu ve commit geçmişini inceleyip ortak parçaları çıkardı, kiti ve vitrini yazdı, telefon boyutunda test etti. İlk taslakta kartlar FoodTrack'in eski bir kopyasından gelmişti; bunu fark ettim ve kit en güncel hâllerden yeniden çıkarıldı.

## Teknolojiler
Saf HTML, CSS ve JavaScript. Kütüphane yok, derleme adımı yok.

## Sonraki adımlar
- 3. uygulamayı bu kitle başlatmak.
- Kişisel tasarım sistemi sayfasını kitin gerçek token'larıyla güncellemek.
