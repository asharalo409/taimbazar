import {
  activateSubscription,
  advanceOrder,
  bdt,
  placeOrder,
  remitCod,
  requestWithdrawal,
  settleOrder,
  type Ad,
  type Course,
  type MediaAsset,
  type MediaGallery,
  type Plan,
  type Product,
  type Reseller,
  type SaasState,
  type Seller,
  type Store,
  type Theme,
  type Ticket,
  type User,
  type YoutubeEmbed,
} from './engine'

const now = new Date()
const daysAgo = (days: number, hour = 11) => {
  const d = new Date(now)
  d.setDate(d.getDate() - days)
  d.setHours(hour, 30, 0, 0)
  return d.toISOString()
}

export const DEMO_USERS: User[] = [
  { id: 'u_admin', name: 'Ayesha Rahman', email: 'admin@bazario.test', phone: '01700000001', role: 'super_admin' },
  { id: 'u_staff', name: 'Rafiq Hasan', email: 'staff@bazario.test', role: 'staff' },
  { id: 'u_seller_1', name: 'Mahmud Karim', email: 'gadget@bazario.test', phone: '01700000002', role: 'seller' },
  { id: 'u_seller_2', name: 'Farzana Haque', email: 'rongdhonu@bazario.test', phone: '01700000003', role: 'seller' },
  { id: 'u_seller_3', name: 'Sadia Islam', email: 'glow@bazario.test', phone: '01700000004', role: 'seller' },
  { id: 'u_res_1', name: 'Nusrat Jahan', email: 'nusrat@bazario.test', phone: '01800000001', role: 'reseller' },
  { id: 'u_res_2', name: 'Tanvir Ahmed', email: 'tanvir@bazario.test', phone: '01800000002', role: 'reseller' },
  { id: 'u_res_3', name: 'Mehedi Hasan', email: 'mehedi@bazario.test', phone: '01800000003', role: 'reseller' },
  { id: 'u_customer', name: 'Rima Akter', email: 'rima@example.test', phone: '01900000001', role: 'customer' },
]

const plans: Plan[] = [
  {
    id: 'plan_free', code: 'free', name: 'Free', description: 'Start a small store and learn the marketplace.',
    audience: 'both', monthly: 0, yearly: 0, productLimit: 10, orderLimit: 30, storeLimit: 1,
    landingPageLimit: 1, themeLimit: 2, storageMb: 100, customDomain: false, adsEnabled: false,
    analyticsEnabled: false, trainingLevel: 'free', prioritySupport: false, storeCustomization: false,
    active: true, archived: false,
  },
  {
    id: 'plan_pro', code: 'pro', name: 'Pro', description: 'For resellers who are actively selling every week.',
    audience: 'reseller', monthly: bdt(990), yearly: bdt(9900), productLimit: 150, orderLimit: 500,
    storeLimit: 1, landingPageLimit: 8, themeLimit: 6, storageMb: 1500, customDomain: true,
    adsEnabled: true, analyticsEnabled: true, trainingLevel: 'pro', prioritySupport: true,
    storeCustomization: true, active: true, archived: false,
  },
  {
    id: 'plan_premium', code: 'premium', name: 'Premium', description: 'Full brand toolkit, ads and premium themes.',
    audience: 'reseller', monthly: bdt(2490), yearly: bdt(24900), productLimit: 1000, orderLimit: 5000,
    storeLimit: 3, landingPageLimit: 40, themeLimit: 20, storageMb: 10000, customDomain: true,
    adsEnabled: true, analyticsEnabled: true, trainingLevel: 'premium', prioritySupport: true,
    storeCustomization: true, active: true, archived: false,
  },
  {
    id: 'plan_seller', code: 'seller_pro', name: 'Seller Pro', description: 'Supplier tools for growing catalogues.',
    audience: 'seller', monthly: bdt(1490), yearly: bdt(14900), productLimit: 500, orderLimit: 2000,
    storeLimit: 1, landingPageLimit: 0, themeLimit: 0, storageMb: 5000, customDomain: false,
    adsEnabled: false, analyticsEnabled: true, trainingLevel: 'pro', prioritySupport: true,
    storeCustomization: false, active: true, archived: false,
  },
]

const sellers: Seller[] = [
  {
    id: 's_gadget', userId: 'u_seller_1', businessName: 'Gadget House', address: 'House 12, Road 7, Dhanmondi',
    city: 'Dhaka', phone: '01700000002', email: 'gadget@bazario.test', status: 'approved',
    payout: 'bKash 01700000002', createdAt: daysAgo(420),
  },
  {
    id: 's_rongdhonu', userId: 'u_seller_2', businessName: 'Rongdhonu Fashion', address: 'Narayanganj Sadar',
    city: 'Narayanganj', phone: '01700000003', email: 'rongdhonu@bazario.test', status: 'approved',
    payout: 'Bank · City Bank 1402••••8891', createdAt: daysAgo(310),
  },
  {
    id: 's_glow', userId: 'u_seller_3', businessName: 'Glow & Co.', address: 'Gulshan 2, Dhaka',
    city: 'Dhaka', phone: '01700000004', email: 'glow@bazario.test', status: 'approved',
    payout: 'Nagad 01700000004', createdAt: daysAgo(12),
  },
]

