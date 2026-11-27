// Bazario catalogue. Every piece of copy is bilingual so the storefront can
// switch between Bengali (default) and English without a reload. Prices are in
// whole Bangladeshi Taka; the seller catalogue is kept separate from the cart
// so it can be replaced by Supabase queries later without touching the UI.

export type Lang = 'bn' | 'en'
export type Localized = { bn: string; en: string }

export const l = (bn: string, en: string): Localized => ({ bn, en })
export const loc = (value: Localized | string, lang: Lang): string => (typeof value === 'string' ? value : value[lang])

export type CategoryKey = 'mobile' | 'electronics' | 'fashion' | 'beauty' | 'home' | 'kitchen' | 'grocery'
export type CategoryIcon = 'phone' | 'laptop' | 'shirt' | 'sparkles' | 'sofa' | 'kitchen' | 'basket'

export interface Category {
  key: CategoryKey
  name: Localized
  icon: CategoryIcon
  blurb: Localized
}

export const categories: Category[] = [
  { key: 'mobile', name: l('মোবাইল ও গ্যাজেট', 'Mobiles & Gadgets'), icon: 'phone', blurb: l('ফোন, ইয়ারবাডস, স্মার্টওয়াচ', 'Phones, earbuds, smartwatches') },
  { key: 'electronics', name: l('ইলেকট্রনিক্স', 'Electronics'), icon: 'laptop', blurb: l('ল্যাপটপ ও কম্পিউটার', 'Laptops and computing') },
  { key: 'fashion', name: l('ফ্যাশন ও পোশাক', 'Fashion & Apparel'), icon: 'shirt', blurb: l('পাঞ্জাবি, শাড়ি, কুর্তি', 'Panjabi, saree, kurti') },
  { key: 'beauty', name: l('বিউটি ও কেয়ার', 'Beauty & Care'), icon: 'sparkles', blurb: l('স্কিনকেয়ার ও পার্সোনাল কেয়ার', 'Skincare and personal care') },
  { key: 'home', name: l('হোম ও লিভিং', 'Home & Living'), icon: 'sofa', blurb: l('ঘর সাজানোর প্রিমিয়াম পণ্য', 'Considered pieces for the home') },
  { key: 'kitchen', name: l('কিচেন ও অ্যাপ্লায়েন্স', 'Kitchen & Appliances'), icon: 'kitchen', blurb: l('রান্নাঘরের প্রয়োজনীয় সবকিছু', 'Everything for the kitchen') },
  { key: 'grocery', name: l('গ্রোসারি', 'Grocery'), icon: 'basket', blurb: l('খাঁটি খাবার, সোজা গ্রাম থেকে', 'Everyday staples, sourced well') },
]

export const categoryByKey = (key: string) => categories.find((c) => c.key === key)

export interface Seller {
  id: string
  name: Localized
  tagline: Localized
  city: Localized
  rating: number
  reviews: number
  since: number
  verified: boolean
  official?: boolean
  accent: string
  description: Localized
}

export const sellers: Seller[] = [
  {
    id: 'bazario',
    name: l('Bazario অফিসিয়াল', 'Bazario Official'),
    tagline: l('প্ল্যাটফর্ম স্টোর', 'Platform store'),
    city: l('ঢাকা', 'Dhaka'),
    rating: 4.9,
    reviews: 18420,
    since: 2021,
    verified: true,
    official: true,
    accent: '#b4573b',
    description: l(
      'Bazario-র নিজস্ব স্টোর — প্রতিটি পণ্য যাচাই করা, রিটার্ন সহজ আর ডেলিভারি সবচেয়ে দ্রুত।',
      'Our own store — every item inspected, returns effortless and delivery at its fastest.',
    ),
  },
  {
    id: 'gadget-house',
    name: l('গ্যাজেট হাউজ', 'Gadget House'),
    tagline: l('টেক পণ্যের বিশ্বস্ত ঠিকানা', 'Your trusted tech address'),
    city: l('ঢাকা', 'Dhaka'),
    rating: 4.8,
    reviews: 9260,
    since: 2019,
    verified: true,
    accent: '#2f5d4a',
    description: l(
      'অরিজিনাল গ্যাজেট আর অফিসিয়াল ওয়ারেন্টি — ২০১৯ সাল থেকে ঢাকা থেকে সারা দেশে ডেলিভারি।',
      'Genuine gadgets with official warranty, shipping nationwide from Dhaka since 2019.',
    ),
  },
  {
    id: 'rongdhonu',
    name: l('রঙধনু ফ্যাশন', 'Rongdhonu Fashion'),
    tagline: l('দেশি তাঁত, আধুনিক ছাঁদ', 'Local craft, modern cuts'),
    city: l('নারায়ণগঞ্জ', 'Narayanganj'),
    rating: 4.7,
    reviews: 7315,
    since: 2017,
    verified: true,
    accent: '#8d3f6b',
    description: l(
      'জামদানি আর হাতে বোনা কাপড়ের সঙ্গে আধুনিক ডিজাইন — রঙধনু ফ্যাশনের প্রতিটি পোশাক ছোট ব্যাচে তৈরি।',
      'Handloom jamdani and modern silhouettes, made in small batches by Rongdhonu.',
    ),
  },
  {
    id: 'glow',
    name: l('গ্লো অ্যান্ড কো.', 'Glow & Co.'),
    tagline: l('ত্বক ও চুলের যত্ন', 'Skincare, thoughtfully made'),
    city: l('ঢাকা', 'Dhaka'),
    rating: 4.8,
    reviews: 5890,
    since: 2020,
    verified: true,
    accent: '#a98446',
    description: l(
      'ডার্মাটোলজিস্ট-পরামর্শকৃত, প্যারাবেন-মুক্ত ফর্মুলা। প্রতিটি ব্যাচ ত্বক-পরীক্ষিত।',
      'Dermatologist-guided, paraben-free formulas. Every batch is skin-tested.',
    ),
  },
  {
    id: 'chittagong-home',
    name: l('চিটাগাং হোম স্টুডিও', 'Chittagong Home Studio'),
    tagline: l('ধীরে তৈরি, দীর্ঘদিনের জন্য', 'Made slowly, kept for years'),
    city: l('চট্টগ্রাম', 'Chattogram'),
    rating: 4.9,
    reviews: 3140,
    since: 2018,
    verified: true,
    accent: '#7c5a3c',
    description: l(
      'লিনেন, মৃৎশিল্প আর কাঠের কাজ — চট্টগ্রামের স্টুডিও থেকে হাতে তৈরি ঘর সাজানোর পণ্য।',
      'Linen, ceramics and woodwork, handmade in a small Chattogram studio.',
    ),
  },
  {
    id: 'freshbazar',
    name: l('ফ্রেশ বাজার বিডি', 'FreshBazar BD'),
    tagline: l('খাঁটি খাবার, সোজা মাঠ থেকে', 'Honest staples, direct from source'),
    city: l('সাভার', 'Savar'),
    rating: 4.6,
    reviews: 12480,
    since: 2021,
    verified: true,
    accent: '#3f6b3a',
    description: l(
      'কৃষকের কাছ থেকে সরাসরি কেনা চাল, ডাল, তেল আর মসলা — প্রতিদিন সকালে প্যাক করা হয়।',
      'Rice, pulses, oil and spices bought direct from growers, packed fresh each morning.',
    ),
  },
]

export const sellerById = (id: string) => sellers.find((s) => s.id === id)

export interface ProductOption {
  name: Localized
  values: Localized[]
}

