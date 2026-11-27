import { ArrowRight, BadgeCheck, Check, Package, ShieldCheck, Store, TrendingUp, Truck, Users, Wallet } from 'lucide-react'
import { Link } from 'react-router'

import { ButtonLink, Container, Reveal, SectionHead } from '../components/ui'
import { useI18n } from '../lib/i18n'

export function Sell() {
  const { t } = useI18n()

  const fees = [
    { category: t('Fashion & apparel', 'ফ্যাশন ও পোশাক'), rate: '8%' },
    { category: t('Beauty & care', 'বিউটি ও কেয়ার'), rate: '10%' },
    { category: t('Electronics', 'ইলেকট্রনিক্স'), rate: '5%' },
    { category: t('Home & kitchen', 'হোম ও কিচেন'), rate: '8%' },
    { category: t('Grocery', 'গ্রোসারি'), rate: '4%' },
  ]

  return (
    <>
      <section className="pt-4 sm:pt-6">
        <Container>
          <div className="relative overflow-hidden rounded-[24px] border border-line bg-surface">
            <div className="pointer-events-none absolute -right-20 -top-24 size-[320px] rounded-full bg-accent-soft/70 blur-3xl" aria-hidden />
            <div className="relative grid gap-8 p-6 sm:p-9 lg:grid-cols-[1.1fr_0.9fr] lg:items-center lg:p-12">
              <div>
                <p className="inline-flex items-center gap-2 rounded-full border border-line bg-bg/70 px-3 py-1.5 text-[10.5px] font-semibold uppercase tracking-[0.16em] text-accent-ink">
                  <Store className="size-3" />
                  {t('Sell on Bazario', 'Bazario-তে বিক্রি করুন')}
                </p>
                <h1 className="font-display mt-4 text-[34px] leading-[1.2] sm:text-[46px]">
                  {t('Your products, in front of customers in all 64 districts.', 'আপনার পণ্য, ৬৪ জেলার ক্রেতার সামনে।')}
                </h1>
                <p className="mt-4 max-w-lg text-[13.5px] leading-relaxed text-muted">
                  {t(
                    'Open a store, list your catalogue and let Bazario handle delivery, collections and returns. Onboarding is free during launch, and payouts arrive weekly.',
                    'স্টোর খুলুন, ক্যাটালগ যোগ করুন আর ডেলিভারি, কালেকশন ও রিটার্ন Bazario-কে সামলাতে দিন। লঞ্চের সময় অনবোর্ডিং ফ্রি, পেআউট আসে সাপ্তাহিক।',
                  )}
                </p>
                <div className="mt-6 flex flex-wrap gap-2.5">
                  <a
                    href="mailto:sellers@bazario.com.bd?subject=Seller%20application"
                    className="inline-flex h-13 items-center justify-center gap-2 rounded-[14px] bg-fg px-6 text-[15px] font-medium text-bg transition-colors hover:bg-[#33302a]"
                  >
                    {t('Apply to become a seller', 'বিক্রেতা হিসেবে আবেদন করুন')}
                    <ArrowRight className="size-4" />
                  </a>
                  <ButtonLink to="/reseller" variant="secondary" size="lg">
                    {t('Or start as a reseller', 'অথবা রিসেলার হিসেবে শুরু করুন')}
                  </ButtonLink>
                </div>
                <p className="mt-3 text-[10.5px] text-faint">
                  {t('Seller accounts work in the local preview today. Production KYC, payouts and email verification require the Supabase deployment.', 'সেলার অ্যাকাউন্ট এখন লোকাল প্রিভিউতে কাজ করে। প্রোডাকশন KYC, পেআউট ও ইমেইল যাচাইয়ের জন্য Supabase ডিপ্লয়মেন্ট দরকার।')}
                </p>

                <div className="mt-7 grid grid-cols-3 gap-4 border-t border-line pt-5">
                  {[
                    { value: t('12,400+', '১২,৪০০+'), label: t('live products', 'লাইভ পণ্য') },
                    { value: t('420+', '৪২০+'), label: t('verified sellers', 'ভেরিফায়েড বিক্রেতা') },
                    { value: t('64', '৬৪'), label: t('districts', 'জেলা') },
                  ].map((stat) => (
                    <div key={stat.label}>
                      <p className="font-display text-[24px] leading-none">{stat.value}</p>
                      <p className="mt-1 text-[10px] uppercase tracking-[0.1em] text-faint">{stat.label}</p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="rounded-[18px] border border-line bg-bg p-5">
                <p className="text-[10.5px] font-semibold uppercase tracking-[0.16em] text-faint">{t('Illustrative seller dashboard', 'সেলার ড্যাশবোর্ডের নমুনা')}</p>
                <div className="mt-3 rounded-[12px] border border-line bg-surface p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-[10.5px] text-muted">{t('This month', 'এই মাসে')}</p>
                      <p className="font-display mt-0.5 text-[26px] leading-none">৳ ১,৮৪,২০০</p>
                    </div>
                    <span className="rounded-full bg-positive/10 px-2 py-1 text-[10px] font-medium text-positive">+18%</span>
                  </div>
                  <div className="mt-3 flex h-16 items-end gap-1.5">
                    {[34, 52, 41, 66, 58, 80, 71, 92, 78, 88, 96, 84].map((height, index) => (
                      <span key={index} className="flex-1 rounded-t-[3px] bg-accent/25" style={{ height: `${height}%` }} />
                    ))}
                  </div>
                  <div className="mt-3 grid grid-cols-2 gap-2 border-t border-line pt-3 text-[10.5px]">
                    <div>
                      <p className="text-muted">{t('Orders', 'অর্ডার')}</p>
                      <p className="mt-0.5 font-semibold">১২৮</p>
                    </div>
                    <div>
                      <p className="text-muted">{t('Return rate', 'রিটার্ন রেট')}</p>
                      <p className="mt-0.5 font-semibold">০.৮%</p>
                    </div>
                  </div>
                </div>
                <p className="mt-2.5 text-center text-[9.5px] text-faint">{t('Illustrative figures, not live data.', 'উদাহরণমূলক সংখ্যা, লাইভ ডেটা নয়।')}</p>
              </div>
            </div>
          </div>
        </Container>
      </section>

      <section className="pt-12 sm:pt-16">
        <Container>
          <Reveal>
            <SectionHead eyebrow={t('Why sell here', 'কেন এখানে বিক্রি করবেন')} title={t('A marketplace built for small businesses', 'ছোট ব্যবসার জন্য তৈরি মার্কেটপ্লেস')} />
          </Reveal>
          <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { icon: Users, title: t('Reach real customers', 'সত্যিকারের ক্রেতার কাছে পৌঁছান'), body: t('Buyers across all 64 districts, not just your neighbourhood.', 'শুধু এলাকা নয়, ৬৪ জেলার ক্রেতা।') },
              { icon: Truck, title: t('Delivery handled', 'ডেলিভারি আমাদের দায়িত্ব'), body: t('Pickup, packing guidance and tracking under one roof.', 'পিকআপ, প্যাকিং গাইড ও ট্র্যাকিং এক জায়গায়।') },
              { icon: Wallet, title: t('Weekly payouts', 'সাপ্তাহিক পেআউট'), body: t('Clear settlement statements with every payout.', 'প্রতিটি পেআউটের সঙ্গে পরিষ্কার হিসাব।') },
              { icon: ShieldCheck, title: t('Fraud protection', 'জালিয়াতি সুরক্ষা'), body: t('Verified buyers and platform-backed dispute handling.', 'যাচাই করা ক্রেতা ও প্ল্যাটফর্ম-সমর্থিত বিরোধ নিষ্পত্তি।') },
            ].map(({ icon: Icon, title, body }, index) => (
              <Reveal key={title} delay={index * 0.05}>
                <div className="h-full rounded-[16px] border border-line bg-surface p-5">
                  <span className="grid size-10 place-items-center rounded-[11px] bg-surface-3 text-accent">
                    <Icon className="size-4.5" strokeWidth={1.6} />
                  </span>
                  <p className="mt-3.5 text-[13px] font-semibold">{title}</p>
                  <p className="mt-1 text-[11.5px] leading-relaxed text-muted">{body}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </Container>
      </section>

      <section id="steps" className="scroll-mt-40 pt-12 sm:pt-16">
        <Container>
          <div className="grid gap-8 lg:grid-cols-[300px_1fr] lg:gap-14">
            <div>
              <p className="mb-2.5 flex items-center gap-2 text-[11.5px] font-semibold uppercase tracking-[0.18em] text-accent">
                <span className="h-px w-6 bg-accent/60" aria-hidden />
                {t('Onboarding', 'অনবোর্ডিং')}
              </p>
              <h2 className="font-display text-[30px] sm:text-[36px]">{t('Open your store in four steps', 'চার ধাপে স্টোর খুলুন')}</h2>
              <p className="mt-2.5 text-[12.5px] leading-relaxed text-muted">
                {t('Most sellers finish onboarding in a day. We review every application manually.', 'বেশিরভাগ বিক্রেতা একদিনেই অনবোর্ডিং শেষ করেন। প্রতিটি আবেদন আমরা হাতে যাচাই করি।')}
              </p>
              <ButtonLink to="/sellers" variant="secondary" className="mt-5">
                {t('See the stores already selling', 'যারা ইতিমধ্যে বিক্রি করছেন')}
              </ButtonLink>
            </div>
            <ol className="grid gap-2.5 sm:grid-cols-2">
              {[
                { step: '০১', title: t('Apply with your details', 'তথ্য দিয়ে আবেদন করুন'), body: t('Store name, category, NID or trade licence and a phone number.', 'স্টোরের নাম, ক্যাটাগরি, এনআইডি বা ট্রেড লাইসেন্স ও ফোন নম্বর।') },
                { step: '০২', title: t('Verify your identity', 'পরিচয় যাচাই করুন'), body: t('A short call and document check by the seller team.', 'সেলার টিমের সঙ্গে সংক্ষিপ্ত কল ও ডকুমেন্ট যাচাই।') },
                { step: '০৩', title: t('List your first products', 'প্রথম পণ্য যোগ করুন'), body: t('Photos, price, stock and variants — the dashboard guides you.', 'ছবি, দাম, স্টক ও ভ্যারিয়েন্ট — ড্যাশবোর্ডই পথ দেখাবে।') },
                { step: '০৪', title: t('Start receiving orders', 'অর্ডার নেওয়া শুরু করুন'), body: t('We collect, pack and deliver. You watch the orders come in.', 'আমরা কালেক্ট, প্যাক ও ডেলিভারি করি। আপনি অর্ডার দেখেন।') },
              ].map((item) => (
                <li key={item.step} className="rounded-[16px] border border-line bg-surface p-5">
                  <span className="font-display text-[22px] text-accent">{item.step}</span>
                  <p className="mt-1 text-[13px] font-semibold">{item.title}</p>
                  <p className="mt-1 text-[11.5px] leading-relaxed text-muted">{item.body}</p>
                </li>
              ))}
            </ol>
          </div>
        </Container>
      </section>

      <section id="fees" className="scroll-mt-40 pt-12 sm:pt-16">
        <Container>
          <SectionHead
            eyebrow={t('Transparent pricing', 'স্বচ্ছ খরচ')}
            title={t('Fees and payouts', 'ফি ও পেআউট')}
            subtitle={t('Launch rates shown. No listing fee, no monthly subscription.', 'লঞ্চ রেট দেখানো হয়েছে। লিস্টিং ফি নেই, মাসিক সাবস্ক্রিপশন নেই।')}
          />
          <div className="mt-6 grid gap-4 lg:grid-cols-[1.2fr_0.8fr]">
            <div className="overflow-hidden rounded-[16px] border border-line bg-surface">
              <table className="w-full text-left text-[12.5px]">
                <thead className="bg-surface-3/70 text-[10.5px] uppercase tracking-[0.1em] text-faint">
                  <tr>
                    <th className="px-4 py-3 font-medium">{t('Category', 'ক্যাটাগরি')}</th>
                    <th className="px-4 py-3 text-right font-medium">{t('Commission', 'কমিশন')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {fees.map((fee) => (
                    <tr key={fee.category}>
                      <td className="px-4 py-3">{fee.category}</td>
                      <td className="px-4 py-3 text-right font-semibold tabular-nums">{fee.rate}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <p className="border-t border-line px-4 py-3 text-[10.5px] leading-relaxed text-faint">
                {t('Commission applies to the product value only, never to delivery. Launch rates may change with notice.', 'কমিশন শুধু পণ্যের মূল্যে প্রযোজ্য, ডেলিভারিতে নয়। লঞ্চ রেট পূর্বঘোষণায় পরিবর্তন হতে পারে।')}
              </p>
            </div>
            <div className="flex flex-col gap-2.5">
              {[
                { icon: BadgeCheck, title: t('No listing fee', 'লিস্টিং ফি নেই'), body: t('Add unlimited products without paying to list.', 'লিস্ট করতে টাকা ছাড়াই অসীম পণ্য যোগ করুন।') },
                { icon: Wallet, title: t('Weekly settlement', 'সাপ্তাহিক নিষ্পত্তি'), body: t('Delivered orders settle every week after the return window.', 'ডেলিভারি হওয়া অর্ডার রিটার্ন উইন্ডোর পর প্রতি সপ্তাহে নিষ্পত্তি হয়।') },
                { icon: Package, title: t('Pickup at your door', 'দরজা থেকে পিকআপ'), body: t('Dhaka pickup available daily; nationwide on request.', 'ঢাকায় প্রতিদিন পিকআপ; দেশজুড়ে অনুরোধে।') },
              ].map(({ icon: Icon, title, body }) => (
                <div key={title} className="flex items-start gap-3 rounded-[14px] border border-line bg-surface p-4">
                  <Icon className="mt-0.5 size-4 shrink-0 text-accent" strokeWidth={1.7} />
                  <div>
                    <p className="text-[12px] font-medium">{title}</p>
                    <p className="mt-0.5 text-[11px] leading-relaxed text-muted">{body}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </Container>
      </section>

      <section className="pt-12 sm:pt-16">
        <Container>
          <div className="grid gap-6 rounded-[20px] border border-line bg-surface p-6 sm:p-8 lg:grid-cols-[1fr_auto] lg:items-center">
            <div>
              <p className="flex items-center gap-1.5 text-[10.5px] font-semibold uppercase tracking-[0.16em] text-accent">
                <TrendingUp className="size-3.5" />
                {t('Ready when you are', 'যখন প্রস্তুত হবেন')}
              </p>
              <h2 className="font-display mt-2 text-[26px] leading-tight sm:text-[32px]">{t('Bring your products to the marketplace', 'আপনার পণ্য মার্কেটপ্লেসে আনুন')}</h2>
              <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-[11.5px] text-muted">
                {[t('Free onboarding', 'ফ্রি অনবোর্ডিং'), t('Weekly payouts', 'সাপ্তাহিক পেআউট'), t('Dedicated seller support', 'নিবেদিত সেলার সাপোর্ট')].map((item) => (
                  <span key={item} className="flex items-center gap-1.5">
                    <Check className="size-3.5 text-positive" />
                    {item}
                  </span>
                ))}
              </div>
              <p className="mt-2 text-[10.5px] leading-relaxed text-faint">
                {t('Applications are accepted by email while seller accounts are being built.', 'সেলার অ্যাকাউন্ট তৈরি হওয়ার সময় ইমেইলে আবেদন নেওয়া হচ্ছে।')}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <a href="mailto:sellers@bazario.com.bd?subject=Seller%20application" className="inline-flex h-11 items-center gap-2 rounded-control bg-fg px-5 text-[13.5px] font-medium text-bg">
                {t('Contact seller support', 'সেলার সাপোর্টে যোগাযোগ')}
                <ArrowRight className="size-4" />
              </a>
              <Link to="/about#contact" className="inline-flex h-11 items-center rounded-control border border-line-strong px-5 text-[13.5px] font-medium">
                {t('Help centre', 'হেল্প সেন্টার')}
              </Link>
            </div>
          </div>

          <div className="mt-10">
            <h2 className="font-display text-[26px] sm:text-[30px]">{t('Seller questions', 'বিক্রেতাদের প্রশ্ন')}</h2>
            <div className="mt-3 divide-y divide-line border-y border-line">
              {[
                { q: t('What can I sell?', 'কী বিক্রি করতে পারব?'), a: t('Fashion, beauty, electronics, home, kitchen and grocery. Restricted and counterfeit goods are not allowed.', 'ফ্যাশন, বিউটি, ইলেকট্রনিক্স, হোম, কিচেন ও গ্রোসারি। নিষিদ্ধ ও নকল পণ্য অনুমোদিত নয়।') },
                { q: t('Do I need a trade licence?', 'ট্রেড লাইসেন্স লাগবে?'), a: t('A trade licence helps, but individual sellers can start with NID verification during launch.', 'ট্রেড লাইসেন্স থাকলে ভালো, তবে লঞ্চের সময় এনআইডি যাচাইয়েই ব্যক্তি বিক্রেতা শুরু করতে পারেন।') },
                { q: t('Who handles delivery?', 'ডেলিভারি কে সামলায়?'), a: t('Bazario’s delivery partners collect from you, pack to standard and deliver nationwide.', 'Bazario-র ডেলিভারি পার্টনার আপনার কাছ থেকে কালেক্ট করে, নির্দিষ্ট মানে প্যাক করে সারা দেশে পৌঁছে দেয়।') },
                { q: t('When are seller accounts available?', 'সেলার অ্যাকাউন্ট কখন চালু হবে?'), a: t('Accounts, KYC and the seller dashboard connect with the Supabase release. Until then, applications are handled by email.', 'অ্যাকাউন্ট, KYC ও সেলার ড্যাশবোর্ড Supabase রিলিজের সঙ্গে যুক্ত হবে। ততদিন আবেদন ইমেইলে নেওয়া হচ্ছে।') },
              ].map((item) => (
                <details key={item.q} className="group py-1">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-3.5 text-[13px] font-medium">
                    {item.q}
                    <span className="grid size-6 shrink-0 place-items-center rounded-full border border-line text-muted transition-transform group-open:rotate-45">+</span>
                  </summary>
                  <p className="pb-4 pr-10 text-[12px] leading-relaxed text-muted">{item.a}</p>
                </details>
              ))}
            </div>
          </div>
        </Container>
      </section>
    </>
  )
}