const resellers: Reseller[] = [
  {
    id: 'r_nusrat', userId: 'u_res_1', fullName: 'Nusrat Jahan', storeName: "Nusrat's Edit",
    phone: '01800000001', email: 'nusrat@bazario.test', address: 'Bashundhara R/A, Dhaka',
    status: 'approved', planId: 'plan_pro', referralCode: 'NUSRAT7', referrerId: 'r_tanvir',
    payout: 'bKash 01800000001', createdAt: daysAgo(90),
  },
  {
    id: 'r_tanvir', userId: 'u_res_2', fullName: 'Tanvir Ahmed', storeName: 'Tanvir Tech',
    phone: '01800000002', email: 'tanvir@bazario.test', address: 'Agrabad, Chattogram',
    status: 'approved', planId: 'plan_free', referralCode: 'TANVIR9',
    payout: 'Bank · Dutch-Bangla 102••••4412', createdAt: daysAgo(140),
  },
  {
    id: 'r_mehedi', userId: 'u_res_3', fullName: 'Mehedi Hasan', storeName: 'Mehedi Finds',
    phone: '01800000003', email: 'mehedi@bazario.test', address: 'Uttara, Dhaka',
    status: 'pending', planId: 'plan_free', referralCode: 'MEHEDI3',
    payout: '', createdAt: daysAgo(2),
  },
]

const stores: Store[] = [
  {
    id: 'store_nusrat', resellerId: 'r_nusrat', name: "Nusrat's Edit", slug: 'nusrats-edit',
    logoText: 'NE', logoUrl: 'media:ma_res_nusrat_logo', cover: 'media:ma_res_nusrat_cover',
    tagline: 'Everyday tech and quiet luxury, chosen by hand.',
    description: 'A small, carefully edited shop from Dhaka. I test everything before it goes on this page — honest prices, real stock, and delivery across Bangladesh.',
    contact: { phone: '01800000001', email: 'hello@nusratsedit.test', address: 'Bashundhara R/A, Dhaka' },
    socials: { facebook: 'https://facebook.com/nusratsedit', instagram: 'https://instagram.com/nusratsedit', whatsapp: 'https://wa.me/8801800000001' },
    colors: { primary: '#8a4b3f', accent: '#1d2a26', surface: '#fbf6ee' },
    typography: 'editorial',
    nav: [{ label: 'Shop', pageSlug: '' }, { label: 'Our story', pageSlug: 'our-story' }],
    footer: "Nusrat's Edit · A Bazario reseller store · Dhaka, Bangladesh",
    seo: { title: "Nusrat's Edit — curated tech & living", description: 'Curated gadgets, fashion and skincare from Dhaka, delivered nationwide.' },
    themeId: 'theme_editorial', published: true,
    blocks: [
      { id: 'sblk_nusrat_hero', type: 'hero', content: { heading: 'The quiet luxury edit', subheading: 'A short list of things worth keeping, tested in Dhaka.', image: 'media:ma_res_nusrat_banner', ctaLabel: 'Shop the edit', ctaUrl: '/s/nusrats-edit' } },
      { id: 'sblk_nusrat_gallery', type: 'gallery', content: { heading: 'In the wild', subheading: 'A few pieces from this week’s edit.', assetIds: 'media:ma_res_nusrat_gallery_1,media:ma_central_skincare,media:ma_res_nusrat_gallery_2' } },
      { id: 'sblk_nusrat_video', type: 'video', content: { heading: 'A closer look', body: 'See the finish, size and everyday details before you order.', youtubeUrl: 'https://www.youtube.com/watch?v=aqz-KE-bpKQ' } },
      { id: 'sblk_nusrat_promo', type: 'promo', content: { heading: 'Dhaka delivery, honestly priced', body: 'Flat delivery inside Dhaka. Pay the courier when your order arrives.', image: 'media:ma_central_banner', ctaLabel: 'See delivery details', ctaUrl: '/s/nusrats-edit' } },
    ],
  },
  {
    id: 'store_tanvir', resellerId: 'r_tanvir', name: 'Tanvir Tech', slug: 'tanvir-tech',
    logoText: 'TT', cover: '/images/market/gadgets.jpg',
    tagline: 'Genuine gadgets, straightforward advice.',
    description: 'Chattogram-based tech shop. Every product is sourced from approved Bazario suppliers with warranty support.',
    contact: { phone: '01800000002', email: 'hello@tanvirtech.test', address: 'Agrabad, Chattogram' },
    socials: { facebook: 'https://facebook.com/tanvirtech', instagram: '', whatsapp: 'https://wa.me/8801800000002' },
    colors: { primary: '#26584a', accent: '#12201c', surface: '#f5f7f2' },
    typography: 'modern',
    nav: [{ label: 'Shop', pageSlug: '' }],
    footer: 'Tanvir Tech · Powered by Bazario',
    seo: { title: 'Tanvir Tech — genuine gadgets', description: 'Phones, earbuds and accessories with warranty.' },
    themeId: 'theme_modern', published: true,
    blocks: [
      { id: 'sblk_tanvir_gallery', type: 'gallery', content: { heading: 'Fresh in the shop', subheading: 'Genuine stock, checked before dispatch.', assetIds: 'media:ma_central_phone,media:ma_central_earbuds' } },
      { id: 'sblk_tanvir_video', type: 'video', content: { heading: 'A two-minute setup guide', body: 'What comes in the box and how to get started.', youtubeUrl: 'https://www.youtube.com/watch?v=aqz-KE-bpKQ' } },
    ],
  },
  {
    id: 'store_mehedi', resellerId: 'r_mehedi', name: 'Mehedi Finds', slug: 'mehedi-finds',
    logoText: 'MF', cover: '/images/market/panjabi.jpg',
    tagline: 'Affordable finds, no compromises.',
    description: 'New store awaiting approval.',
    contact: { phone: '01800000003', email: 'hello@mehedifinds.test', address: 'Uttara, Dhaka' },
    socials: { facebook: '', instagram: '', whatsapp: '' },
    colors: { primary: '#a98446', accent: '#211d16', surface: '#fdf9f1' },
    typography: 'classic', nav: [], footer: 'Mehedi Finds', seo: { title: 'Mehedi Finds', description: 'Coming soon' },
    themeId: 'theme_classic', published: false, blocks: [],
  },
]

