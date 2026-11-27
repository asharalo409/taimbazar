import { ArrowRight, Mail, MapPin, Phone, ShieldCheck, Truck, Undo2 } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Link } from 'react-router'

import { categories, loc } from '../../data/marketplace'
import { LanguageSwitch, useI18n } from '../lib/i18n'
import { Container, inputClass } from './ui'
import { Logo } from './Nav'

const payments = ['bKash', 'Nagad', 'Rocket', 'VISA', 'Mastercard', 'COD']

export function Footer() {
  const { lang, t } = useI18n()
  const [email, setEmail] = useState('')
  const [state, setState] = useState<'idle' | 'done'>('idle')

  function submit(event: FormEvent) {
    event.preventDefault()
    setState('done')
  }

  const columns = [
    {
      title: t('Shop', 'কিনুন'),
      links: [
        { label: t('All products', 'সব পণ্য'), to: '/shop' },
        ...categories.slice(0, 4).map((category) => ({ label: loc(category.name, lang), to: `/shop?category=${category.key}` })),
      ],
    },
    {
      title: t('Sell with us', 'বিক্রেতাদের জন্য'),
      links: [
        { label: t('Become a seller', 'বিক্রেতা হোন'), to: '/sell' },
        { label: t('Seller centre', 'সেলার সেন্টার'), to: '/sell#steps' },
        { label: t('Fees & payouts', 'ফি ও পেমেন্ট'), to: '/sell#fees' },
        { label: t('Popular stores', 'জনপ্রিয় স্টোর'), to: '/sellers' },
      ],
    },
    {
      title: t('Reseller programme', 'রিসেলার প্রোগ্রাম'),
      links: [
        { label: t('Become a reseller', 'রিসেলার হোন'), to: '/reseller' },
        { label: t('Reseller studio', 'রিসেলার স্টুডিও'), to: '/reseller' },
        { label: t('Top products to resell', 'রিসেলের সেরা পণ্য'), to: '/reseller#products' },
        { label: t('Wishlist', 'উইশলিস্ট'), to: '/wishlist' },
      ],
    },
    {
      title: t('Help & support', 'সহায়তা'),
      links: [
        { label: t('Delivery information', 'ডেলিভারি তথ্য'), to: '/about#delivery' },
        { label: t('Returns & refunds', 'রিটার্ন ও রিফান্ড'), to: '/about#delivery' },
        { label: t('About Bazario', 'Bazario সম্পর্কে'), to: '/about' },
        { label: t('Contact us', 'যোগাযোগ'), to: '/about#contact' },
      ],
    },
  ]

  return (
    <footer className="mt-20 bg-ink text-[#cfc5b6]">
      <Container className="grid gap-6 border-b border-white/10 py-8 text-[12.5px] sm:grid-cols-2 lg:grid-cols-4">
        {[
          { icon: Truck, title: t('Nationwide delivery', 'সারা দেশে ডেলিভারি'), body: t('Dhaka in 24h, everywhere in 48–72h', 'ঢাকায় ২৪ ঘণ্টা, দেশজুড়ে ৪৮–৭২ ঘণ্টা') },
          { icon: ShieldCheck, title: t('Verified sellers', 'ভেরিফায়েড বিক্রেতা'), body: t('Every store checked before it opens', 'প্রতিটি স্টোর যাচাই করে চালু করা হয়') },
          { icon: Undo2, title: t('7-day easy returns', '৭ দিনে সহজ রিটার্ন'), body: t('Changed your mind? We collect it', 'মন বদলেছে? আমরাই সংগ্রহ করি') },
          { icon: Phone, title: t('Support 9am–9pm', 'সহায়তা সকাল ৯টা–রাত ৯টা'), body: t('Call 16247, every day', 'প্রতিদিন ১৬২৪৭-এ কল করুন') },
        ].map(({ icon: Icon, title, body }) => (
          <div key={title} className="flex items-start gap-3">
            <span className="grid size-9 shrink-0 place-items-center rounded-[10px] bg-white/[0.06] text-[#e7dfd2]">
              <Icon className="size-4" strokeWidth={1.6} />
            </span>
            <div>
              <p className="text-[13px] font-medium text-[#f2ece2]">{title}</p>
              <p className="mt-0.5 text-[11.5px] leading-snug text-[#a79d8e]">{body}</p>
            </div>
          </div>
        ))}
      </Container>

      <Container className="grid gap-10 border-b border-white/10 py-12 lg:grid-cols-[1fr_1.5fr] lg:gap-16">
        <div>
          <p className="text-[10.5px] font-semibold uppercase tracking-[0.2em] text-[#a79d8e]">{t('The Bazario letter', 'Bazario-র চিঠি')}</p>
          <h2 className="font-display mt-3 max-w-md text-[30px] leading-[1.2] text-[#f7f2ea]">
            {t('New arrivals, honest deals, once a week.', 'নতুন পণ্য আর সৎ অফার, সপ্তাহে একবার।')}
          </h2>
          <p className="mt-2 max-w-md text-[12.5px] leading-relaxed text-[#a79d8e]">
            {t('A short letter from the marketplace — no noise. Newsletter delivery launches with our Supabase connection.', 'মার্কেটপ্লেসের ছোট্ট খবর — অপ্রয়োজনীয় কিছু নয়। Supabase সংযোগের সঙ্গে নিউজলেটার চালু হবে।')}
          </p>
          {state === 'done' ? (
            <p className="mt-5 inline-flex items-center gap-2 rounded-[10px] border border-white/15 bg-white/[0.06] px-4 py-3 text-[12.5px] text-[#f2ece2]">
              {t('Thank you. This is a preview form — nothing has been saved yet.', 'ধন্যবাদ। এটি একটি প্রিভিউ ফর্ম — এখনো কিছু সংরক্ষণ হয়নি।')}
            </p>
          ) : (
            <form onSubmit={submit} className="mt-5 flex max-w-md gap-2">
              <label className="sr-only" htmlFor="newsletter">
                {t('Email address', 'ইমেইল ঠিকানা')}
              </label>
              <input
                id="newsletter"
                type="email"
                required
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder={t('you@example.com', 'আপনার ইমেইল')}
                className={`${inputClass} border-white/15 bg-white/[0.06] text-[#f2ece2] placeholder:text-[#8d8477] focus:border-white/40`}
              />
              <button type="submit" aria-label={t('Subscribe', 'সাবস্ক্রাইব')} className="grid size-12 shrink-0 place-items-center rounded-control bg-[#f7f2ea] text-ink transition-colors hover:bg-white">
                <ArrowRight className="size-4" />
              </button>
            </form>
          )}
        </div>

        <div className="grid grid-cols-2 gap-x-6 gap-y-9 sm:grid-cols-4">
          {columns.map((column) => (
            <div key={column.title}>
              <p className="text-[10.5px] font-semibold uppercase tracking-[0.16em] text-[#8f8577]">{column.title}</p>
              <ul className="mt-4 flex flex-col gap-2.5">
                {column.links.map((link) => (
                  <li key={link.label}>
                    <Link to={link.to} className="text-[12.5px] text-[#cfc5b6] transition-colors hover:text-white">
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </Container>

      <Container className="grid gap-8 py-10 lg:grid-cols-[1.4fr_1fr]">
        <div>
          <Logo className="text-[#f7f2ea]" compact />
          <p className="mt-4 max-w-sm text-[12px] leading-relaxed text-[#a79d8e]">
            {t(
              'Bazario is a Bangladeshi multi-vendor marketplace connecting verified sellers, independent resellers and customers in all 64 districts.',
              'Bazario বাংলাদেশের একটি মাল্টি-ভেন্ডর মার্কেটপ্লেস — ৬৪ জেলার ভেরিফায়েড বিক্রেতা, স্বাধীন রিসেলার ও ক্রেতাদের একসঙ্গে যুক্ত করে।',
            )}
          </p>
          <div className="mt-4 flex flex-col gap-2 text-[12px] text-[#a79d8e]">
            <span className="flex items-center gap-2">
              <MapPin className="size-3.5" strokeWidth={1.7} /> {t('House 12, Road 5, Banani, Dhaka 1213', 'বাড়ি ১২, রোড ৫, বনানী, ঢাকা ১২১৩')}
            </span>
            <span className="flex items-center gap-2">
              <Mail className="size-3.5" strokeWidth={1.7} /> hello@bazario.com.bd
            </span>
          </div>
          <div className="mt-4 flex items-center gap-2">
            {[
              { label: 'Facebook', path: 'M14.5 8.5h2V5.8h-2.2c-2 0-3.3 1.3-3.3 3.4v2H8.8v2.7H11v6.3h2.8v-6.3h2.2l.4-2.7h-2.6V9.6c0-.7.3-1.1 1.1-1.1Z' },
              { label: 'Instagram', path: 'M12 7.4a4.6 4.6 0 1 0 0 9.2 4.6 4.6 0 0 0 0-9.2Zm0 7.6a3 3 0 1 1 0-6 3 3 0 0 1 0 6Zm4.9-7.8a1.1 1.1 0 1 1-2.2 0 1.1 1.1 0 0 1 2.2 0ZM12 5.3c-1.8 0-2 0-2.7.1-.7 0-1.2.1-1.6.3-.4.2-.8.4-1.1.7-.3.3-.5.7-.7 1.1-.2.4-.3.9-.3 1.6-.1.7-.1.9-.1 2.9s0 2.2.1 2.9c0 .7.1 1.2.3 1.6.2.4.4.8.7 1.1.3.3.7.5 1.1.7.4.2.9.3 1.6.3.7.1.9.1 2.7.1s2 0 2.7-.1c.7 0 1.2-.1 1.6-.3.4-.2.8-.4 1.1-.7.3-.3.5-.7.7-1.1.2-.4.3-.9.3-1.6.1-.7.1-.9.1-2.9s0-2.2-.1-2.9c0-.7-.1-1.2-.3-1.6a3 3 0 0 0-.7-1.1 3 3 0 0 0-1.1-.7c-.4-.2-.9-.3-1.6-.3-.7-.1-.9-.1-2.7-.1Zm0 1.6c1.7 0 1.9 0 2.6.1.6 0 .9.1 1.2.2.3.1.5.2.7.4.2.2.3.4.4.7.1.3.2.6.2 1.2.1.7.1.9.1 2.5s0 1.8-.1 2.5c0 .6-.1.9-.2 1.2-.1.3-.2.5-.4.7-.2.2-.4.3-.7.4-.3.1-.6.2-1.2.2-.7.1-.9.1-2.6.1s-1.9 0-2.6-.1c-.6 0-.9-.1-1.2-.2a1.9 1.9 0 0 1-.7-.4 1.9 1.9 0 0 1-.4-.7c-.1-.3-.2-.6-.2-1.2-.1-.7-.1-.9-.1-2.5s0-1.8.1-2.5c0-.6.1-.9.2-1.2.1-.3.2-.5.4-.7.2-.2.4-.3.7-.4.3-.1.6-.2 1.2-.2.7-.1.9-.1 2.6-.1Z' },
              { label: 'YouTube', path: 'M21 9.2s-.2-1.4-.8-2c-.7-.8-1.6-.8-2-.9C17.4 6.1 14 6.1 14 6.1h-.1s-3.4 0-6.1.2c-.4 0-1.3.1-2 .9-.6.6-.8 2-.8 2S4.8 10.8 4.8 12.5v1.1c0 1.7.2 3.3.2 3.3s.2 1.4.8 2c.7.8 1.6.7 2 .8 1.5.1 6.2.2 6.2.2s3.4 0 6.1-.2c.4 0 1.3-.1 2-.9.6-.6.8-2 .8-2s.2-1.6.2-3.3v-1.1c0-1.7-.2-3.3-.2-3.3Zm-9.7 6.9V9.7l5.5 3.2-5.5 3.2Z' },
            ].map((social) => (
              <a key={social.label} href="https://facebook.com" aria-label={social.label} className="grid size-8 place-items-center rounded-full border border-white/12 text-[#cfc5b6] transition-colors hover:border-white/30 hover:text-white">
                <svg viewBox="0 0 24 24" className="size-3.5" fill="currentColor" aria-hidden>
                  <path d={social.path} />
                </svg>
              </a>
            ))}
          </div>
        </div>

        <div>
          <p className="text-[10.5px] font-semibold uppercase tracking-[0.16em] text-[#8f8577]">{t('Pay your way', 'যেভাবে খুশি পেমেন্ট')}</p>
          <div className="mt-3 flex flex-wrap gap-1.5">
            {payments.map((payment) => (
              <span key={payment} className="rounded-[6px] border border-white/12 bg-white/[0.04] px-2.5 py-1.5 text-[10.5px] font-medium tracking-wide text-[#d9d0c2]">
                {payment}
              </span>
            ))}
          </div>
          <p className="mt-3 text-[11px] leading-relaxed text-[#8f8577]">
            {t('Online gateways connect in a later release. Cash on delivery is available today.', 'অনলাইন গেটওয়ে পরবর্তী রিলিজে যুক্ত হবে। আজ ক্যাশ অন ডেলিভারি চালু আছে।')}
          </p>
          <div className="mt-5">
            <LanguageSwitch />
          </div>
        </div>
      </Container>

      <div className="border-t border-white/10">
        <Container className="flex flex-col gap-3 py-5 text-[11.5px] text-[#8f8577] sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} Bazario. {t('All rights reserved.', 'সর্বস্বত্ব সংরক্ষিত।')}</p>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
            <Link to="/about" className="transition-colors hover:text-white">
              {t('Terms', 'শর্তাবলি')}
            </Link>
            <Link to="/about" className="transition-colors hover:text-white">
              {t('Privacy', 'গোপনীয়তা')}
            </Link>
            <Link to="/about#delivery" className="transition-colors hover:text-white">
              {t('Returns', 'রিটার্ন নীতি')}
            </Link>
            <span>{t('Made in Bangladesh', 'বাংলাদেশে তৈরি')}</span>
          </div>
        </Container>
      </div>
    </footer>
  )
}