export interface Product {
  slug: string
  name: Localized
  category: CategoryKey
  seller: string
  price: number
  compareAt?: number
  image: string
  badge?: 'new' | 'bestseller' | 'limited'
  short: Localized
  description: Localized
  details: Localized[]
  options?: ProductOption
  rating: number
  reviews: number
  sold: number
  stock: number
  /** Fixed amount, in Taka, a reseller earns per unit sold. */
  commission: number
  featured?: boolean
  newArrival?: boolean
}

const IMG = '/images/market'
const HOME = '/images'

export const products: Product[] = [
  // Mobiles & gadgets
  {
    slug: 'nova-x9-pro',
    name: l('নোভা X9 প্রো ৫জি (১২৮ জিবি)', 'Nova X9 Pro 5G (128GB)'),
    category: 'mobile',
    seller: 'gadget-house',
    price: 42990,
    compareAt: 47900,
    image: `${IMG}/phone.jpg`,
    badge: 'bestseller',
    short: l('৬.৭" AMOLED, ৫০MP ক্যামেরা', '6.7" AMOLED, 50MP camera'),
    description: l(
      'প্রতিদিনের জন্য তৈরি ফ্ল্যাগশিপ — বড় AMOLED ডিসপ্লে, সারাদিনের ব্যাটারি আর কম আলোতেও পরিষ্কার ছবি তোলার ৫০ মেগাপিক্সেল ক্যামেরা।',
      'A flagship made for everyday use: a bright AMOLED display, all-day battery and a 50MP camera that stays sharp in low light.',
    ),
    details: [
      l('১২৮ জিবি স্টোরেজ, ৮ জিবি র‍্যাম', '128GB storage, 8GB RAM'),
      l('৫০০০mAh ব্যাটারি, ৬৭W ফাস্ট চার্জিং', '5000mAh battery, 67W fast charging'),
      l('১ বছরের অফিসিয়াল ওয়ারেন্টি', '1 year official warranty'),
    ],
    options: {
      name: l('রঙ', 'Colour'),
      values: [l('মিডনাইট ব্ল্যাক', 'Midnight Black'), l('স্টোন গ্রে', 'Stone Grey'), l('সিলভার', 'Silver')],
    },
    rating: 4.8,
    reviews: 1284,
    sold: 2340,
    stock: 32,
    commission: 2500,
    featured: true,
    newArrival: true,
  },
  {
    slug: 'airbeat-pro-earbuds',
    name: l('এয়ারবিট প্রো ওয়্যারলেস ইয়ারবাডস', 'AirBeat Pro Wireless Earbuds'),
    category: 'mobile',
    seller: 'gadget-house',
    price: 3490,
    compareAt: 4500,
    image: `${IMG}/earbuds.jpg`,
    badge: 'bestseller',
    short: l('ANC, ৩৬ ঘণ্টা ব্যাটারি', 'ANC, 36-hour battery'),
    description: l(
      'অ্যাক্টিভ নয়েজ ক্যানসেলিং আর হালকা ওজনের ডিজাইন — যাতায়াত, কল আর কাজের জন্য একটাই জোড়া যথেষ্ট।',
      'Active noise cancellation in a featherweight shell: one pair that covers your commute, calls and workday.',
    ),
    details: [
      l('ANC + ট্রান্সপারেন্সি মোড', 'ANC with transparency mode'),
      l('কেসসহ ৩৬ ঘণ্টা প্লেব্যাক', '36 hours playback with case'),
      l('IPX5 পানি-প্রতিরোধী', 'IPX5 water resistant'),
    ],
    options: {
      name: l('রঙ', 'Colour'),
      values: [l('সাদা', 'Cloud White'), l('কালো', 'Graphite'), l('বেইজ', 'Warm Beige')],
    },
    rating: 4.7,
    reviews: 962,
    sold: 4120,
    stock: 84,
    commission: 260,
    featured: true,
  },
  {
    slug: 'nova-watch-s2',
    name: l('নোভা ওয়াচ S2 স্মার্টওয়াচ', 'Nova Watch S2 Smartwatch'),
    category: 'mobile',
    seller: 'bazario',
    price: 6290,
    compareAt: 7500,
    image: `${IMG}/gadgets.jpg`,
    badge: 'new',
    short: l('AMOLED, ১৪ দিনের ব্যাটারি', 'AMOLED, 14-day battery'),
    description: l(
      'স্লিম স্টেইনলেস বডি, স্পষ্ট AMOLED স্ক্রিন আর সপ্তাহে একবার চার্জ করলেই চলে — স্বাস্থ্য ট্র্যাকিংসহ।',
      'A slim stainless body, crisp AMOLED screen and a charger you can forget about for a fortnight.',
    ),
    details: [
      l('হার্ট রেট ও SpO2 মনিটর', 'Heart rate and SpO2 monitoring'),
      l('১২০+ স্পোর্টস মোড', '120+ sport modes'),
      l('৫ ATM পানি-প্রতিরোধী', '5 ATM water resistance'),
    ],
    rating: 4.6,
    reviews: 431,
    sold: 1890,
    stock: 46,
    commission: 450,
    featured: true,
    newArrival: true,
  },
  {
    slug: 'powerbank-20000',
    name: l('২০,০০০mAh ফাস্ট চার্জিং পাওয়ার ব্যাংক', '20,000mAh Fast-Charging Power Bank'),
    category: 'mobile',
    seller: 'gadget-house',
    price: 2190,
    compareAt: 2800,
    image: `${IMG}/gadgets.jpg`,
    short: l('২২.৫W আউটপুট, ডুয়াল পোর্ট', '22.5W output, dual port'),
    description: l(
      'দুই ফোন একসাথে চার্জ করার মতো ক্ষমতা, তবু ব্যাগে সহজেই ঢুকে যায়। ফ্লাইট-সেফ আর দ্রুত চার্জিং সাপোর্ট।',
      'Enough capacity for two phones at once in a shape that still slips into a bag. Flight-safe, fast-charging.',
    ),
    details: [
      l('USB-C ও USB-A ডুয়াল আউটপুট', 'USB-C and USB-A dual output'),
      l('১৮W ইনপুট, ৪ ঘণ্টায় ফুল চার্জ', '18W input, full in 4 hours'),
      l('৬ মাসের রিপ্লেসমেন্ট ওয়ারেন্টি', '6 month replacement warranty'),
    ],
    rating: 4.5,
    reviews: 687,
    sold: 3280,
    stock: 120,
    commission: 180,
  },
  {
    slug: 'boom-mini-speaker',
    name: l('বুম মিনি ব্লুটুথ স্পিকার', 'Boom Mini Bluetooth Speaker'),
    category: 'mobile',
    seller: 'bazario',
    price: 2890,
    image: `${IMG}/earbuds.jpg`,
    short: l('৩৬০° সাউন্ড, IP67', '360° sound, IP67'),
    description: l(
      'হাতের তালুর সাইজে ভরাট আওয়াজ। জানালা খোলা বারান্দা থেকে সমুদ্রসৈকত — যেখানে যান, সঙ্গে নিয়ে যান।',
      'Room-filling sound from a palm-sized speaker. From the balcony to the beach, it travels well.',
    ),
    details: [
      l('১২ ঘণ্টা প্লেব্যাক', '12 hours playback'),
      l('IP67 ধুলা ও পানি-প্রতিরোধী', 'IP67 dust and water resistant'),
      l('দুটি স্পিকার জোড়া লাগানো যায়', 'Pair two speakers together'),
    ],
    rating: 4.6,
    reviews: 214,
    sold: 940,
    stock: 58,
    commission: 220,
    newArrival: true,
  },
  {
    slug: 'magsafe-powerbank',
    name: l('১০,০০০mAh ম্যাগসেফ পাওয়ার ব্যাংক', '10,000mAh MagSafe Power Bank'),
    category: 'mobile',
    seller: 'bazario',
    price: 3290,
    image: `${IMG}/gadgets.jpg`,
    short: l('ম্যাগনেটিক ওয়্যারলেস চার্জিং', 'Magnetic wireless charging'),
    description: l(
      'ফোনের পিঠে চুম্বকে আটকে যায়, তারের ঝামেলা নেই। হাতের মুঠোয় ১০,০০০mAh নিরাপত্তা।',
      'Snaps magnetically to the back of your phone, no cable required. 10,000mAh of reassurance in your pocket.',
    ),
    details: [
      l('১৫W ম্যাগনেটিক ওয়্যারলেস', '15W magnetic wireless'),
      l('স্লিম অ্যালুমিনিয়াম বডি', 'Slim aluminium body'),
      l('ওভারহিট প্রোটেকশন', 'Overheat protection'),
    ],
    rating: 4.5,
    reviews: 176,
    sold: 610,
    stock: 40,
    commission: 250,
  },

  // Electronics
  {
    slug: 'slimbook-14',
    name: l('স্লিমবুক ১৪" ল্যাপটপ (১৬/৫১২)', 'SlimBook 14" Laptop (16/512)'),
    category: 'electronics',
    seller: 'bazario',
    price: 89900,
    compareAt: 98000,
    image: `${IMG}/laptop.jpg`,
    badge: 'new',
    short: l('১৬ জিবি র‍্যাম, ৫১২ জিবি SSD', '16GB RAM, 512GB SSD'),
    description: l(
      'অফিস, ডিজাইন আর পড়াশোনার জন্য হালকা ও শক্তিশালী ল্যাপটপ। ব্যাকলিট কী-বোর্ড আর সারাদিনের ব্যাটারি।',
      'A light, capable laptop for work, design and study, with a backlit keyboard and genuine all-day battery.',
    ),
    details: [
      l('১৪" ২.৮K IPS ডিসপ্লে', '14" 2.8K IPS display'),
      l('১৬ জিবি LPDDR5, ৫১২ জিবি NVMe', '16GB LPDDR5, 512GB NVMe'),
      l('২ বছরের অফিসিয়াল ওয়ারেন্টি', '2 year official warranty'),
    ],
    options: {
      name: l('কনফিগারেশন', 'Configuration'),
      values: [l('১৬ জিবি / ৫১২ জিবি', '16GB / 512GB'), l('১৬ জিবি / ১ টিবি', '16GB / 1TB')],
    },
    rating: 4.8,
    reviews: 312,
    sold: 480,
    stock: 14,
    commission: 5000,
    featured: true,
    newArrival: true,
  },
  {
    slug: 'wifi6-router',
    name: l('Wi-Fi 6 ডুয়াল ব্যান্ড রাউটার', 'Wi-Fi 6 Dual-Band Router'),
    category: 'electronics',
    seller: 'gadget-house',
    price: 5490,
    compareAt: 6500,
    image: `${IMG}/gadgets.jpg`,
    short: l('AX3000, ৪টি অ্যান্টেনা', 'AX3000, four antennas'),
    description: l(
      'পুরো বাসায় নির্ভরযোগ্য কাভারেজ। একসাথে অনেক ডিভাইস চললেও গতি থাকে অটুট।',
      'Reliable coverage for the whole flat, with speed that holds up when every device is online at once.',
    ),
    details: [
      l('AX3000 ডুয়াল ব্যান্ড', 'AX3000 dual band'),
      l('৪টি হাই-গেইন অ্যান্টেনা', 'Four high-gain antennas'),
      l('অ্যাপ-ভিত্তিক সেটআপ', 'App-based setup'),
    ],
    rating: 4.6,
    reviews: 198,
    sold: 720,
    stock: 26,
    commission: 400,
  },
  {
    slug: 'keyboard-mouse-combo',
    name: l('ওয়্যারলেস কী-বোর্ড ও মাউস কম্বো', 'Wireless Keyboard & Mouse Combo'),
    category: 'electronics',
    seller: 'bazario',
    price: 2650,
    compareAt: 3200,
    image: `${IMG}/laptop.jpg`,
    short: l('ব্লুটুথ, মাল্টি-ডিভাইস', 'Bluetooth, multi-device'),
    description: l(
      'একটি কী-বোর্ডে তিনটি ডিভাইস — ল্যাপটপ, ট্যাব আর ফোনের মধ্যে এক বাটনে বদলান।',
      'Three devices, one keyboard. Switch between laptop, tablet and phone with a single key.',
    ),
    details: [
      l('৩টি ডিভাইস পর্যন্ত কানেক্ট', 'Connects up to 3 devices'),
      l('নীরব কী-স্ট্রোক', 'Quiet keys'),
      l('৬ মাসের ব্যাটারি লাইফ', 'Six months battery life'),
    ],
    rating: 4.4,
    reviews: 143,
    sold: 860,
    stock: 52,
    commission: 200,
  },
  {
    slug: 'monitor-24',
    name: l('২৪" ফুল HD আইপিএস মনিটর', '24" Full HD IPS Monitor'),
    category: 'electronics',
    seller: 'gadget-house',
    price: 18500,
    compareAt: 21000,
    image: `${IMG}/laptop.jpg`,
    short: l('৭৫Hz, স্লিম বেজেল', '75Hz, slim bezel'),
    description: l(
      'প্রতিদিনের কাজ আর সিনেমার জন্য স্পষ্ট, রঙিন ডিসপ্লে। চোখের ক্লান্তি কমাতে লো-ব্লু লাইট মোড।',
      'A crisp, colour-accurate display for work and films, with a low-blue-light mode for long days.',
    ),
    details: [
      l('১৯২০×১০৮০ IPS প্যানেল', '1920×1080 IPS panel'),
      l('HDMI ও VGA ইনপুট', 'HDMI and VGA input'),
      l('অ্যাডজাস্টেবল স্ট্যান্ড', 'Adjustable stand'),
    ],
    rating: 4.5,
    reviews: 156,
    sold: 430,
    stock: 18,
    commission: 900,
  },

  // Fashion
  {
    slug: 'cotton-panjabi',
    name: l('প্রিমিয়াম কটন পাঞ্জাবি', 'Premium Cotton Panjabi'),
    category: 'fashion',
    seller: 'rongdhonu',
    price: 1890,
    compareAt: 2500,
    image: `${IMG}/panjabi.jpg`,
    badge: 'bestseller',
    short: l('হাতে সেলাই, আরামদায়ক কটন', 'Hand-finished, easy cotton'),
    description: l(
      'উৎসব থেকে অফিস — যেকোনো occasion-এ মানানসই। নরম কটন, পরিচ্ছন্ন কাট আর কলারে সূক্ষ্ম এমব্রয়ডারি।',
      'From Eid to the office without changing. Soft cotton, a clean cut and quiet embroidery at the collar.',
    ),
    details: [
      l('১০০% কটন, প্রি-শ্রাঙ্ক', '100% cotton, pre-shrunk'),
      l('মেশিন ওয়াশ', 'Machine washable'),
      l('S থেকে XXL', 'Sizes S to XXL'),
    ],
    options: {
      name: l('সাইজ', 'Size'),
      values: [l('S', 'S'), l('M', 'M'), l('L', 'L'), l('XL', 'XL'), l('XXL', 'XXL')],
    },
    rating: 4.7,
    reviews: 845,
    sold: 3560,
    stock: 63,
    commission: 180,
    featured: true,
  },
  {
    slug: 'jamdani-saree',
    name: l('হ্যান্ডলুম জামদানি শাড়ি', 'Handloom Jamdani Saree'),
    category: 'fashion',
    seller: 'rongdhonu',
    price: 6500,
    compareAt: 8000,
    image: `${IMG}/saree.jpg`,
    badge: 'limited',
    short: l('তাঁতে বোনা, সোনালি পাড়', 'Handwoven, gold border'),
    description: l(
      'নারায়ণগঞ্জের তাঁতিদের হাতে বোনা জামদানি। প্রতিটি পাড় আলাদা, প্রতিটি শাড়ি একটাই।',
      'Woven by handloom weavers in Narayanganj. Every border is a little different, every saree is one of a few.',
    ),
    details: [
      l('খাঁটি সুতি-সিল্ক মিশ্রণ', 'Pure cotton-silk blend'),
      l('১২ হাত, ব্লাউজ পিসসহ', '12 haat, with blouse piece'),
      l('ড্রাই ক্লিন', 'Dry clean only'),
    ],
    rating: 4.9,
    reviews: 320,
    sold: 640,
    stock: 9,
    commission: 600,
    featured: true,
  },
  {
    slug: 'cotton-three-piece',
    name: l('সফট কটন থ্রি-পিস', 'Soft Cotton Three-Piece'),
    category: 'fashion',
    seller: 'rongdhonu',
    price: 2450,
    compareAt: 3200,
    image: `${IMG}/saree.jpg`,
    short: l('কুর্তি, সালোয়ার ও ওড়না', 'Kurti, salwar and dupatta'),
    description: l(
      'সারাদিন পরে থাকার মতো আরাম। হালকা কটন, শ্বাসপ্রশ্বাসযোগ্য কাপড় আর মিনিমাল প্রিন্ট।',
      'Made to be worn all day: light cotton, breathable fabric and a restrained print.',
    ),
    details: [
      l('৩ পিস সেট, কটন', 'Three-piece cotton set'),
      l('কুর্তির দৈর্ঘ্য ৪২"', 'Kurti length 42"'),
      l('হাতে ধোয়া ভালো', 'Best hand washed'),
    ],
    options: {
      name: l('সাইজ', 'Size'),
      values: [l('M', 'M'), l('L', 'L'), l('XL', 'XL')],
    },
    rating: 4.6,
    reviews: 412,
    sold: 1680,
    stock: 38,
    commission: 250,
  },
  {
    slug: 'linen-shirt',
    name: l('লিনেন শার্ট', 'Washed Linen Shirt'),
    category: 'fashion',
    seller: 'rongdhonu',
    price: 1650,
    image: `${IMG}/panjabi.jpg`,
    short: l('হালকা, গরমে আরামদায়ক', 'Light and cool in the heat'),
    description: l(
      'ঢাকার গরমে সবচেয়ে আরামদায়ক শার্ট। ওয়াশড লিনেন, ঢিলেঢালা কাট, সারাদিন ভাঁজ ঠিক থাকে।',
      'The most comfortable shirt for Dhaka heat. Washed linen, a relaxed cut that stays crisp.',
    ),
    details: [
      l('১০০% ওয়াশড লিনেন', '100% washed linen'),
      l('রেগুলার ফিট', 'Regular fit'),
      l('মেশিন ওয়াশ কোল্ড', 'Machine wash cold'),
    ],
    options: {
      name: l('রঙ', 'Colour'),
      values: [l('সাদা', 'White'), l('অফ-হোয়াইট', 'Off-white'), l('সেজ', 'Sage')],
    },
    rating: 4.5,
    reviews: 238,
    sold: 890,
    stock: 42,
    commission: 150,
    newArrival: true,
  },
  {
    slug: 'casual-sneakers',
    name: l('ক্যাজুয়াল লেদার স্নিকার্স', 'Casual Leather Sneakers'),
    category: 'fashion',
    seller: 'bazario',
    price: 3590,
    compareAt: 4500,
    image: `${IMG}/sneakers.jpg`,
    badge: 'bestseller',
    short: l('সফট লেদার, কুশন সোল', 'Soft leather, cushioned sole'),
    description: l(
      'সরল ডিজাইন, সারাদিনের আরাম। হালকা রাবার সোল আর নরম লেদার আপার — পোশাকের সঙ্গে সবসময় মানায়।',
      'A quiet design that goes with everything, with a light rubber sole and soft leather upper.',
    ),
    details: [
      l('জেনুইন লেদার আপার', 'Genuine leather upper'),
      l('মেমরি ফোম ইনসোল', 'Memory foam insole'),
      l('সাইজ ৩৯–৪৫', 'Sizes 39–45'),
    ],
    options: {
      name: l('সাইজ', 'Size'),
      values: [l('৩৯', '39'), l('৪০', '40'), l('৪১', '41'), l('৪২', '42'), l('৪৩', '43'), l('৪৪', '44')],
    },
    rating: 4.6,
    reviews: 526,
    sold: 2140,
    stock: 57,
    commission: 320,
    featured: true,
  },
  {
    slug: 'geometric-kurti',
    name: l('জিওমেট্রিক প্রিন্ট কুর্তি', 'Geometric Print Kurti'),
    category: 'fashion',
    seller: 'rongdhonu',
    price: 1290,
    compareAt: 1750,
    image: `${IMG}/saree.jpg`,
    short: l('ঢিলেঢালা ফিট, পকেটসহ', 'Relaxed fit, with pockets'),
    description: l(
      'প্রতিদিনের জন্য সহজ একটি কুর্তি — নরম কটন, দুই পাশে পকেট আর মিনিমাল জিওমেট্রিক প্রিন্ট।',
      'An easy everyday kurti: soft cotton, side pockets and a restrained geometric print.',
    ),
    details: [
      l('১০০% কটন', '100% cotton'),
      l('দুই পাশে পকেট', 'Two side pockets'),
      l('হালকা মেশিন ওয়াশ', 'Gentle machine wash'),
    ],
    rating: 4.5,
    reviews: 302,
    sold: 1420,
    stock: 70,
    commission: 130,
  },

  // Beauty
  {
    slug: 'vitamin-c-serum',
    name: l('ভিটামিন-সি ফেস সিরাম ৩০ml', 'Vitamin C Face Serum 30ml'),
    category: 'beauty',
    seller: 'glow',
    price: 1190,
    compareAt: 1550,
    image: `${IMG}/skincare.jpg`,
    badge: 'bestseller',
    short: l('১০% ভিটামিন সি, উজ্জ্বল ত্বক', '10% vitamin C for brighter skin'),
    description: l(
      'প্রতিদিন সকালে কয়েক ফোঁটা — ত্বকের উজ্জ্বলতা বাড়াতে আর দাগ হালকা করতে সাহায্য করে। অ্যালকোহল-মুক্ত।',
      'A few drops each morning to brighten tone and soften marks. Alcohol-free and gentle enough for daily use.',
    ),
    details: [
      l('১০% স্টেবিলাইজড ভিটামিন সি', '10% stabilised vitamin C'),
      l('হায়ালুরোনিক অ্যাসিড ও ভিটামিন ই', 'Hyaluronic acid and vitamin E'),
      l('সব ত্বকের জন্য উপযোগী', 'Suitable for all skin types'),
    ],
    rating: 4.7,
    reviews: 986,
    sold: 3840,
    stock: 92,
    commission: 150,
    featured: true,
    newArrival: true,
  },
  {
    slug: 'hydrating-face-cream',
    name: l('হাইড্রেটিং ফেস ক্রিম ৫০g', 'Hydrating Face Cream 50g'),
    category: 'beauty',
    seller: 'glow',
    price: 1450,
    compareAt: 1800,
    image: `${IMG}/skincare.jpg`,
    short: l('সিরামাইড ও শিয়া বাটার', 'Ceramides and shea butter'),
    description: l(
      'হালকা অথচ গভীর আর্দ্রতা। সিরামাইড আর শিয়া বাটারের মিশ্রণ ত্বকের বাধা মজবুত রাখে, চিটচিটে ভাব ছাড়াই।',
      'Light but deeply hydrating. Ceramides and shea butter support the skin barrier without any tackiness.',
    ),
    details: [
      l('নন-কমেডোজেনিক', 'Non-comedogenic'),
      l('প্যারাবেন ও ফ্রেগরেন্স-মুক্ত', 'Paraben and fragrance free'),
      l('সকাল ও রাতে ব্যবহারযোগ্য', 'For morning and night'),
    ],
    rating: 4.6,
    reviews: 512,
    sold: 1760,
    stock: 64,
    commission: 180,
  },
  {
    slug: 'sunscreen-spf50',
    name: l('সানস্ক্রিন SPF 50+ PA+++', 'Sunscreen SPF 50+ PA+++'),
    category: 'beauty',
    seller: 'glow',
    price: 980,
    compareAt: 1250,
    image: `${IMG}/skincare.jpg`,
    badge: 'bestseller',
    short: l('হালকা ফিনিশ, সাদা দাগ নেই', 'Light finish, no white cast'),
    description: l(
      'বাংলাদেশের রোদে প্রতিদিনের সুরক্ষা। পানি-প্রতিরোধী, মেকআপের নিচে চলে আর সাদা দাগ ফেলে না।',
      'Everyday protection for Bangladeshi sun. Water resistant, make-up friendly and no white cast.',
    ),
    details: [
      l('SPF 50+ PA+++ সুরক্ষা', 'SPF 50+ PA+++ protection'),
      l('অয়েলি নয়, ম্যাট ফিনিশ', 'Non-greasy matte finish'),
      l('৫০ml', '50ml'),
    ],
    rating: 4.8,
    reviews: 1240,
    sold: 4650,
    stock: 110,
    commission: 120,
    featured: true,
  },
  {
    slug: 'natural-hair-oil',
    name: l('ন্যাচারাল হেয়ার অয়েল ১০০ml', 'Natural Hair Oil 100ml'),
    category: 'beauty',
    seller: 'glow',
    price: 650,
    compareAt: 850,
    image: `${IMG}/skincare.jpg`,
    short: l('নারকেল, জোজোবা ও আমলা', 'Coconut, jojoba and amla'),
    description: l(
      'ঠান্ডা চাপা তেলের মিশ্রণ — মাথার ত্বক পুষ্ট রাখে, চুল নরম ও চকচকে করে। রাতে লাগিয়ে সকালে ধুয়ে ফেলুন।',
      'A cold-pressed blend that nourishes the scalp and leaves hair soft and glossy. Apply at night, wash in the morning.',
    ),
    details: [
      l('ন্যাচারাল উপাদান, কোনো মিনারেল অয়েল নয়', 'Natural ingredients, no mineral oil'),
      l('সব চুলের জন্য', 'For all hair types'),
      l('হাতে তৈরি, ছোট ব্যাচে', 'Handmade in small batches'),
    ],
    rating: 4.5,
    reviews: 366,
    sold: 1290,
    stock: 0,
    commission: 90,
  },
  {
    slug: 'oud-rose-perfume',
    name: l('আউড অ্যান্ড রোজ পারফিউম ৫০ml', 'Oud & Rose Perfume 50ml'),
    category: 'beauty',
    seller: 'glow',
    price: 2300,
    compareAt: 2900,
    image: `${IMG}/skincare.jpg`,
    short: l('দীর্ঘস্থায়ী, ইউনিসেক্স', 'Long-lasting, unisex'),
    description: l(
      'গোলাপ, আউড আর সামান্য ভ্যানিলার মিশ্রণ — সন্ধ্যার জন্য তৈরি, তবু সারাদিন থাকে।',
      'Rose, oud and a trace of vanilla: made for the evening, but it stays all day.',
    ),
    details: [
      l('ইউ ডি পারফিউম কনসেন্ট্রেশন', 'Eau de parfum concentration'),
      l('৮–১০ ঘণ্টা স্থায়িত্ব', '8–10 hours of wear'),
      l('ইউনিসেক্স', 'Unisex'),
    ],
    rating: 4.7,
    reviews: 208,
    sold: 740,
    stock: 23,
    commission: 280,
  },

  // Home & living
  {
    slug: 'washed-linen-throw',
    name: l('ওয়াশড লিনেন থ্রো', 'Washed Linen Throw'),
    category: 'home',
    seller: 'chittagong-home',
    price: 4200,
    compareAt: 5200,
    image: `${HOME}/throw.jpg`,
    badge: 'new',
    short: l('১৩০ × ১৮০ সেমি, ওট রঙ', '130 × 180 cm, oat'),
    description: l(
      'ভারী ইউরোপিয়ান ফ্ল্যাক্স, বারবার ধোয়া যত্নে নরম হয়েছে। হাতে পাকানো ঝালর, প্রতিবার ব্যবহারে আরাম।',
      'Heavyweight European flax, stone-washed soft. Hand-twisted fringe that gets better with use.',
    ),
    details: [
      l('১৩০ × ১৮০ সেমি', '130 × 180 cm'),
      l('১০০% ফ্ল্যাক্স লিনেন', '100% flax linen'),
      l('মেশিন ওয়াশ কোল্ড', 'Machine wash cold'),
    ],
    options: {
      name: l('রঙ', 'Colour'),
      values: [l('燕麦', 'Oat'), l('চারকোল', 'Charcoal'), l('সেজ', 'Sage')],
    },
    rating: 4.9,
    reviews: 184,
    sold: 420,
    stock: 16,
    commission: 380,
    featured: true,
    newArrival: true,
  },
  {
    slug: 'brass-table-lamp',
    name: l('ব্রাস টেবিল ল্যাম্প', 'Brass Table Lamp'),
    category: 'home',
    seller: 'chittagong-home',
    price: 6800,
    image: `${HOME}/lamp.jpg`,
    short: l('ব্রাশড ব্রাস ও লিনেন শেড', 'Brushed brass, linen shade'),
    description: l(
      'টেপারড ব্রাস বেস আর প্রাকৃতিক লিনেন শেড — আলোকে উষ্ণ করে তোলে। বিছানার পাশে বা ডেস্কের কোণে।',
      'A tapered brass base and natural linen shade turn any bulb warm. Made for a bedside or desk corner.',
    ),
    details: [
      l('উচ্চতা ৪২ সেমি', '42 cm tall'),
      l('E27 ফিটিং, বাল্ব অন্তর্ভুক্ত', 'E27 fitting, bulb included'),
      l('ইনলাইন ডিমার', 'Inline dimmer switch'),
    ],
    rating: 4.8,
    reviews: 96,
    sold: 210,
    stock: 12,
    commission: 600,
    featured: true,
  },
  {
    slug: 'terracotta-vase',
    name: l('টেরাকোটা ফুলদানি', 'Terracotta Vase'),
    category: 'home',
    seller: 'chittagong-home',
    price: 2400,
    image: `${HOME}/vase.jpg`,
    short: l('আনগ্লেজড, ৩৪ সেমি', 'Unglazed, 34 cm'),
    description: l(
      'একটি ডাল রাখার জন্য সরু গলার লম্বা ফুলদানি। আনগ্লেজড রাখা হয়েছে যেন কাদামাটির নরম, চকচকে ভাব অটুট থাকে।',
      'A tall bottle vase with a narrow neck for a single branch, left unglazed so the clay keeps its chalky surface.',
    ),
    details: [
      l('৩৪ সেমি উচ্চতা', '34 cm tall'),
      l('ভেতরে পানি-প্রতিরোধী সিল', 'Water-resistant interior seal'),
      l('মুছে পরিষ্কার করুন', 'Wipe clean'),
    ],
    rating: 4.7,
    reviews: 72,
    sold: 180,
    stock: 21,
    commission: 220,
  },
  {
    slug: 'walnut-serving-board',
    name: l('ওয়ালনাট সার্ভিং বোর্ড', 'Walnut Serving Board'),
    category: 'home',
    seller: 'chittagong-home',
    price: 3200,
    image: `${HOME}/board.jpg`,
    short: l('সলিড ওয়ালনাট, ৬০ সেমি', 'Solid walnut, 60 cm'),
    description: l(
      'এক টুকরো আমেরিকান কালো ওয়ালনাট থেকে কাটা লম্বা বোর্ড, হাতে ধরার জন্য বাঁকানো হাতল।',
      'A long board cut from a single piece of American black walnut, with a handle turned for the palm.',
    ),
    details: [
      l('৬০ × ১৪ সেমি', '60 × 14 cm'),
      l('খাদ্য-নিরাপদ তেল দিয়ে ফিনিশ', 'Finished with food-safe oil'),
      l('হাত ধুয়ে শুকিয়ে রাখুন', 'Hand wash and dry'),
    ],
    rating: 4.8,
    reviews: 58,
    sold: 140,
    stock: 18,
    commission: 300,
  },
  {
    slug: 'speckled-mug-pair',
    name: l('স্পেকলড মগ (জোড়া)', 'Speckled Mug, Pair'),
    category: 'home',
    seller: 'chittagong-home',
    price: 1650,
    image: `${HOME}/mugs.jpg`,
    short: l('৩২০ml, আটলান্টিক সিরামিক', '320ml, matte stoneware'),
    description: l(
      'প্রশস্ত হাতল আর পাতলা ঠোঁট — চা বা কফি, দুটোর জন্যই উপযুক্ত। স্পেকল আসে কাদামাটির লোহা থেকে, তাই দুটি এক নয়।',
      'A generous handle and a thin lip, good for tea or coffee. The speckle comes from iron in the clay, so no two match.',
    ),
    details: [
      l('দুটি মগ, ৩২০ml প্রতিটি', 'Set of two, 320ml each'),
      l('মাইক্রোওয়েভ ও ডিশওয়াশার সেফ', 'Microwave and dishwasher safe'),
      l('হাতে তৈরি', 'Hand-thrown'),
    ],
    rating: 4.8,
    reviews: 134,
    sold: 380,
    stock: 45,
    commission: 160,
  },
  {
    slug: 'soy-candle',
    name: l('সুগন্ধি সয় ক্যান্ডেল', 'Scented Soy Candle'),
    category: 'home',
    seller: 'chittagong-home',
    price: 1350,
    compareAt: 1700,
    image: `${HOME}/candle.jpg`,
    short: l('সিডার ও ডুমুর, ৫০ ঘণ্টা', 'Cedar and fig, 50 hours'),
    description: l(
      'শুকনো সিডার, সবুজ ডুমুর আর একটু ধোঁয়ার গন্ধ। ছোট ব্যাচে অ্যাম্বার গ্লাসে ঢালা, কাঠের ঢাকনাসহ।',
      'Dry cedar, green fig and a little smoke, poured in small batches into reusable amber glass.',
    ),
    details: [
      l('প্রায় ৫০ ঘণ্টা জ্বলে', 'Burns for about 50 hours'),
      l('সয় ওয়াক্স, কটন উইক', 'Soy wax, cotton wick'),
      l('পুনরায় ব্যবহারযোগ্য গ্লাস', 'Reusable glass jar'),
    ],
    options: {
      name: l('সুগন্ধ', 'Scent'),
      values: [l('সিডার ও ডুমুর', 'Cedar and fig'), l('তামাক পাতা', 'Tobacco leaf'), l('সামুদ্রিক লবণ', 'Sea salt')],
    },
    rating: 4.7,
    reviews: 246,
    sold: 690,
    stock: 36,
    commission: 140,
  },
  {
    slug: 'incense-holder',
    name: l('হ্যান্ড-ক্যারোভড ধূপদানি', 'Hand-carved Incense Holder'),
    category: 'home',
    seller: 'chittagong-home',
    price: 980,
    image: `${HOME}/incense.jpg`,
    badge: 'limited',
    short: l('প্রাকৃতিক সাবানপাথর', 'Natural soapstone'),
    description: l(
      'এক টুকরো কালো সাবানপাথর, হাতে খোদাই করা। এত ভারী যে জায়গা থেকে নড়ে না, এত ছোট যে ভ্রমণে যায়।',
      'A pebble of black soapstone, carved and polished by hand. Heavy enough to stay put, small enough to travel.',
    ),
    details: [
      l('প্রায় ৯ সেমি', 'About 9 cm across'),
      l('সাধারণ ধূপকাঠি মানানসই', 'Fits standard incense sticks'),
      l('প্রতিটি আকৃতিতে আলাদা', 'Each one is a different shape'),
    ],
    rating: 4.6,
    reviews: 61,
    sold: 210,
    stock: 7,
    commission: 90,
  },
  {
    slug: 'linen-apron',
    name: l('লিনেন অ্যাপ্রন', 'Linen Apron'),
    category: 'home',
    seller: 'chittagong-home',
    price: 1550,
    image: `${HOME}/apron.jpg`,
    short: l('ক্রস-ব্যাক, সেজ রঙ', 'Cross-back, sage'),
    description: l(
      'গলার ফিতের ঝামেলা ছাড়াই কাঁধে থাকে। বড় পকেট, লম্বা টাই — রান্নাঘরের জন্য সরল এক অ্যাপ্রন।',
      'A cross-back apron that stays on the shoulders without a neck strap. Deep pocket, long ties, no fuss.',
    ),
    details: [
      l('এক সাইজ, ক্রস-ব্যাক', 'One size, cross-back'),
      l('১০০% ওয়াশড লিনেন', '100% washed linen'),
      l('সামনের বড় পকেট', 'Large front pocket'),
    ],
    rating: 4.7,
    reviews: 88,
    sold: 260,
    stock: 32,
    commission: 140,
  },

  // Kitchen & appliances
  {
    slug: 'rice-cooker-18l',
    name: l('রাইস কুকার ১.৮ লিটার', 'Rice Cooker 1.8L'),
    category: 'kitchen',
    seller: 'bazario',
    price: 3450,
    compareAt: 3990,
    image: `${IMG}/appliance.jpg`,
    badge: 'bestseller',
    short: l('নন-স্টিক পট, ৮ কাপ', 'Non-stick pot, 8 cups'),
    description: l(
      'প্রতিদিনের ভাত নিখুঁত হয় — অটো কিপ-ওয়্যার্ম, নন-স্টিক পট আর সহজে পরিষ্কার করার ডিজাইন।',
      'Perfect rice every day with auto keep-warm, a non-stick pot and a design that is easy to clean.',
    ),
    details: [
      l('১.৮ লিটার, ৮ কাপ', '1.8 litre, 8 cups'),
      l('স্টেইনলেস স্টিল বডি', 'Stainless steel body'),
      l('১ বছরের ওয়ারেন্টি', '1 year warranty'),
    ],
    rating: 4.6,
    reviews: 742,
    sold: 2980,
    stock: 48,
    commission: 300,
    featured: true,
  },
  {
    slug: 'steel-blender',
    name: l('স্টেইনলেস স্টিল ব্লেন্ডার', 'Stainless Steel Blender'),
    category: 'kitchen',
    seller: 'bazario',
    price: 4290,
    compareAt: 4990,
    image: `${IMG}/appliance.jpg`,
    short: l('৬০০W, ৩টি জার', '600W, three jars'),
    description: l(
      'মসলা বাটা থেকে স্মুদি — শক্তিশালী মোটর আর তিনটি জার দিয়ে রান্নাঘরের সব কাজ সহজ।',
      'From spice paste to smoothies: a strong motor and three jars handle the lot.',
    ),
    details: [
      l('৬০০W কপার মোটর', '600W copper motor'),
      l('৩টি জার, গ্রাইন্ডারসহ', 'Three jars including grinder'),
      l('২ বছরের ওয়ারেন্টি', '2 year warranty'),
    ],
    rating: 4.5,
    reviews: 388,
    sold: 1240,
    stock: 27,
    commission: 380,
  },
  {
    slug: 'glass-carafe-set',
    name: l('কাচের কারাফ ও গ্লাস সেট', 'Glass Carafe & Tumbler Set'),
    category: 'kitchen',
    seller: 'bazario',
    price: 1450,
    image: `${HOME}/glass.jpg`,
    short: l('বোরোসিলিকেট, ১ লিটার', 'Borosilicate, 1 litre'),
    description: l(
      'বিছানার পাশের কারাফ, ঢাকনাও কাজ করে গ্লাস হিসেবে। পাতলা, হালকা আর অবাক করার মতো টেকসই।',
      'A bedside carafe whose tumbler doubles as its lid. Thin, light and surprisingly tough.',
    ),
    details: [
      l('১ লিটার কারাফ, ২৫০ml গ্লাস', '1 litre carafe, 250ml tumbler'),
      l('তাপ-প্রতিরোধী', 'Heat resistant'),
      l('ডিশওয়াশার সেফ', 'Dishwasher safe'),
    ],
    rating: 4.6,
    reviews: 96,
    sold: 340,
    stock: 54,
    commission: 140,
  },
  {
    slug: 'porcelain-carafe',
    name: l('পোর্সেলিন পোর-ওভার কারাফ', 'Porcelain Pour-over Carafe'),
    category: 'kitchen',
    seller: 'bazario',
    price: 1890,
    image: `${HOME}/carafe.jpg`,
    short: l('ম্যাট স্টোনওয়্যার, ৭৫০ml', 'Matte stoneware, 750ml'),
    description: l(
      'ধীরে ঢালার জন্য তৈরি কারাফ। কোমর হাতের মুঠোয় বসে, ঠোঁট এমনভাবে কাটা যেন শেষ ফোঁটাও কাপে পড়ে।',
      'A carafe shaped for the slow pour, with a waist that sits in the hand and a lip that catches the last drop.',
    ),
    details: [
      l('৭৫০ml', 'Holds 750ml'),
      l('হাতে তৈরি স্টোনওয়্যার', 'Hand-thrown stoneware'),
      l('হালকা মেশিন ওয়াশ', 'Gentle machine wash'),
    ],
    rating: 4.7,
    reviews: 64,
    sold: 220,
    stock: 24,
    commission: 180,
  },
  {
    slug: 'waffle-towel-set',
    name: l('ওয়াফল টাওয়েল সেট', 'Waffle Towel Set'),
    category: 'kitchen',
    seller: 'chittagong-home',
    price: 2100,
    image: `${HOME}/towels.jpg`,
    short: l('তিনটি টাওয়েল, কটন', 'Three towels, cotton'),
    description: l(
      'ঢিলেঢালা ওয়াফল বুনন — দ্রুত শুকায়, গায়ে হালকা লাগে। ধোয়ার পর আরও নরম হয়, পাতলা নয়।',
      'A loose waffle weave that dries fast and feels light. Gets fluffier with washing, not thinner.',
    ),
    details: [
      l('দুটি বড়, একটি হাত টাওয়েল', 'Two bath, one hand towel'),
      l('লম্বা তন্তুর তুর্কি কটন', 'Long-staple Turkish cotton'),
      l('মেশিন ওয়াশ উষ্ণ', 'Machine wash warm'),
    ],
    options: {
      name: l('রঙ', 'Colour'),
      values: [l('আইভরি', 'Ivory'), l('স্টোন', 'Stone'), l('মস', 'Moss')],
    },
    rating: 4.7,
    reviews: 112,
    sold: 310,
    stock: 39,
    commission: 180,
  },
  {
    slug: 'dinner-set-16',
    name: l('১৬ পিস পোর্সেলিন ডিনার সেট', '16-Piece Porcelain Dinner Set'),
    category: 'kitchen',
    seller: 'bazario',
    price: 3890,
    compareAt: 4600,
    image: `${HOME}/mugs.jpg`,
    short: l('৪ জনের জন্য, ডিশওয়াশার সেফ', 'Serves four, dishwasher safe'),
    description: l(
      'প্রতিদিনের খাবার আর অতিথি আপ্যায়নের জন্য সরল, সাদা পোর্সেলিন। হালকা, মজবুত আর একসাথে সুন্দর দেখায়।',
      'Simple white porcelain for everyday meals and guests. Light, durable and quietly good-looking together.',
    ),
    details: [
      l('৪টি ডিনার প্লেট, ৪টি সাইড প্লেট, ৪টি বাটি, ৪টি মগ', '4 dinner plates, 4 side plates, 4 bowls, 4 mugs'),
      l('মাইক্রোওয়েভ সেফ', 'Microwave safe'),
      l('ডিশওয়াশার সেফ', 'Dishwasher safe'),
    ],
    rating: 4.5,
    reviews: 178,
    sold: 560,
    stock: 20,
    commission: 340,
  },

  // Grocery
  {
    slug: 'miniket-rice-5kg',
    name: l('মিনিকেট চাল ৫ কেজি', 'Miniket Rice 5kg'),
    category: 'grocery',
    seller: 'freshbazar',
    price: 480,
    compareAt: 540,
    image: `${IMG}/grocery.jpg`,
    badge: 'bestseller',
    short: l('সরাসরি কৃষকের কাছ থেকে', 'Direct from growers'),
    description: l(
      'প্রতিদিনের ভাতের জন্য সেরা মিনিকেট। পরিষ্কার, সুগন্ধি আর রান্নার পর দানা আলাদা থাকে।',
      'Our everyday miniket: clean, fragrant and cooks up with separate, fluffy grains.',
    ),
    details: [
      l('৫ কেজি সিলড প্যাক', 'Sealed 5kg pack'),
      l('সরাসরি কৃষকের কাছ থেকে কেনা', 'Bought direct from farmers'),
      l('প্যাকিং তারিখ প্যাকেটে', 'Packing date on the pack'),
    ],
    rating: 4.6,
    reviews: 3120,
    sold: 9840,
    stock: 240,
    commission: 40,
    featured: true,
  },
  {
    slug: 'mustard-oil-1l',
    name: l('ঘানি ভাঙা সরিষার তেল ১ লিটার', 'Wood-pressed Mustard Oil 1L'),
    category: 'grocery',
    seller: 'freshbazar',
    price: 320,
    image: `${IMG}/grocery.jpg`,
    short: l('খাঁটি, ঝাঁঝালো সুগন্ধ', 'Pure, with a proper pungency'),
    description: l(
      'কাঠের ঘানিতে ভাঙা খাঁটি সরিষার তেল। ঝাঁঝালো গন্ধ আর স্বাদ — মাছ থেকে আচার, সব রান্নায়।',
      'Pure mustard oil pressed in a wooden ghani, with the pungency and flavour that cooking here expects.',
    ),
    details: [
      l('১ লিটার কাচের বোতল', '1 litre glass bottle'),
      l('কোনো প্রিজারভেটিভ নেই', 'No preservatives'),
      l('সরিষা থেকে সরাসরি ভাঙা', 'Pressed directly from mustard seed'),
    ],
    rating: 4.7,
    reviews: 1860,
    sold: 6420,
    stock: 160,
    commission: 30,
    newArrival: true,
  },
  {
    slug: 'premium-dates-500g',
    name: l('প্রিমিয়াম খেজুর ৫০০ গ্রাম', 'Premium Dates 500g'),
    category: 'grocery',
    seller: 'freshbazar',
    price: 690,
    compareAt: 820,
    image: `${IMG}/grocery.jpg`,
    short: l('নরম, মিষ্টি, হাতে বাছাই', 'Soft, sweet, hand-picked'),
    description: l(
      'রমজান কিংবা প্রতিদিনের নাশতা — বড়, নরম আর প্রাকৃতিক মিষ্টি স্বাদের খেজুর, হাতে বাছাই করা।',
      'For iftar or an everyday snack: large, soft dates with natural sweetness, picked over by hand.',
    ),
    details: [
      l('৫০০ গ্রাম সিলড প্যাক', 'Sealed 500g pack'),
      l('কোনো চিনি বা সিরাপ যোগ করা নেই', 'No added sugar or syrup'),
      l('ঠান্ডা ও শুকনো জায়গায় রাখুন', 'Store cool and dry'),
    ],
    rating: 4.8,
    reviews: 940,
    sold: 2860,
    stock: 74,
    commission: 60,
    featured: true,
  },
  {
    slug: 'cashew-nuts-250g',
    name: l('কাজু বাদাম ২৫০ গ্রাম', 'Cashew Nuts 250g'),
    category: 'grocery',
    seller: 'freshbazar',
    price: 420,
    image: `${IMG}/grocery.jpg`,
    short: l('হালকা ভাজা, লবণ ছাড়া', 'Lightly roasted, unsalted'),
    description: l(
      'হালকা ভাজা, লবণ ছাড়া কাজু — নাশতা বা রান্নায় ব্যবহারের জন্য। বন্ধ প্যাকেটে সতেজ থাকে।',
      'Lightly roasted, unsalted cashews for snacking or cooking, sealed to stay fresh.',
    ),
    details: [
      l('২৫০ গ্রাম', '250g'),
      l('প্রিজারভেটিভ-মুক্ত', 'Preservative free'),
      l('বন্ধ প্যাকেটে ৩ মাস', 'Three months sealed'),
    ],
    rating: 4.5,
    reviews: 420,
    sold: 1380,
    stock: 88,
    commission: 45,
  },
  {
    slug: 'sylhet-tea-400g',
    name: l('সিলেটি চা ৪০০ গ্রাম', 'Sylhet Tea 400g'),
    category: 'grocery',
    seller: 'freshbazar',
    price: 380,
    image: `${IMG}/grocery.jpg`,
    short: l('সিলেটের বাগানের সিঙ্গেল এস্টেট', 'Single-estate Sylhet leaves'),
    description: l(
      'সিলেটের একক বাগান থেকে বাছাই করা পাতা — গাঢ় রঙ, মিষ্টি সুবাস আর দুধের সঙ্গে দারুণ জমে।',
      'Leaves from a single Sylhet garden: deep colour, a sweet nose and a proper cup with milk.',
    ),
    details: [
      l('৪০০ গ্রাম এয়ারটাইট প্যাক', '400g airtight pack'),
      l('সিঙ্গেল এস্টেট', 'Single estate'),
      l('হাতে তোলা, ছোট ব্যাচ', 'Hand-picked, small batch'),
    ],
    rating: 4.7,
    reviews: 510,
    sold: 1620,
    stock: 96,
    commission: 35,
  },
]