const products: Product[] = [
  {
    id: 'p_phone', sellerId: 's_gadget', name: { bn: 'নোভা X9 প্রো ৫জি (১২৮ জিবি)', en: 'Nova X9 Pro 5G (128GB)' },
    category: 'mobile', image: '/images/market/phone.jpg', images: ['media:ma_central_phone', '/images/market/gadgets.jpg'],
    videoUrl: 'https://www.youtube.com/watch?v=aqz-KE-bpKQ', basePrice: bdt(39500), stock: 28,
    active: true, resaleEnabled: true, short: { bn: '৬.৭\" AMOLED, ৫০MP ক্যামেরা', en: '6.7\" AMOLED, 50MP camera' },
    fixedFee: 0, markupPercent: 5,
  },
  {
    id: 'p_earbuds', sellerId: 's_gadget', name: { bn: 'এয়ারবিট প্রো ওয়্যারলেস ইয়ারবাডস', en: 'AirBeat Pro Wireless Earbuds' },
    category: 'mobile', image: '/images/market/earbuds.jpg', basePrice: bdt(2650), stock: 74,
    active: true, resaleEnabled: true, short: { bn: 'ANC, ৩৬ ঘণ্টা ব্যাটারি', en: 'ANC, 36-hour battery' },
    fixedFee: 0,
  },
  {
    id: 'p_laptop', sellerId: 's_gadget', name: { bn: 'ল্যাপটপ স্লিভ ১৪ (১৬ জিবি)', en: 'Laptop Sleeve 14" (16GB)' },
    category: 'electronics', image: '/images/market/laptop.jpg', basePrice: bdt(1850), stock: 46,
    active: true, resaleEnabled: true, short: { bn: 'ওয়াটার-রেজিস্ট্যান্ট ফেল্ট', en: 'Water-resistant felt' },
    fixedFee: 0, maxSellingPrice: bdt(2600),
  },
  {
    id: 'p_panjabi', sellerId: 's_rongdhonu', name: { bn: 'হাতে বোনা পাঞ্জাবি', en: 'Handwoven Panjabi' },
    category: 'fashion', image: '/images/market/panjabi.jpg', basePrice: bdt(2350), stock: 35,
    active: true, resaleEnabled: true, short: { bn: 'সুতি, আরামদায়ক ফিট', en: 'Cotton, relaxed fit' },
    fixedFee: 0, minSellingPrice: bdt(2700),
  },
  {
    id: 'p_saree', sellerId: 's_rongdhonu', name: { bn: 'জামদানি শাড়ি', en: 'Jamdani Saree' },
    category: 'fashion', image: '/images/market/saree.jpg', basePrice: bdt(6800), stock: 14,
    active: true, resaleEnabled: true, short: { bn: 'হাতে বোনা, সীমিত স্টক', en: 'Handwoven, limited stock' },
    fixedFee: bdt(100),
  },
  {
    id: 'p_sneakers', sellerId: 's_rongdhonu', name: { bn: 'ক্যানভাস স্নিকার্স', en: 'Canvas Sneakers' },
    category: 'fashion', image: '/images/market/sneakers.jpg', basePrice: bdt(1750), stock: 52,
    active: true, resaleEnabled: true, short: { bn: 'হালকা, প্রতিদিনের জন্য', en: 'Lightweight, everyday' },
    fixedFee: 0,
  },
  {
    id: 'p_skincare', sellerId: 's_glow', name: { bn: 'ভিটামিন সি সিরাম', en: 'Vitamin C Serum' },
    category: 'beauty', image: '/images/market/skincare.jpg', images: ['media:ma_central_skincare'],
    basePrice: bdt(890), stock: 120,
    active: true, resaleEnabled: true, short: { bn: '১০% ভিটামিন সি', en: '10% vitamin C' },
    fixedFee: 0,
  },
  {
    id: 'p_grocery', sellerId: 's_glow', name: { bn: 'খাঁটি সরিষার তেল (১ লিটার)', en: 'Pure Mustard Oil (1L)' },
    category: 'grocery', image: '/images/market/grocery.jpg', basePrice: bdt(420), stock: 90,
    active: true, resaleEnabled: true, short: { bn: 'কোল্ড-প্রেসড', en: 'Cold-pressed' },
    fixedFee: 0,
  },
  {
    id: 'p_appliance', sellerId: 's_gadget', name: { bn: 'স্মার্ট এয়ার ফ্রায়ার ৪.৫L', en: 'Smart Air Fryer 4.5L' },
    category: 'kitchen', image: '/images/market/appliance.jpg', basePrice: bdt(5200), stock: 22,
    active: true, resaleEnabled: true, short: { bn: 'ডিজিটাল কন্ট্রোল', en: 'Digital controls' },
    fixedFee: 0,
  },
]

