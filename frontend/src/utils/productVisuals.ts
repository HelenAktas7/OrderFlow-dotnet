import type { Product } from "../types/product";

export const MAIN_CATEGORIES = [
  "Telefon & Aksesuar",
  "Bilgisayar & Tablet",
  "TV, Ses ve Görüntü",
  "Elektrikli Ev Aletleri",
  "Oyuncu & Çevre Birimleri",
] as const;

export type MainCategory = (typeof MAIN_CATEGORIES)[number];

export type ProductCatalogMeta = {
  image: string | null;
  category: MainCategory;
  subCategory: string;
  brand: string;
  rating: number;
  reviewCount: number;
  isBestSeller: boolean;
  discountPercent: number;
  specs: string[];
};

type MetaRule = {
  keywords: string[];
  meta: ProductCatalogMeta;
};

const META_RULES: MetaRule[] = [
  {
    keywords: ["of-turkcoffee", "türk kahve"],
    meta: {
      image: "/products/turkcoffee.svg",
      category: "Elektrikli Ev Aletleri",
      subCategory: "Kahve Makineleri",
      brand: "Brevia",
      rating: 4.8,
      reviewCount: 214,
      isBestSeller: true,
      discountPercent: 15,
      specs: [
        "Çift cezveli 8 fincan kapasite",
        "Taşma önleyici akıllı sensör",
        "Közde pişirme modu",
        "Sesli ve ışıklı hazır uyarısı",
      ],
    },
  },
  {
    keywords: ["of-coffee", "espresso", "kahve"],
    meta: {
      image: "/products/coffee.svg",
      category: "Elektrikli Ev Aletleri",
      subCategory: "Kahve Makineleri",
      brand: "Brevia",
      rating: 4.9,
      reviewCount: 342,
      isBestSeller: true,
      discountPercent: 12,
      specs: [
        "15 Bar basınçlı profesyonel espresso pompası",
        "Entegre seramik çekirdek öğütücü",
        "Otomatik süt köpürtme karafı",
        "Dokunmatik 6 tek tuş içecek profili",
      ],
    },
  },
  {
    keywords: ["airfryer", "fritöz"],
    meta: {
      image: "/products/airfryer.jpg",
      category: "Elektrikli Ev Aletleri",
      subCategory: "Mutfak Aletleri",
      brand: "SmartHome",
      rating: 4.9,
      reviewCount: 518,
      isBestSeller: true,
      discountPercent: 20,
      specs: [
        "9 Litre çift bağımsız pişirme haznesi",
        "%90'a kadar daha az yağ ile hızlı sıcak hava sirkülasyonu",
        "8 hazır dijital pişirme programı",
        "Bulaşık makinesinde yıkanabilir yapışmaz sepetler",
      ],
    },
  },
  {
    keywords: ["of-vacuum", "robot süpürge", "lazer"],
    meta: {
      image: "/products/robot-vacuum.jpg",
      category: "Elektrikli Ev Aletleri",
      subCategory: "Süpürge & Temizlik",
      brand: "SmartHome",
      rating: 4.8,
      reviewCount: 276,
      isBestSeller: true,
      discountPercent: 14,
      specs: [
        "LiDAR 360° lazer haritalama ve çoklu kat desteği",
        "5500 Pa yüksek emiş gücü + akıllı paspas",
        "180 dakikaya kadar kesintisiz çalışma",
        "Mobil uygulama üzerinden oda bazlı temizlik",
      ],
    },
  },
  {
    keywords: ["stickvac", "dikey", "siklon"],
    meta: {
      image: "/products/stickvac.svg",
      category: "Elektrikli Ev Aletleri",
      subCategory: "Süpürge & Temizlik",
      brand: "SmartHome",
      rating: 4.7,
      reviewCount: 164,
      isBestSeller: false,
      discountPercent: 10,
      specs: [
        "185 AW yüksek siklon emiş gücü",
        "LED aydınlatmalı anti-tangle fırça başlığı",
        "65 dakika çıkarılabilir batarya ömrü",
        "HEPA H13 yıkanabilir çok katmanlı filtre",
      ],
    },
  },
  {
    keywords: ["of-phone-01", "nova 16 pro", "titanium akıllı telefon"],
    meta: {
      image: "/products/phone.svg",
      category: "Telefon & Aksesuar",
      subCategory: "Akıllı Telefon",
      brand: "Nova",
      rating: 4.9,
      reviewCount: 412,
      isBestSeller: true,
      discountPercent: 8,
      specs: [
        "6.7 inç 120Hz LTPO OLED ekran",
        "256 GB UFS 4.0 depolama + 5G desteği",
        "50 MP üçlü optik sabitlemeli pro kamera",
        "Havacılık sınıfı titanyum kasa & IP68 su koruması",
      ],
    },
  },
  {
    keywords: ["of-phone-02", "nova s25", "telefon"],
    meta: {
      image: "/products/phone.svg",
      category: "Telefon & Aksesuar",
      subCategory: "Akıllı Telefon",
      brand: "Nova",
      rating: 4.7,
      reviewCount: 189,
      isBestSeller: false,
      discountPercent: 11,
      specs: [
        "6.4 inç 120Hz Dinamik AMOLED ekran",
        "128 GB depolama + 45W süper hızlı şarj",
        "Gece çekim destekli 50 MP ana kamera",
        "5000 mAh uzun ömürlü batarya",
      ],
    },
  },
  {
    keywords: ["watch", "saat"],
    meta: {
      image: "/products/watch.jpg",
      category: "Telefon & Aksesuar",
      subCategory: "Akıllı Saat",
      brand: "Nova",
      rating: 4.8,
      reviewCount: 231,
      isBestSeller: true,
      discountPercent: 12,
      specs: [
        "44mm safir cam + titanyum kasa",
        "EKG, SpO2, uyku ve stres takibi",
        "Dahili çift frekans GPS & 5 ATM su geçirmezlik",
        "7 güne kadar pil ömrü",
      ],
    },
  },
  {
    keywords: ["powerbank", "şarj"],
    meta: {
      image: "/products/powerbank.svg",
      category: "Telefon & Aksesuar",
      subCategory: "Şarj & Powerbank",
      brand: "VoltPro",
      rating: 4.6,
      reviewCount: 147,
      isBestSeller: false,
      discountPercent: 18,
      specs: [
        "20.000 mAh yüksek kapasite (uçuşa uygun)",
        "65W USB-C PD — laptop ve telefon hızlı şarj",
        "Dijital yüzde göstergeli LED ekran",
        "Aynı anda 3 cihaz şarj desteği",
      ],
    },
  },
  {
    keywords: ["gaminglap", "rtx", "oyuncu bilgisayarı"],
    meta: {
      image: "/products/laptop.jpg",
      category: "Bilgisayar & Tablet",
      subCategory: "Oyuncu Bilgisayarı",
      brand: "AeroTech",
      rating: 4.9,
      reviewCount: 158,
      isBestSeller: true,
      discountPercent: 9,
      specs: [
        "16 inç QHD+ 240Hz IPS ekran",
        "RTX 4070 8GB ekran kartı & 32 GB DDR5 RAM",
        "1 TB PCIe Gen4 NVMe SSD",
        "Çift fanlı sıvı metal soğutma mimarisi",
      ],
    },
  },
  {
    keywords: ["laptop", "ultrabook", "dizüstü", "notebook"],
    meta: {
      image: "/products/laptop.jpg",
      category: "Bilgisayar & Tablet",
      subCategory: "Laptop, Notebook",
      brand: "AeroTech",
      rating: 4.9,
      reviewCount: 264,
      isBestSeller: true,
      discountPercent: 0,
      specs: [
        "14 inç 2.8K OLED yansımasız ekran",
        "16 GB birleşik bellek + 512 GB NVMe SSD",
        "1.24 kg alüminyum ultra ince kasa",
        "17 saate kadar pil ömrü & Wi-Fi 6E",
      ],
    },
  },
  {
    keywords: ["tablet", "pad", "amoled"],
    meta: {
      image: "/products/tablet.jpg",
      category: "Bilgisayar & Tablet",
      subCategory: "Tablet",
      brand: "AeroTech",
      rating: 4.8,
      reviewCount: 193,
      isBestSeller: false,
      discountPercent: 15,
      specs: [
        "11 inç 120Hz AMOLED ekran",
        "Kutuya dahil düşük gecikmeli manyetik kalem",
        "Dörtlü Dolby Atmos hoparlör sistemi",
        "8400 mAh batarya + alüminyum gövde",
      ],
    },
  },
  {
    keywords: ["ssd", "nvme", "disk"],
    meta: {
      image: "/products/ssd.jpg",
      category: "Bilgisayar & Tablet",
      subCategory: "Depolama & Bileşen",
      brand: "VoltPro",
      rating: 4.8,
      reviewCount: 311,
      isBestSeller: false,
      discountPercent: 16,
      specs: [
        "2 TB PCIe 4.0 x4 NVMe M.2 2280",
        "7300 MB/sn okuma · 6600 MB/sn yazma hızı",
        "Entegre alüminyum soğutucu blok",
        "5 yıl üretici garantisi & PS5 uyumlu",
      ],
    },
  },
  {
    keywords: ["hub", "dock", "thunderbolt", "usb"],
    meta: {
      image: "/products/hub.jpg",
      category: "Bilgisayar & Tablet",
      subCategory: "Laptop Aksesuarı",
      brand: "VoltPro",
      rating: 4.6,
      reviewCount: 98,
      isBestSeller: false,
      discountPercent: 0,
      specs: [
        "8-in-1: 4K@60Hz HDMI, 100W PD, Gigabit Ethernet",
        "3× USB 3.2 Gen2 + SD/microSD kart okuyucu",
        "Isı dağıtan CNC alüminyum gövde",
        "Tak-çalıştır, macOS & Windows uyumlu",
      ],
    },
  },
  {
    keywords: ["of-tv", "qled", "smart tv"],
    meta: {
      image: "/products/tv.jpg",
      category: "TV, Ses ve Görüntü",
      subCategory: "4K Smart TV",
      brand: "Optix",
      rating: 4.8,
      reviewCount: 229,
      isBestSeller: true,
      discountPercent: 14,
      specs: [
        "55 inç (139 cm) 4K UHD Quantum Dot QLED panel",
        "Dolby Vision, HDR10+ ve 120Hz oyun modu",
        "Google TV işletim sistemi & sesli kumanda",
        "Çerçevesiz ince metal tasarım",
      ],
    },
  },
  {
    keywords: ["soundbar", "atmos"],
    meta: {
      image: "/products/soundbar.svg",
      category: "TV, Ses ve Görüntü",
      subCategory: "Ses Sistemleri",
      brand: "SoundCore",
      rating: 4.7,
      reviewCount: 135,
      isBestSeller: false,
      discountPercent: 17,
      specs: [
        "3.1 Kanal 380W Dolby Atmos & DTS:X ses",
        "Kablosuz 6.5 inç derin bas subwoofer",
        "HDMI eARC, Optik ve Bluetooth 5.3 bağlantısı",
        "Gece modu ve net diyalog iyileştirme",
      ],
    },
  },
  {
    keywords: ["speaker", "hoparlör", "hoparl"],
    meta: {
      image: "/products/speaker.jpg",
      category: "TV, Ses ve Görüntü",
      subCategory: "Ses Sistemleri",
      brand: "SoundCore",
      rating: 4.7,
      reviewCount: 204,
      isBestSeller: false,
      discountPercent: 22,
      specs: [
        "360° çevresel ses & çift pasif bas radyatörü",
        "IP67 su ve toz geçirmez dış mekan tasarımı",
        "24 saat kesintisiz müzik & Bluetooth 5.3",
        "İki hoparlörü stereo eşleştirme (TWS)",
      ],
    },
  },
  {
    keywords: ["monitor", "monitör", "monit"],
    meta: {
      image: "/products/monitor.jpg",
      category: "TV, Ses ve Görüntü",
      subCategory: "Monitör",
      brand: "Optix",
      rating: 4.9,
      reviewCount: 178,
      isBestSeller: false,
      discountPercent: 10,
      specs: [
        "27 inç 4K UHD (3840×2160) IPS panel",
        "%99 sRGB & %95 DCI-P3 renk doğruluğu",
        "65W USB-C tek kablo görüntü + şarj desteği",
        "Pivot, yükseklik ayarlı ergonomik stand",
      ],
    },
  },
  {
    keywords: ["kb-", "klavye", "keyboard"],
    meta: {
      image: "/products/keyboard.jpg",
      category: "Oyuncu & Çevre Birimleri",
      subCategory: "Oyuncu Klavyesi",
      brand: "KeyCraft",
      rating: 4.8,
      reviewCount: 287,
      isBestSeller: true,
      discountPercent: 15,
      specs: [
        "Hot-swappable mekanik anahtarlar (Red Switch)",
        "Alüminyum üst kasa & PBT çift enjeksiyon tuşlar",
        "Kablosuz 2.4GHz, Bluetooth 5.1 ve USB-C 3 mod",
        "Programlanabilir RGB arka aydınlatma",
      ],
    },
  },
  {
    keywords: ["mouse", "fare"],
    meta: {
      image: "/products/mouse.jpg",
      category: "Oyuncu & Çevre Birimleri",
      subCategory: "Oyuncu Faresi",
      brand: "KeyCraft",
      rating: 4.8,
      reviewCount: 245,
      isBestSeller: false,
      discountPercent: 20,
      specs: [
        "26.000 DPI hassas optik sensör",
        "58 gram ultra hafif ergonomik gövde",
        "1000Hz düşük gecikmeli kablosuz alıcı",
        "80 saat pil ömrü & PTFE kaygan ayaklar",
      ],
    },
  },
  {
    keywords: ["headset", "kulak"],
    meta: {
      image: "/products/headset.jpg",
      category: "Oyuncu & Çevre Birimleri",
      subCategory: "Kulaklık",
      brand: "SoundCore",
      rating: 4.9,
      reviewCount: 364,
      isBestSeller: true,
      discountPercent: 13,
      specs: [
        "Hibrit Aktif Gürültü Engelleme (ANC) -42 dB",
        "Hi-Res Audio 40mm dinamik sürücüler",
        "45 saat pil ömrü + 10 dk hızlı şarj",
        "Çift cihaz Bluetooth & çıkarılabilir mikrofon",
      ],
    },
  },
  {
    keywords: ["webcam", "kamera"],
    meta: {
      image: "/products/webcam.jpg",
      category: "Oyuncu & Çevre Birimleri",
      subCategory: "Yayın & Kamera",
      brand: "Optix",
      rating: 4.7,
      reviewCount: 112,
      isBestSeller: false,
      discountPercent: 0,
      specs: [
        "4K UHD 30fps / 1080p 60fps HDR görüntü",
        "Yapay zeka destekli otomatik kadraj & netleme",
        "Çift gürültü engelleyici stereo mikrofon",
        "Manyetik gizlilik kapağı & tripod bağlantısı",
      ],
    },
  },
];

export function getProductVisual(
  product: Pick<Product, "sku" | "name">,
): ProductCatalogMeta {
  const haystack = `${product.sku} ${product.name}`.toLocaleLowerCase("tr-TR");

  for (const rule of META_RULES) {
    if (rule.keywords.some((keyword) => haystack.includes(keyword))) {
      return rule.meta;
    }
  }

  return {
    image: null,
    category: "Oyuncu & Çevre Birimleri",
    subCategory: "Genel Elektronik",
    brand: "OrderFlow",
    rating: 4.6,
    reviewCount: 42,
    isBestSeller: false,
    discountPercent: 0,
    specs: [
      "2 yıl resmi OrderFlow Türkiye garantisi",
      "Aynı gün hızlı kargo seçeneği",
      "14 gün koşulsuz iade güvencesi",
    ],
  };
}

export function getOriginalPrice(price: number, discountPercent: number): number {
  if (discountPercent <= 0) {
    return price;
  }
  return Math.round((price / (1 - discountPercent / 100)) * 100) / 100;
}