export const bySlug = (slug: string) => products.find((p) => p.slug === slug)
export const productsBySeller = (seller: string) => products.filter((p) => p.seller === seller)
export const productsByCategory = (category: string) => products.filter((p) => p.category === category)

export const featuredProducts = products.filter((p) => p.featured)
export const newArrivals = products.filter((p) => p.newArrival)
export const bestSellers = [...products].sort((a, b) => b.sold - a.sold).slice(0, 8)
export const specialOffers = products.filter((p) => p.compareAt).sort((a, b) => (1 - a.price / a.compareAt!) - (1 - b.price / b.compareAt!))

export const categoryCount = (category: string) => products.filter((p) => p.category === category).length
export const sellerProductCount = (seller: string) => productsBySeller(seller).length

export const discountPercent = (product: Product) =>
  product.compareAt ? Math.round((1 - product.price / product.compareAt) * 100) : 0

export const suggestedResalePrice = (product: Product) => product.price + product.commission

export interface Review {
  id: string
  name: Localized
  city: Localized
  rating: number
  text: Localized
  item: Localized
}

export const reviews: Review[] = [
  {
    id: 'r1',
    name: l('তাসনিম আক্তার', 'Tasnim Akter'),
    city: l('ধানমন্ডি, ঢাকা', 'Dhanmondi, Dhaka'),
    rating: 5,
    text: l(
      'একই অর্ডারে তিনটি দোকানের পণ্য এসেছে, প্যাকেজিং একদম যত্নের। ডেলিভারি ৩৬ ঘণ্টায়।',
      'Three different stores in one order, each parcel packed with care. Delivered in 36 hours.',
    ),
    item: l('জামদানি শাড়ি', 'Handloom Jamdani Saree'),
  },
  {
    id: 'r2',
    name: l('রাফিদ হাসান', 'Rafid Hasan'),
    city: l('উত্তরা, ঢাকা', 'Uttara, Dhaka'),
    rating: 5,
    text: l(
      'রিসেলার হিসেবে শুরু করেছি দুই মাস আগে। কমিশন পরিষ্কার দেখায়, পেমেন্ট প্রতি সপ্তাহে ঠিক সময়ে পাই।',
      'I started reselling two months ago. Commissions are transparent and payouts land every week.',
    ),
    item: l('এয়ারবিট প্রো ইয়ারবাডস', 'AirBeat Pro Earbuds'),
  },
  {
    id: 'r3',
    name: l('নুসরাত জাহান', 'Nusrat Jahan'),
    city: l('চট্টগ্রাম', 'Chattogram'),
    rating: 4,
    text: l(
      'স্কিনকেয়ার সিরামটা অরিজিনাল, ব্যাচ কোড মিলেছে। সারা দেশে ডেলিভারি চার্জটা আরেকটু কম হলে ভালো হতো।',
      'The serum is genuine and the batch code checked out. Delivery outside Dhaka could be a little cheaper.',
    ),
    item: l('ভিটামিন-সি সিরাম', 'Vitamin C Serum'),
  },
  {
    id: 'r4',
    name: l('মাহবুব আলম', 'Mahbub Alam'),
    city: l('সিলেট', 'Sylhet'),
    rating: 5,
    text: l(
      'বিক্রেতা হিসেবে অনবোর্ডিং সহজ ছিল। নিজের স্টোর পেজ, স্টক আর অর্ডার — সব এক ড্যাশবোর্ডে।',
      'Onboarding as a seller was straightforward — my store page, stock and orders in one dashboard.',
    ),
    item: l('চিটাগাং হোম স্টুডিও', 'Chittagong Home Studio'),
  },
]

export const FREE_SHIPPING_AT = 2500
export const SHIPPING = { dhaka: 60, outside: 120 }