const themes: Theme[] = [
  { id: 'theme_editorial', name: 'Editorial', description: 'Serif headlines, warm paper and generous space.', category: 'premium', tier: 'free', colors: { primary: '#8a4b3f', accent: '#1d2a26', surface: '#fbf6ee' }, typography: 'editorial', published: true, active: true },
  { id: 'theme_modern', name: 'Modern', description: 'Clean sans-serif, strong product grid, cool neutrals.', category: 'minimal', tier: 'pro', colors: { primary: '#26584a', accent: '#12201c', surface: '#f5f7f2' }, typography: 'modern', published: true, active: true },
  { id: 'theme_classic', name: 'Classic', description: 'A confident boutique look in ink and gold.', category: 'boutique', tier: 'pro', colors: { primary: '#a98446', accent: '#211d16', surface: '#fdf9f1' }, typography: 'classic', published: true, active: true },
  { id: 'theme_noir', name: 'Noir', description: 'Dark, cinematic product-first layout.', category: 'bold', tier: 'premium', colors: { primary: '#d8c4a5', accent: '#f4efe6', surface: '#171513' }, typography: 'editorial', published: true, active: true },
  { id: 'theme_coastal', name: 'Coastal', description: 'Soft blue, airy product cards, relaxed copy.', category: 'minimal', tier: 'premium', colors: { primary: '#2f6673', accent: '#17313a', surface: '#f3f7f7' }, typography: 'modern', published: true, active: true },
]

const courses: Course[] = [
  {
    id: 'course_start', title: 'Start selling in seven days', description: 'Set up a store, choose products and take your first order.', category: 'getting-started', accessLevel: 'free', published: true,
    lessons: [
      { id: 'lesson_1', title: 'Choose a product you can explain', description: 'A practical filter for picking your first reseller product. Replace this sample with your own lesson in Admin → Training.', youtubeUrl: 'https://www.youtube.com/watch?v=M7lc1UVf-VE', accessLevel: 'free', published: true },
      { id: 'lesson_2', title: 'Write a product page that earns trust', description: 'Photos, delivery clarity and exactly what the buyer receives.', youtubeUrl: 'https://www.youtube.com/watch?v=jNQXAC9IVRw', accessLevel: 'free', published: true },
    ],
  },
  {
    id: 'course_growth', title: 'Paid traffic without guesswork', description: 'Campaign links, budgets and reading your own numbers.', category: 'marketing', accessLevel: 'pro', published: true,
    lessons: [
      { id: 'lesson_3', title: 'Campaign links and click tracking', description: 'Use the ad tools responsibly; no guaranteed impressions.', youtubeUrl: 'https://www.youtube.com/watch?v=aqz-KE-bpKQ', accessLevel: 'pro', published: true },
    ],
  },
  {
    id: 'course_brand', title: 'Build a brand people return to', description: 'Theme, landing pages and post-purchase care.', category: 'branding', accessLevel: 'premium', published: true,
    lessons: [
      { id: 'lesson_4', title: 'One theme, one promise', description: 'Premium store design and a consistent story.', youtubeUrl: 'https://www.youtube.com/watch?v=ScMzIvxBSi4', accessLevel: 'premium', published: true },
    ],
  },
]

