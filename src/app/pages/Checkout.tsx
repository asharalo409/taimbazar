import { BadgeCheck, Check, Info, Lock, ShieldCheck, Truck } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Link } from 'react-router'

import { FREE_SHIPPING_AT, loc, sellerById, SHIPPING } from '../../data/marketplace'
import { Button, ButtonLink, Container, inputClass } from '../components/ui'
import { cx } from '../lib/cx'
import { useI18n } from '../lib/i18n'
import { useStore } from '../lib/store'

const divisions = [
  { key: 'dhaka', en: 'Dhaka', bn: 'ঢাকা' },
  { key: 'chattogram', en: 'Chattogram', bn: 'চট্টগ্রাম' },
  { key: 'rajshahi', en: 'Rajshahi', bn: 'রাজশাহী' },
  { key: 'khulna', en: 'Khulna', bn: 'খুলনা' },
  { key: 'barishal', en: 'Barishal', bn: 'বরিশাল' },
  { key: 'sylhet', en: 'Sylhet', bn: 'সিলেট' },
  { key: 'rangpur', en: 'Rangpur', bn: 'রংপুর' },
  { key: 'mymensingh', en: 'Mymensingh', bn: 'ময়মনসিংহ' },
]

export function Checkout() {
  const store = useStore()
  const { lang, t, money, number } = useI18n()
  const [division, setDivision] = useState('dhaka')
  const [payment, setPayment] = useState('cod')
  const [submitted, setSubmitted] = useState(false)

  const delivery = store.subtotal >= FREE_SHIPPING_AT ? 0 : division === 'dhaka' ? SHIPPING.dhaka : SHIPPING.outside
  const total = store.subtotal + delivery
  const sellers = [...new Set(store.items.map((item) => item.product.seller))]

  function submit(event: FormEvent) {
    event.preventDefault()
    setSubmitted(true)
  }

  if (store.items.length === 0) {
    return (
      <Container className="py-20">
        <div className="mx-auto max-w-md text-center">
          <span className="grid size-14 place-items-center rounded-full bg-surface-2 mx-auto">
            <Truck className="size-6 text-faint" strokeWidth={1.4} />
          </span>
          <h1 className="font-display mt-5 text-[34px]">{t('Your cart is empty', 'কার্ট এখনো খালি')}</h1>
          <p className="mt-2 text-[13.5px] leading-relaxed text-muted">{t('Add a few products and come back to check out.', 'কয়েকটি পণ্য যোগ করে আবার চেকআউটে আসুন।')}</p>
          <ButtonLink to="/shop" className="mt-6">
            {t('Browse the marketplace', 'মার্কেটপ্লেস দেখুন')}
          </ButtonLink>
        </div>
      </Container>
    )
  }

  return (
    <Container className="pt-6 sm:pt-8">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="flex items-center gap-1.5 text-[11.5px] text-faint">
            <Link to="/" className="hover:text-fg">
              {t('Home', 'হোম')}
            </Link>
            <span>/</span>
            <Link to="/shop" className="hover:text-fg">
              {t('Shop', 'শপ')}
            </Link>
            <span>/</span>
            <span>{t('Checkout', 'চেকআউট')}</span>
          </p>
          <h1 className="font-display mt-2 text-[32px] sm:text-[38px]">{t('Checkout', 'চেকআউট')}</h1>
        </div>
        <span className="flex items-center gap-1.5 rounded-full border border-line bg-surface px-3 py-1.5 text-[11px] text-muted">
          <Lock className="size-3.5 text-positive" />
          {t('Your details stay on your device', 'আপনার তথ্য আপনার ডিভাইসেই থাকে')}
        </span>
      </div>

      <div className="mt-6 grid gap-8 lg:grid-cols-[1fr_400px] lg:gap-12">
        <form onSubmit={submit} className="flex flex-col gap-5">
          <section className="rounded-[18px] border border-line bg-surface p-5">
            <div className="flex items-center gap-2">
              <span className="grid size-6 place-items-center rounded-full bg-fg text-[11px] font-semibold text-bg">{number(1)}</span>
              <h2 className="text-[14.5px] font-semibold">{t('Contact details', 'যোগাযোগের তথ্য')}</h2>
            </div>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <label className="block">
                <span className="mb-1.5 block text-[12px] font-medium">{t('Full name', 'পূর্ণ নাম')} *</span>
                <input required className={inputClass} autoComplete="name" placeholder={t('As on your ID', 'আইডি অনুযায়ী')} />
              </label>
              <label className="block">
                <span className="mb-1.5 block text-[12px] font-medium">{t('Mobile number', 'মোবাইল নম্বর')} *</span>
                <input required inputMode="tel" pattern="[0-9+ ]{11,15}" className={inputClass} autoComplete="tel" placeholder="01XXX-XXXXXX" />
              </label>
              <label className="block sm:col-span-2">
                <span className="mb-1.5 flex items-center justify-between text-[12px] font-medium">
                  {t('Email address', 'ইমেইল ঠিকানা')}
                  <span className="text-[10.5px] font-normal text-faint">{t('Optional, for the receipt', 'ঐচ্ছিক, রিসিটের জন্য')}</span>
                </span>
                <input type="email" className={inputClass} autoComplete="email" placeholder={t('you@example.com', 'আপনার ইমেইল')} />
              </label>
            </div>
          </section>

          <section className="rounded-[18px] border border-line bg-surface p-5">
            <div className="flex items-center gap-2">
              <span className="grid size-6 place-items-center rounded-full bg-fg text-[11px] font-semibold text-bg">{number(2)}</span>
              <h2 className="text-[14.5px] font-semibold">{t('Delivery address', 'ডেলিভারি ঠিকানা')}</h2>
            </div>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <label className="block">
                <span className="mb-1.5 block text-[12px] font-medium">{t('Division', 'বিভাগ')} *</span>
                <select required value={division} onChange={(event) => setDivision(event.target.value)} className={inputClass}>
                  {divisions.map((item) => (
                    <option key={item.key} value={item.key}>
                      {t(item.en, item.bn)}
                    </option>
                  ))}
                </select>
              </label>
              <label className="block">
                <span className="mb-1.5 block text-[12px] font-medium">{t('District', 'জেলা')} *</span>
                <input required className={inputClass} placeholder={t('e.g. Dhaka', 'যেমন: ঢাকা')} />
              </label>
              <label className="block">
                <span className="mb-1.5 block text-[12px] font-medium">{t('Area / Thana', 'এলাকা / থানা')} *</span>
                <input required className={inputClass} placeholder={t('e.g. Gulshan 1', 'যেমন: গুলশান ১')} />
              </label>
              <label className="block">
                <span className="mb-1.5 block text-[12px] font-medium">{t('Postcode', 'পোস্ট কোড')}</span>
                <input inputMode="numeric" className={inputClass} placeholder="1212" />
              </label>
              <label className="block sm:col-span-2">
                <span className="mb-1.5 block text-[12px] font-medium">{t('Full address', 'সম্পূর্ণ ঠিকানা')} *</span>
                <textarea required rows={2} className={`${inputClass} h-auto py-2.5`} placeholder={t('House, road, landmark', 'বাড়ি, রোড, ল্যান্ডমার্ক')} />
              </label>
              <label className="block sm:col-span-2">
                <span className="mb-1.5 block text-[12px] font-medium">{t('Delivery note', 'ডেলিভারি নোট')}</span>
                <input className={inputClass} placeholder={t('Call before delivery, gate code…', 'ডেলিভারির আগে কল করুন, গেট কোড…')} />
              </label>
            </div>
            <p className="mt-3 flex items-center gap-1.5 text-[11px] text-muted">
              <Truck className="size-3.5 text-accent" />
              {division === 'dhaka'
                ? t('Inside Dhaka: ৳60, usually delivered within 24 hours.', 'ঢাকার ভেতরে: ৳৬০, সাধারণত ২৪ ঘণ্টায় ডেলিভারি।')
                : t('Outside Dhaka: ৳120, delivered in 48–72 hours.', 'ঢাকার বাইরে: ৳১২০, ৪৮–৭২ ঘণ্টায় ডেলিভারি।')}
            </p>
          </section>

          <section className="rounded-[18px] border border-line bg-surface p-5">
            <div className="flex items-center gap-2">
              <span className="grid size-6 place-items-center rounded-full bg-fg text-[11px] font-semibold text-bg">{number(3)}</span>
              <h2 className="text-[14.5px] font-semibold">{t('Payment method', 'পেমেন্ট পদ্ধতি')}</h2>
            </div>
            <div className="mt-4 grid gap-2">
              {[
                { key: 'cod', title: t('Cash on delivery', 'ক্যাশ অন ডেলিভারি'), body: t('Pay the rider when your order arrives.', 'পণ্য হাতে পেয়ে রাইডারকে পেমেন্ট করুন।'), enabled: true },
                { key: 'bkash', title: 'bKash', body: t('Coming soon with our payment gateway.', 'পেমেন্ট গেটওয়ের সঙ্গে শীঘ্রই আসছে।'), enabled: false },
                { key: 'nagad', title: 'Nagad', body: t('Coming soon with our payment gateway.', 'পেমেন্ট গেটওয়ের সঙ্গে শীঘ্রই আসছে।'), enabled: false },
              ].map((method) => (
                <label
                  key={method.key}
                  className={cx(
                    'flex cursor-pointer items-start gap-3 rounded-[12px] border p-3.5 transition-colors',
                    payment === method.key ? 'border-fg bg-surface-3/50' : 'border-line',
                    !method.enabled && 'cursor-not-allowed opacity-55',
                  )}
                >
                  <input
                    type="radio"
                    name="payment"
                    value={method.key}
                    checked={payment === method.key}
                    disabled={!method.enabled}
                    onChange={() => setPayment(method.key)}
                    className="mt-0.5 accent-[#b4573b]"
                  />
                  <span className="min-w-0">
                    <span className="flex items-center gap-2 text-[12.5px] font-medium">
                      {method.title}
                      {!method.enabled && <span className="rounded bg-surface-2 px-1.5 py-0.5 text-[9.5px] font-normal text-faint">{t('Soon', 'শীঘ্রই')}</span>}
                    </span>
                    <span className="block text-[11px] text-muted">{method.body}</span>
                  </span>
                </label>
              ))}
            </div>
          </section>

          <div className="flex items-start gap-2.5 rounded-[14px] border border-accent/25 bg-accent-soft/60 p-4">
            <Info className="mt-0.5 size-4 shrink-0 text-accent" strokeWidth={1.8} />
            <p className="text-[11.5px] leading-relaxed text-accent-ink">
              {t(
                'This storefront is a preview. Order saving and online payments connect with Supabase in a later release — no payment will be taken and no order is placed today.',
                'এটি একটি প্রিভিউ স্টোরফ্রন্ট। অর্ডার সংরক্ষণ ও অনলাইন পেমেন্ট পরবর্তী রিলিজে Supabase-এর সঙ্গে যুক্ত হবে — আজ কোনো পেমেন্ট নেওয়া হবে না বা অর্ডার তৈরি হবে না।',
              )}
            </p>
          </div>

          {submitted && (
            <div className="rounded-[14px] border border-line-strong bg-surface p-4">
              <p className="flex items-center gap-2 text-[13px] font-medium">
                <Check className="size-4 text-positive" />
                {t('Your details look complete.', 'আপনার তথ্যগুলো সম্পূর্ণ।')}
              </p>
              <p className="mt-1.5 text-[11.5px] leading-relaxed text-muted">
                {t(
                  'Nothing was submitted. Order creation and payment will be enabled when the Supabase schema and gateway are connected.',
                  'কিছুই সাবমিট হয়নি। Supabase স্কিমা ও গেটওয়ে সংযুক্ত হলে অর্ডার তৈরি ও পেমেন্ট চালু হবে।',
                )}
              </p>
            </div>
          )}

          <Button type="submit" size="lg" className="w-full">
            {t('Review and place order', 'যাচাই করে অর্ডার করুন')}
          </Button>
          <p className="-mt-1 text-center text-[10.5px] text-faint">{t('Preview checkout · no payment is processed', 'প্রিভিউ চেকআউট · কোনো পেমেন্ট প্রসেস হয় না')}</p>
        </form>

        <aside className="lg:sticky lg:top-[132px] lg:self-start">
          <div className="rounded-[18px] border border-line bg-surface p-5">
            <div className="flex items-center justify-between">
              <h2 className="text-[14px] font-semibold">{t('Order summary', 'অর্ডার সারসংক্ষেপ')}</h2>
              <span className="text-[11px] text-faint">{store.count === 1 ? t('1 item', '১টি পণ্য') : t('{n} items', '{n}টি পণ্য', { n: number(store.count) })}</span>
            </div>

            <ul className="mt-3 max-h-[300px] divide-y divide-line overflow-y-auto pr-1">
              {store.items.map((item) => (
                <li key={`${item.slug}-${item.option ?? ''}`} className="flex items-center gap-3 py-2.5">
                  <span className="image-frame relative size-12 shrink-0 rounded-[9px]">
                    <img src={item.product.image} alt="" className="size-full object-cover" />
                    <span className="round absolute -right-1 -top-1 grid min-w-4 place-items-center rounded-full bg-fg px-1 text-[9px] font-semibold tabular-nums text-bg">{number(item.quantity)}</span>
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="line-clamp-2 text-[11.5px] font-medium leading-snug">{loc(item.product.name, lang)}</span>
                    <span className="mt-0.5 block truncate text-[10px] text-faint">
                      {sellerById(item.product.seller) ? loc(sellerById(item.product.seller)!.name, lang) : ''}
                      {item.option ? ` · ${item.option}` : ''}
                    </span>
                  </span>
                  <span className="shrink-0 text-[11.5px] font-medium tabular-nums">{money(item.product.price * item.quantity)}</span>
                </li>
              ))}
            </ul>

            <p className="mt-2 rounded-[8px] bg-surface-3/70 px-2.5 py-1.5 text-[10.5px] text-muted">
              {sellers.length === 1
                ? t('1 store in this order — packed and tracked by Bazario.', 'এই অর্ডারে ১টি স্টোর — প্যাকিং ও ট্র্যাকিং Bazario-র।')
                : t('{n} stores in this order — each packed separately, tracked together.', 'এই অর্ডারে {n}টি স্টোর — আলাদা প্যাকিং, একসাথে ট্র্যাকিং।', { n: number(sellers.length) })}
            </p>

            <dl className="mt-3 flex flex-col gap-2 border-t border-line pt-3 text-[12.5px]">
              <div className="flex justify-between">
                <dt className="text-muted">{t('Subtotal', 'সাবটোটাল')}</dt>
                <dd className="tabular-nums">{money(store.subtotal)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-muted">{t('Delivery', 'ডেলিভারি')}</dt>
                <dd className="tabular-nums">{delivery === 0 ? <span className="text-positive">{t('Free', 'ফ্রি')}</span> : money(delivery)}</dd>
              </div>
              {delivery > 0 && (
                <p className="text-[10.5px] text-faint">
                  {t('Add {amount} more for free delivery.', 'আর {amount} যোগ করলে ফ্রি ডেলিভারি।', { amount: money(Math.max(0, FREE_SHIPPING_AT - store.subtotal)) })}
                </p>
              )}
              <div className="flex justify-between border-t border-line pt-2.5 text-[15px] font-semibold">
                <dt>{t('Total', 'সর্বমোট')}</dt>
                <dd className="tabular-nums">{money(total)}</dd>
              </div>
            </dl>

            <div className="mt-4 flex flex-wrap gap-x-4 gap-y-1.5 text-[10.5px] text-muted">
              <span className="flex items-center gap-1">
                <ShieldCheck className="size-3 text-positive" /> {t('Buyer protection', 'ক্রেতা সুরক্ষা')}
              </span>
              <span className="flex items-center gap-1">
                <BadgeCheck className="size-3 text-positive" /> {t('Verified sellers', 'ভেরিফায়েড বিক্রেতা')}
              </span>
              <span className="flex items-center gap-1">
                <Truck className="size-3 text-positive" /> {t('Tracked delivery', 'ট্র্যাকড ডেলিভারি')}
              </span>
            </div>
          </div>
        </aside>
      </div>
    </Container>
  )
}
