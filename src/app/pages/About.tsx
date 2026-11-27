import { ArrowRight, BadgeCheck, Clock3, Globe2, Mail, MapPin, PackageCheck, Phone, ShieldCheck, Truck, Undo2, Users, Wallet } from 'lucide-react'
import { Link } from 'react-router'

import { ButtonLink, Container, Reveal, SectionHead } from '../components/ui'
import { useI18n } from '../lib/i18n'

export function About() {
  const { t, number } = useI18n()

  return (
    <>
      <section className="pt-6 sm:pt-8">
        <Container>
          <div className="grid gap-8 lg:grid-cols-[1.05fr_0.95fr] lg:items-center lg:gap-14">
            <div>
              <p className="flex items-center gap-2 text-[10.5px] font-semibold uppercase tracking-[0.2em] text-accent">
                <span className="h-px w-6 bg-accent/60" aria-hidden />
                {t('About Bazario', 'Bazario সম্পর্কে')}
              </p>
              <h1 className="font-display mt-4 text-[36px] leading-[1.2] sm:text-[50px]">
                {t('One marketplace, many businesses, all of Bangladesh.', 'এক মার্কেটপ্লেস, অনেক ব্যবসা, গোটা বাংলাদেশ।')}
              </h1>
              <p className="mt-4 max-w-lg text-[13.5px] leading-relaxed text-muted">
                {t(
                  'Bazario brings independent sellers, resellers and customers into one trusted place. We started with a simple idea: a small shop in Sylhet should be able to reach a customer in Dhaka without building its own delivery network.',
                  'Bazario স্বাধীন বিক্রেতা, রিসেলার ও ক্রেতাদের এক বিশ্বস্ত জায়গায় আনে। শুরুটা ছিল সরল এক ভাবনা থেকে: সিলেটের ছোট একটি দোকান যেন নিজের ডেলিভারি নেটওয়ার্ক না বানিয়েও ঢাকার ক্রেতার কাছে পৌঁছাতে পারে।',
                )}
              </p>
              <div className="mt-6 flex flex-wrap gap-2.5">
                <ButtonLink to="/shop" size="lg">
                  {t('Explore the marketplace', 'মার্কেটপ্লেস ঘুরে দেখুন')}
                  <ArrowRight />
                </ButtonLink>
                <ButtonLink to="/sell" variant="secondary" size="lg">
                  {t('Sell with us', 'আমাদের সঙ্গে বিক্রি করুন')}
                </ButtonLink>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div className="image-frame aspect-[4/5] rounded-[18px]">
                <img src="/images/market/saree.jpg" alt={t('Handloom saree', 'হ্যান্ডলুম শাড়ি')} className="size-full object-cover" />
              </div>
              <div className="flex flex-col gap-2.5 pt-6">
                <div className="image-frame aspect-square rounded-[18px]">
                  <img src="/images/market/phone.jpg" alt={t('Smartphone', 'স্মার্টফোন')} className="size-full object-cover" />
                </div>
                <div className="image-frame flex-1 rounded-[18px]">
                  <img src="/images/market/skincare.jpg" alt={t('Skincare', 'স্কিনকেয়ার')} className="size-full object-cover" />
                </div>
              </div>
            </div>
          </div>

          <div className="mt-10 grid grid-cols-2 gap-px overflow-hidden rounded-[16px] border border-line bg-line sm:grid-cols-4">
            {[
              { value: t('2021', '২০২১'), label: t('Founded in Dhaka', 'ঢাকায় প্রতিষ্ঠিত') },
              { value: t('420+', '৪২০+'), label: t('Verified sellers', 'ভেরিফায়েড বিক্রেতা') },
              { value: t('12,400+', '১২,৪০০+'), label: t('Live products', 'লাইভ পণ্য') },
              { value: t('64', '৬৪'), label: t('Districts delivered', 'জেলায় ডেলিভারি') },
            ].map((stat) => (
              <div key={stat.label} className="bg-surface px-4 py-4">
                <p className="font-display text-[26px] leading-none">{stat.value}</p>
                <p className="mt-1 text-[10.5px] uppercase tracking-[0.1em] text-faint">{stat.label}</p>
              </div>
            ))}
          </div>
        </Container>
      </section>

      <section className="pt-12 sm:pt-16">
        <Container>
          <div className="grid gap-8 lg:grid-cols-[0.9fr_1.1fr] lg:gap-14">
            <Reveal>
              <p className="font-display text-[26px] leading-[1.3]">
                {t('“A marketplace should make small businesses look bigger — not make them smaller.”', '“মার্কেটপ্লেসের কাজ ছোট ব্যবসাকে বড় দেখানো — ছোট করে ফেলা নয়।”')}
              </p>
              <p className="mt-3 text-[11px] uppercase tracking-[0.14em] text-faint">{t('Bazario founding note', 'Bazario-র প্রতিষ্ঠার নোট')}</p>
            </Reveal>
            <Reveal delay={0.08} className="flex flex-col gap-4 text-[13px] leading-relaxed text-muted">
              <p>
                {t(
                  'We work with independent stores in Dhaka, Chattogram, Narayanganj, Sylhet and beyond. Every seller is identity-checked before their store goes live, and every product is monitored for authenticity and stock accuracy.',
                  'আমরা ঢাকা, চট্টগ্রাম, নারায়ণগঞ্জ, সিলেটসহ দেশের বিভিন্ন জায়গার স্বাধীন স্টোরের সঙ্গে কাজ করি। স্টোর চালু হওয়ার আগে প্রতিটি বিক্রেতার পরিচয় যাচাই করা হয়, আর প্রতিটি পণ্যের অরিজিনালিটি ও স্টক নজরে রাখা হয়।',
                )}
              </p>
              <p>
                {t(
                  'Resellers are part of the same ecosystem. They choose products, set their own prices and earn a transparent margin, while we handle stock, packing and delivery. No inventory, no warehouse, no risk.',
                  'রিসেলারাও একই ব্যবস্থার অংশ। তারা পণ্য বেছে নেন, নিজের দাম ঠিক করেন আর স্বচ্ছ লাভ পান; স্টক, প্যাকিং ও ডেলিভারি আমরা সামলাই। ইনভেন্টরি নেই, গুদাম নেই, ঝুঁকি নেই।',
                )}
              </p>
              <p>
                {t(
                  'Payments, accounts and seller dashboards are being connected to Supabase. This storefront is the customer-facing experience — built to be fast, honest and ready for that next step.',
                  'পেমেন্ট, অ্যাকাউন্ট ও সেলার ড্যাশবোর্ড Supabase-এর সঙ্গে যুক্ত হচ্ছে। এই স্টোরফ্রন্টটি ক্রেতার অভিজ্ঞতা — দ্রুত, সৎ এবং পরবর্তী ধাপের জন্য প্রস্তুত।',
                )}
              </p>
            </Reveal>
          </div>
        </Container>
      </section>

      <section className="pt-12 sm:pt-16">
        <Container>
          <Reveal>
            <SectionHead eyebrow={t('What we stand for', 'আমরা যা বিশ্বাস করি')} title={t('Built on a few simple promises', 'কয়েকটি সরল প্রতিশ্রুতির ওপর তৈরি')} />
          </Reveal>
          <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { icon: BadgeCheck, title: t('Verified before launch', 'চালুর আগেই যাচাই'), body: t('Identity and product checks for every seller, every time.', 'প্রতিটি বিক্রেতার পরিচয় ও পণ্য যাচাই, প্রতিবার।') },
              { icon: Wallet, title: t('Honest pricing', 'সৎ দাম'), body: t('Commission and profit are shown before anyone commits.', 'কমিশন ও লাভ সিদ্ধান্তের আগেই দেখানো হয়।') },
              { icon: Truck, title: t('Delivery that shows up', 'যে ডেলিভারি সময়ে আসে'), body: t('24 hours in Dhaka, 48–72 hours everywhere else.', 'ঢাকায় ২৪ ঘণ্টা, বাকি সব জায়গায় ৪৮–৭২ ঘণ্টা।') },
              { icon: Globe2, title: t('Made for Bangladesh', 'বাংলাদেশের জন্য তৈরি'), body: t('Bengali-first, cash on delivery, mobile-first design.', 'বাংলা-প্রথম, ক্যাশ অন ডেলিভারি, মোবাইল-প্রথম ডিজাইন।') },
            ].map(({ icon: Icon, title, body }, index) => (
              <Reveal key={title} delay={index * 0.05}>
                <div className="h-full rounded-[16px] border border-line bg-surface p-5">
                  <Icon className="size-5 text-accent" strokeWidth={1.6} />
                  <p className="mt-3 text-[13px] font-semibold">{title}</p>
                  <p className="mt-1 text-[11.5px] leading-relaxed text-muted">{body}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </Container>
      </section>

      <section id="delivery" className="scroll-mt-40 pt-12 sm:pt-16">
        <Container>
          <div className="grid gap-6 lg:grid-cols-[1fr_1fr] lg:gap-12">
            <div>
              <p className="flex items-center gap-2 text-[10.5px] font-semibold uppercase tracking-[0.18em] text-accent">
                <Truck className="size-3.5" />
                {t('Delivery & returns', 'ডেলিভারি ও রিটার্ন')}
              </p>
              <h2 className="font-display mt-2 text-[30px] leading-tight sm:text-[38px]">{t('Wherever you are, we deliver', 'আপনি যেখানেই থাকুন, পৌঁছে যাবে')}</h2>
              <p className="mt-2.5 max-w-lg text-[12.5px] leading-relaxed text-muted">
                {t('One checkout can include products from several stores. We pack each parcel separately and track the whole order together.', 'এক চেকআউটে একাধিক স্টোরের পণ্য থাকতে পারে। প্রতিটি প্যাকেট আলাদা করে প্যাক করি আর পুরো অর্ডার একসাথে ট্র্যাক করি।')}
              </p>

              <div className="mt-5 overflow-hidden rounded-[16px] border border-line bg-surface">
                <table className="w-full text-left text-[12.5px]">
                  <thead className="bg-surface-3/70 text-[10.5px] uppercase tracking-[0.1em] text-faint">
                    <tr>
                      <th className="px-4 py-2.5 font-medium">{t('Destination', 'গন্তব্য')}</th>
                      <th className="px-4 py-2.5 font-medium">{t('Time', 'সময়')}</th>
                      <th className="px-4 py-2.5 text-right font-medium">{t('Charge', 'চার্জ')}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    <tr>
                      <td className="px-4 py-3">{t('Inside Dhaka', 'ঢাকার ভেতরে')}</td>
                      <td className="px-4 py-3 text-muted">{t('Within 24 hours', '২৪ ঘণ্টার মধ্যে')}</td>
                      <td className="px-4 py-3 text-right font-medium tabular-nums">৳ {number(60)}</td>
                    </tr>
                    <tr>
                      <td className="px-4 py-3">{t('Outside Dhaka', 'ঢাকার বাইরে')}</td>
                      <td className="px-4 py-3 text-muted">{t('48–72 hours', '৪৮–৭২ ঘণ্টা')}</td>
                      <td className="px-4 py-3 text-right font-medium tabular-nums">৳ {number(120)}</td>
                    </tr>
                    <tr>
                      <td className="px-4 py-3">{t('Orders over ৳2,500', '৳২,৫০০-এর বেশি অর্ডার')}</td>
                      <td className="px-4 py-3 text-muted">{t('Standard delivery', 'স্ট্যান্ডার্ড ডেলিভারি')}</td>
                      <td className="px-4 py-3 text-right font-medium text-positive">{t('Free', 'ফ্রি')}</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              {[
                { icon: Undo2, title: t('7-day returns', '৭ দিনে রিটার্ন'), body: t('Unused, sealed products can be returned within seven days of delivery. We arrange the pickup.', 'অব্যবহৃত, সিলড পণ্য ডেলিভারির সাত দিনের মধ্যে ফেরত দেওয়া যায়। পিকআপের ব্যবস্থা আমরা করি।') },
                { icon: ShieldCheck, title: t('Buyer protection', 'ক্রেতা সুরক্ষা'), body: t('If an item is not as described, report it in 48 hours and we investigate with the seller.', 'পণ্য বর্ণনার সঙ্গে না মিললে ৪৮ ঘণ্টায় জানান, আমরা বিক্রেতার সঙ্গে তদন্ত করি।') },
                { icon: PackageCheck, title: t('Careful packaging', 'যত্নের প্যাকেজিং'), body: t('Fragile items are wrapped separately. Every parcel carries an order reference.', 'ভাঙার মতো পণ্য আলাদা মোড়া হয়। প্রতিটি প্যাকেটে অর্ডার রেফারেন্স থাকে।') },
                { icon: Wallet, title: t('Pay how you like', 'যেভাবে খুশি পেমেন্ট'), body: t('Cash on delivery today. bKash, Nagad and cards arrive with the payment gateway.', 'আজ ক্যাশ অন ডেলিভারি। bKash, Nagad ও কার্ড পেমেন্ট গেটওয়ের সঙ্গে আসবে।') },
              ].map(({ icon: Icon, title, body }) => (
                <div key={title} className="rounded-[16px] border border-line bg-surface p-5">
                  <Icon className="size-5 text-accent" strokeWidth={1.6} />
                  <p className="mt-3 text-[12.5px] font-semibold">{title}</p>
                  <p className="mt-1 text-[11px] leading-relaxed text-muted">{body}</p>
                </div>
              ))}
            </div>
          </div>
        </Container>
      </section>

      <section id="contact" className="scroll-mt-40 pt-12 sm:pt-16">
        <Container>
          <div className="grid gap-6 rounded-[20px] border border-line bg-surface p-6 sm:p-8 lg:grid-cols-[1fr_1fr] lg:gap-12">
            <div>
              <h2 className="font-display text-[28px] leading-tight sm:text-[34px]">{t('Talk to a human', 'সরাসরি কথা বলুন')}</h2>
              <p className="mt-2 max-w-md text-[12.5px] leading-relaxed text-muted">
                {t('Our team answers in Bengali and English, every day from 9am to 9pm. Sellers and resellers get a dedicated line.', 'আমাদের টিম প্রতিদিন সকাল ৯টা–রাত ৯টা বাংলা ও ইংরেজিতে উত্তর দেয়। বিক্রেতা ও রিসেলারদের জন্য আলাদা লাইন।')}
              </p>
              <dl className="mt-5 grid gap-3 text-[12.5px]">
                <div className="flex items-start gap-3">
                  <Phone className="mt-0.5 size-4 shrink-0 text-accent" strokeWidth={1.7} />
                  <div>
                    <dt className="font-medium">{t('Hotline', 'হটলাইন')}</dt>
                    <dd className="text-muted">16247 · +880 9600 162 470</dd>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <Mail className="mt-0.5 size-4 shrink-0 text-accent" strokeWidth={1.7} />
                  <div>
                    <dt className="font-medium">{t('Email', 'ইমেইল')}</dt>
                    <dd className="text-muted">hello@bazario.com.bd · sellers@bazario.com.bd</dd>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <MapPin className="mt-0.5 size-4 shrink-0 text-accent" strokeWidth={1.7} />
                  <div>
                    <dt className="font-medium">{t('Office', 'অফিস')}</dt>
                    <dd className="text-muted">{t('House 12, Road 5, Banani, Dhaka 1213', 'বাড়ি ১২, রোড ৫, বনানী, ঢাকা ১২১৩')}</dd>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <Clock3 className="mt-0.5 size-4 shrink-0 text-accent" strokeWidth={1.7} />
                  <div>
                    <dt className="font-medium">{t('Hours', 'সময়')}</dt>
                    <dd className="text-muted">{t('Every day, 9:00am – 9:00pm', 'প্রতিদিন, সকাল ৯টা – রাত ৯টা')}</dd>
                  </div>
                </div>
              </dl>
            </div>

            <div className="flex flex-col justify-center gap-2.5">
              {[
                { icon: Users, title: t('Selling on Bazario', 'Bazario-তে বিক্রি'), body: t('Open a store, list products, get weekly payouts.', 'স্টোর খুলুন, পণ্য দিন, সাপ্তাহিক পেআউট নিন।'), to: '/sell' },
                { icon: Wallet, title: t('Reselling on Bazario', 'Bazario-তে রিসেলিং'), body: t('No inventory. Set your price, share a link, earn the margin.', 'স্টক নেই। দাম ঠিক করুন, লিংক শেয়ার করুন, লাভ নিন।'), to: '/reseller' },
                { icon: PackageCheck, title: t('Track an order', 'অর্ডার ট্র্যাক করুন'), body: t('Order tracking connects with your account in the next release.', 'অর্ডার ট্র্যাকিং পরবর্তী রিলিজে অ্যাকাউন্টের সঙ্গে যুক্ত হবে।'), to: '/about#delivery' },
              ].map(({ icon: Icon, title, body, to }) => (
                <Link key={title} to={to} className="group flex items-start gap-3 rounded-[12px] border border-line bg-bg p-4 transition-colors hover:border-line-strong">
                  <Icon className="mt-0.5 size-4 shrink-0 text-accent" strokeWidth={1.7} />
                  <span className="min-w-0 flex-1">
                    <span className="block text-[12px] font-medium">{title}</span>
                    <span className="mt-0.5 block text-[11px] text-muted">{body}</span>
                  </span>
                  <ArrowRight className="size-3.5 text-faint transition-transform group-hover:translate-x-0.5" />
                </Link>
              ))}
            </div>
          </div>
        </Container>
      </section>
    </>
  )
}