const tickets: Ticket[] = [
  {
    id: 'ticket_1', userId: 'u_res_1', role: 'reseller', subject: 'Payout timing after delivery',
    category: 'payouts', priority: 'normal', status: 'open', createdAt: daysAgo(1, 9),
    messages: [
      { id: 'msg_1', senderId: 'u_res_1', senderRole: 'reseller', body: 'My order was delivered three days ago and the profit still shows as pending. When does it become withdrawable?', at: daysAgo(1, 9) },
    ],
  },
]

const ads: Ad[] = [
  {
    id: 'ad_platform', title: 'Eid edit: handpicked home and style', image: '/images/market/saree.jpg',
    targetUrl: '/shop?offers=1', placement: 'marketplace_strip', status: 'active',
    startsAt: daysAgo(10), endsAt: daysAgo(-20), impressions: 1840, clicks: 92, conversions: 11,
  },
  {
    id: 'ad_nusrat', resellerId: 'r_nusrat', title: 'Nusrat’s earbud pick', image: '/images/market/earbuds.jpg',
    targetUrl: '/s/nusrats-edit?ref=nusrat', placement: 'store_banner', status: 'pending',
    startsAt: daysAgo(1), endsAt: daysAgo(-14), impressions: 0, clicks: 0, conversions: 0,
    reviewNote: '',
  },
]

const mediaAssets: MediaAsset[] = [
  {
    id: 'ma_central_phone', ownerUserId: 'u_admin', ownerRole: 'admin', scope: 'central', kind: 'product_image',
    title: 'Nova X9 Pro · studio front', alt: 'Nova X9 Pro phone on a neutral background',
    description: 'Approved supplier product shot with clean background. Reuse on reseller stores and product galleries.',
    url: '/images/market/phone.jpg', mimeType: 'image/jpeg', sizeBytes: 184_000, width: 1200, height: 1500,
    status: 'approved', permissions: { reuse: true, edit: false, download: true, share: true }, downloads: 14, createdAt: daysAgo(45),
  },
  {
    id: 'ma_central_earbuds', ownerUserId: 'u_admin', ownerRole: 'admin', scope: 'central', kind: 'product_image',
    title: 'AirBeat Pro · pair', alt: 'AirBeat Pro wireless earbuds and charging case',
    description: 'Marketplace product image for the AirBeat Pro listing.', url: '/images/market/earbuds.jpg',
    mimeType: 'image/jpeg', sizeBytes: 138_000, width: 1200, height: 1500,
    status: 'approved', permissions: { reuse: true, edit: false, download: true, share: true }, downloads: 9, createdAt: daysAgo(42),
  },
  {
    id: 'ma_central_banner', ownerUserId: 'u_admin', ownerRole: 'admin', scope: 'central', kind: 'banner',
    title: 'Everyday tech · marketplace banner', alt: 'Flat-lay of everyday tech accessories',
    description: 'Wide promotional banner. Resellers may crop and add their own store link.',
    url: '/images/market/gadgets.jpg', mimeType: 'image/jpeg', sizeBytes: 265_000, width: 1800, height: 900,
    status: 'approved', permissions: { reuse: true, edit: true, download: true, share: true }, downloads: 21, createdAt: daysAgo(38),
  },
  {
    id: 'ma_central_skincare', ownerUserId: 'u_admin', ownerRole: 'admin', scope: 'central', kind: 'marketing',
    title: 'Vitamin C serum · routine', alt: 'Vitamin C serum bottle in a bathroom setting',
    description: 'Approved beauty category marketing image. No text baked into the artwork.',
    url: '/images/market/skincare.jpg', mimeType: 'image/jpeg', sizeBytes: 194_000, width: 1200, height: 1500,
    status: 'approved', permissions: { reuse: true, edit: true, download: false, share: true }, downloads: 4, createdAt: daysAgo(29),
  },
  {
    id: 'ma_central_fashion', ownerUserId: 'u_admin', ownerRole: 'admin', scope: 'central', kind: 'marketing',
    title: 'Festive fashion · campaign frame', alt: 'Handwoven panjabi detail',
    description: 'Seasonal campaign image with reuse allowed but no download or editing.',
    url: '/images/market/panjabi.jpg', mimeType: 'image/jpeg', sizeBytes: 221_000, width: 1200, height: 1500,
    status: 'approved', permissions: { reuse: true, edit: false, download: false, share: false }, downloads: 2, createdAt: daysAgo(22),
  },
  {
    id: 'ma_seller_gadget_gallery', ownerUserId: 'u_seller_1', ownerRole: 'seller', scope: 'personal', kind: 'gallery',
    title: 'Laptop sleeve · detail set', alt: 'Felt laptop sleeve detail',
    description: 'Supplier-owned detail image for product galleries.', url: '/images/market/laptop.jpg',
    mimeType: 'image/jpeg', sizeBytes: 112_000, width: 1200, height: 1500,
    status: 'approved', permissions: { reuse: false, edit: true, download: true, share: false }, downloads: 0, createdAt: daysAgo(17),
  },
  {
    id: 'ma_seller_pending', ownerUserId: 'u_seller_1', ownerRole: 'seller', scope: 'personal', kind: 'marketing',
    title: 'Air fryer counter demo', alt: 'Air fryer on a kitchen counter',
    description: 'New supplier upload waiting for platform review.', url: '/images/market/appliance.jpg',
    mimeType: 'image/jpeg', sizeBytes: 176_000, width: 1400, height: 1050,
    status: 'pending', permissions: { reuse: false, edit: true, download: true, share: false }, downloads: 0, createdAt: daysAgo(2),
  },
  {
    id: 'ma_res_nusrat_logo', ownerUserId: 'u_res_1', ownerRole: 'reseller', scope: 'personal', kind: 'store_logo',
    title: "Nusrat's Edit · monogram", alt: "Nusrat's Edit logo mark",
    description: 'Personal store monogram used in the storefront header.', url: '/images/market/skincare.jpg',
    mimeType: 'image/jpeg', sizeBytes: 56_000, width: 600, height: 600,
    status: 'approved', permissions: { reuse: false, edit: true, download: true, share: false }, downloads: 0, createdAt: daysAgo(70),
  },
  {
    id: 'ma_res_nusrat_cover', ownerUserId: 'u_res_1', ownerRole: 'reseller', scope: 'personal', kind: 'cover',
    title: "Nusrat's Edit · cover", alt: 'Warm editorial cover image',
    description: 'Store cover photo, cropped for desktop and mobile.', url: '/images/market/skincare.jpg',
    mimeType: 'image/jpeg', sizeBytes: 188_000, width: 1800, height: 1200,
    status: 'approved', permissions: { reuse: false, edit: true, download: true, share: false }, downloads: 1, createdAt: daysAgo(70),
  },
  {
    id: 'ma_res_nusrat_banner', ownerUserId: 'u_res_1', ownerRole: 'reseller', scope: 'personal', kind: 'banner',
    title: 'Quiet luxury · homepage banner', alt: 'Editorial banner of curated products',
    description: 'Homepage hero banner with room for the store headline.', url: '/images/market/saree.jpg',
    mimeType: 'image/jpeg', sizeBytes: 205_000, width: 1800, height: 900,
    status: 'approved', permissions: { reuse: false, edit: true, download: true, share: false }, downloads: 0, createdAt: daysAgo(21),
  },
  {
    id: 'ma_res_nusrat_gallery_1', ownerUserId: 'u_res_1', ownerRole: 'reseller', scope: 'personal', kind: 'gallery',
    title: 'Panjabi · close crop', alt: 'Handwoven panjabi fabric close-up',
    description: 'Gallery image for the store homepage.', url: '/images/market/panjabi.jpg',
    mimeType: 'image/jpeg', sizeBytes: 143_000, width: 1200, height: 1500,
    status: 'approved', permissions: { reuse: false, edit: true, download: true, share: false }, downloads: 0, createdAt: daysAgo(18),
  },
  {
    id: 'ma_res_nusrat_gallery_2', ownerUserId: 'u_res_1', ownerRole: 'reseller', scope: 'personal', kind: 'gallery',
    title: 'Sneakers · street detail', alt: 'Canvas sneakers on a city street',
    description: 'Gallery image for the store homepage.', url: '/images/market/sneakers.jpg',
    mimeType: 'image/jpeg', sizeBytes: 131_000, width: 1200, height: 1500,
    status: 'approved', permissions: { reuse: false, edit: true, download: true, share: false }, downloads: 0, createdAt: daysAgo(18),
  },
]

const mediaGalleries: MediaGallery[] = [
  {
    id: 'gal_nusrat_edit', ownerUserId: 'u_res_1', ownerRole: 'reseller', title: 'Homepage edit',
    description: 'The three images used in the storefront gallery block.',
    assetIds: ['ma_res_nusrat_gallery_1', 'ma_central_skincare', 'ma_res_nusrat_gallery_2'], createdAt: daysAgo(18),
  },
  {
    id: 'gal_gadget_details', ownerUserId: 'u_seller_1', ownerRole: 'seller', title: 'Product detail set',
    description: 'Supplier detail images that can be attached to product galleries.',
    assetIds: ['ma_seller_gadget_gallery'], createdAt: daysAgo(17),
  },
]

const youtubeEmbeds: YoutubeEmbed[] = [
  {
    id: 'yt_nusrat_store', ownerUserId: 'u_res_1', title: 'A closer look at the edit',
    url: 'https://www.youtube.com/watch?v=aqz-KE-bpKQ', videoId: 'aqz-KE-bpKQ', placement: 'store_home',
    storeId: 'store_nusrat', status: 'active', createdAt: daysAgo(16),
  },
  {
    id: 'yt_phone_demo', ownerUserId: 'u_seller_1', title: 'Nova X9 Pro · two-minute demo',
    url: 'https://www.youtube.com/watch?v=aqz-KE-bpKQ', videoId: 'aqz-KE-bpKQ', placement: 'product',
    productId: 'p_phone', status: 'active', createdAt: daysAgo(12),
  },
]

export function createSeed(): SaasState {
  const state: SaasState = {
    settings: {
      platformName: 'Bazario',
      markupPercent: 5,
      referralPercent: 1,
      referralEnabled: true,
      distributionEnabled: true,
      defaultPaymentMode: 'centralized',
      gatewayFeePercent: 2.5,
      returnWindowDays: 7,
      minWithdrawal: bdt(500),
      deliveryDhaka: bdt(60),
      deliveryOutside: bdt(120),
      allowResellerConfirm: true,
      allowResellerCancel: true,
      mediaMaxUploadMb: 8,
      mediaRequireApproval: true,
      adminMediaStorageMb: 20 * 1024,
    },
    plans: structuredClone(plans),
    subscriptions: [],
    sellers: structuredClone(sellers),
    resellers: structuredClone(resellers),
    stores: structuredClone(stores),
    products: structuredClone(products),
    markupRules: [],
    resellerProducts: [],
    orders: [],
    ledger: [],
    withdrawals: [],
    referralEarnings: [],
    domains: [
      { id: 'dom_1', resellerId: 'r_nusrat', storeId: 'store_nusrat', domain: 'nusratsedit.com', status: 'pending', token: 'bz-verify-7f2c1a9e', createdAt: daysAgo(9) },
    ],
    reconciliations: [],
    themes: structuredClone(themes),
    mediaAssets: structuredClone(mediaAssets),
    mediaGalleries: structuredClone(mediaGalleries),
    storeMedia: [
      { id: 'sm_nusrat_logo', storeId: 'store_nusrat', assetId: 'ma_res_nusrat_logo', role: 'logo', position: 0 },
      { id: 'sm_nusrat_cover', storeId: 'store_nusrat', assetId: 'ma_res_nusrat_cover', role: 'cover', position: 1 },
      { id: 'sm_nusrat_gallery', storeId: 'store_nusrat', assetId: 'ma_res_nusrat_gallery_1', role: 'gallery', position: 2, blockId: 'sblk_nusrat_gallery' },
      { id: 'sm_nusrat_gallery_2', storeId: 'store_nusrat', assetId: 'ma_res_nusrat_gallery_2', role: 'gallery', position: 3, blockId: 'sblk_nusrat_gallery' },
      { id: 'sm_tanvir_gallery', storeId: 'store_tanvir', assetId: 'ma_central_phone', role: 'gallery', position: 0, blockId: 'sblk_tanvir_gallery' },
    ],
    productMedia: [
      { id: 'pm_phone_hero', productId: 'p_phone', assetId: 'ma_central_phone', role: 'image', position: 0 },
      { id: 'pm_skincare_hero', productId: 'p_skincare', assetId: 'ma_central_skincare', role: 'image', position: 0 },
    ],
    youtubeEmbeds: structuredClone(youtubeEmbeds),
    mediaUsage: [
      { id: 'mu_seed_1', assetId: 'ma_central_phone', userId: 'u_res_1', action: 'use', context: 'store', contextId: 'store_nusrat', at: daysAgo(16) },
      { id: 'mu_seed_2', assetId: 'ma_central_banner', userId: 'u_res_1', action: 'download', context: 'store', contextId: 'store_nusrat', at: daysAgo(10) },
      { id: 'mu_seed_3', assetId: 'ma_seller_pending', userId: 'u_admin', action: 'view', context: 'library', at: daysAgo(2) },
    ],
    landingPages: [
      {
        id: 'page_story', resellerId: 'r_nusrat', storeId: 'store_nusrat', title: 'Why I started this edit',
        slug: 'our-story', template: 'story', published: true,
        blocks: [
          { id: 'blk_1', type: 'hero', content: { heading: 'A smaller, better edit', subheading: 'Fewer things, chosen with care.', image: '/images/market/skincare.jpg' } },
          { id: 'blk_2', type: 'text', content: { body: 'I started Nusrat’s Edit because I was tired of buying things twice. Every product here is one I have used or tested. If it is not right for everyday use, it does not go on the page.' } },
          { id: 'blk_3', type: 'testimonial', content: { quote: 'The serum arrived the next day and Nusrat answered my question before I even ordered.', author: 'Farhana, Dhaka' } },
          { id: 'blk_4', type: 'cta', content: { label: 'Browse the shop', url: '/s/nusrats-edit' } },
        ],
      },
    ],
    ads: structuredClone(ads),
    courses: structuredClone(courses),
    progress: { u_res_1: ['lesson_1'] },
    tickets: structuredClone(tickets),
    notifications: [],
    users: structuredClone(DEMO_USERS),
    audit: [],
    sequence: 0,
  }

  for (const product of state.products) {
    const price = product.basePrice + Math.round((product.basePrice * 5) / 100)
    state.resellerProducts.push({
      id: `rp_${product.id}_nusrat`, resellerId: 'r_nusrat', storeId: 'store_nusrat', productId: product.id,
      sellingPrice: price + Math.round(price * 0.14), active: true, clicks: 8 + product.id.length, ordersCount: 0,
    })
    if (['p_earbuds', 'p_laptop', 'p_panjabi', 'p_saree'].includes(product.id)) {
      state.resellerProducts.push({
        id: `rp_${product.id}_tanvir`, resellerId: 'r_tanvir', storeId: 'store_tanvir', productId: product.id,
        sellingPrice: price + Math.round(price * 0.1), active: true, clicks: 4, ordersCount: 0,
      })
    }
  }

  activateSubscription(state, { id: 'u_admin', role: 'super_admin' }, 'u_res_1', 'plan_pro', 'monthly', 'SEED-PRO-2026')
  activateSubscription(state, { id: 'u_admin', role: 'super_admin' }, 'u_res_2', 'plan_free', 'monthly', 'free')

  // Delivered, paid and settled three weeks ago — this is what creates the
  // demo reseller's available balance and the referrer's earned reward.
  const settled = placeOrder(state, {
    storeId: 'store_nusrat',
    customer: { name: 'Farhana Islam', phone: '01911111111', email: 'farhana@example.test', address: 'Road 11, Banani', city: 'Dhaka', zone: 'dhaka' },
    items: [{ resellerProductId: 'rp_p_earbuds_nusrat', quantity: 1 }, { resellerProductId: 'rp_p_skincare_nusrat', quantity: 2 }],
    at: daysAgo(35),
  })
  confirmOrderForSeed(state, settled.id, daysAgo(35))
  advanceOrder(state, settled.id, { id: 'u_seller_1', role: 'seller' }, 'processing', undefined, daysAgo(34))
  advanceOrder(state, settled.id, { id: 'u_seller_1', role: 'seller' }, 'ready_to_ship', undefined, daysAgo(34))
  advanceOrder(state, settled.id, { id: 'u_seller_1', role: 'seller' }, 'shipped', { name: 'Pathao', tracking: 'PAT-88213' }, daysAgo(33))
  advanceOrder(state, settled.id, { id: 'u_seller_1', role: 'seller' }, 'delivered', undefined, daysAgo(30))
  remitCod(state, settled.id, 'PATHao-COD-7781', daysAgo(28))
  settleOrder(state, settled.id, { id: 'u_admin', role: 'super_admin' }, daysAgo(20))

  // Delivered and paid yesterday; profit is pending until the return window closes.
  const recent = placeOrder(state, {
    storeId: 'store_tanvir',
    customer: { name: 'Sabbir Ahmed', phone: '01922222222', email: 'sabbir@example.test', address: 'Halishahar, Block C', city: 'Chattogram', zone: 'outside' },
    items: [{ resellerProductId: 'rp_p_earbuds_tanvir', quantity: 2 }],
    at: daysAgo(6),
  })
  confirmOrderForSeed(state, recent.id, daysAgo(6))
  advanceOrder(state, recent.id, { id: 'u_seller_1', role: 'seller' }, 'processing', undefined, daysAgo(6))
  advanceOrder(state, recent.id, { id: 'u_seller_1', role: 'seller' }, 'ready_to_ship', undefined, daysAgo(5))
  advanceOrder(state, recent.id, { id: 'u_seller_1', role: 'seller' }, 'shipped', { name: 'Steadfast', tracking: 'STD-55120' }, daysAgo(4))
  advanceOrder(state, recent.id, { id: 'u_seller_1', role: 'seller' }, 'delivered', undefined, daysAgo(1))
  remitCod(state, recent.id, 'STEADFAST-COD-4410', daysAgo(1))

  // A live COD order that the reseller can confirm and the supplier can ship.
  placeOrder(state, {
    storeId: 'store_nusrat',
    customer: { name: 'Tahmid Chowdhury', phone: '01933333333', email: 'tahmid@example.test', address: 'Sector 7, Uttara', city: 'Dhaka', zone: 'dhaka' },
    items: [{ resellerProductId: 'rp_p_panjabi_nusrat', quantity: 1 }],
    at: daysAgo(0, 10),
  })

  // Nusrat has settled profit available; reserve a payout for admin review.
  requestWithdrawal(state, 'u_res_1', 'reseller', bdt(500), 'bKash', '01800000001')

  return state
}

function confirmOrderForSeed(state: SaasState, orderId: string, at: string) {
  const order = state.orders.find((o) => o.id === orderId)
  if (!order) return
  order.confirmations.push({ actorId: 'u_admin', role: 'admin', decision: 'confirmed', at })
  order.status = 'confirmed'
  order.confirmedAt = at
  order.activity.push({ actorId: 'u_admin', action: 'order.confirmed', at })
}
