import { AnimatePresence, motion } from 'motion/react'
import { ArrowRight, ShoppingBag, Store, Truck, X } from 'lucide-react'
import { useEffect } from 'react'
import { Link, useNavigate } from 'react-router'

import { FREE_SHIPPING_AT, loc, sellerById } from '../../data/marketplace'
import { useI18n } from '../lib/i18n'
import { useStore } from '../lib/store'
import { Button } from './ui'

export function CartDrawer() {
  const store = useStore()
  const { lang, t, money, number } = useI18n()
  const navigate = useNavigate()

  useEffect(() => {
    if (!store.open) return
    const onKey = (event: KeyboardEvent) => event.key === 'Escape' && store.setOpen(false)
    document.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
    }
  }, [store.open, store])

  const remaining = Math.max(0, FREE_SHIPPING_AT - store.subtotal)
  const progress = Math.min(1, store.subtotal / FREE_SHIPPING_AT)
  const sellers = new Set(store.items.map((item) => item.product.seller)).size

  return (
    <AnimatePresence>
      {store.open && (
        <motion.div
          className="fixed inset-0 z-50 bg-ink/35 backdrop-blur-[2px]"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          onMouseDown={(event) => event.target === event.currentTarget && store.setOpen(false)}
        >
          <motion.aside
            role="dialog"
            aria-modal="true"
            aria-label={t('Your cart', 'আপনার কার্ট')}
            initial={{ x: 44, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: 44, opacity: 0 }}
            transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
            className="absolute inset-y-0 right-0 flex w-full max-w-[440px] flex-col bg-bg shadow-drawer"
          >
            <header className="flex h-[68px] items-center justify-between border-b border-line px-5">
              <h2 className="flex items-baseline gap-2 font-display text-[26px]">
                {t('Your cart', 'আপনার কার্ট')}
                {store.count > 0 && (
                  <span className="text-[13px] text-muted">
                    {store.count === 1 ? t('1 item', '১টি পণ্য') : t('{n} items', '{n}টি পণ্য', { n: number(store.count) })}
                  </span>
                )}
              </h2>
              <button type="button" aria-label={t('Close', 'বন্ধ করুন')} onClick={() => store.setOpen(false)} className="grid size-10 place-items-center rounded-full transition-colors hover:bg-surface-2">
                <X className="size-5" />
              </button>
            </header>

            {store.items.length === 0 ? (
              <div className="flex flex-1 flex-col items-center justify-center px-8 text-center">
                <span className="grid size-16 place-items-center rounded-full bg-surface-2">
                  <ShoppingBag className="size-7 text-faint" strokeWidth={1.4} />
                </span>
                <p className="font-display mt-5 text-[28px]">{t('Your cart is empty', 'কার্ট এখনো খালি')}</p>
                <p className="mt-1.5 max-w-[240px] text-[13.5px] leading-relaxed text-muted">
                  {t('Thousands of products from verified sellers, all in one place.', 'ভেরিফায়েড বিক্রেতাদের হাজারো পণ্য, সব এক জায়গায়।')}
                </p>
                <Button
                  className="mt-6"
                  onClick={() => {
                    store.setOpen(false)
                    navigate('/shop')
                  }}
                >
                  {t('Start shopping', 'কেনাকাটা শুরু করুন')}
                  <ArrowRight />
                </Button>
              </div>
            ) : (
              <>
                <div className="border-b border-line px-5 py-3.5">
                  <div className="flex items-center justify-between text-[12px]">
                    <span className="flex items-center gap-1.5 text-muted">
                      <Truck className="size-3.5" strokeWidth={1.8} />
                      {remaining > 0 ? t('{amount} away from free delivery', 'ফ্রি ডেলিভারি থেকে {amount} বাকি', { amount: money(remaining) }) : t('Free delivery unlocked', 'ফ্রি ডেলিভারি আনলক হয়েছে')}
                    </span>
                    <span className="flex items-center gap-1 text-faint">
                      <Store className="size-3" />
                      {sellers === 1 ? t('1 store', '১টি স্টোর') : t('{n} stores', '{n}টি স্টোর', { n: number(sellers) })}
                    </span>
                  </div>
                  <div className="mt-2 h-1.5 overflow-hidden rounded-[3px] bg-surface-2">
                    <motion.div className="h-full rounded-[3px] bg-accent" initial={false} animate={{ width: `${progress * 100}%` }} transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }} />
                  </div>
                </div>

                <ul className="flex-1 divide-y divide-line overflow-y-auto px-5">
                  <AnimatePresence initial={false}>
                    {store.items.map((item) => {
                      const seller = sellerById(item.product.seller)
                      return (
                        <motion.li
                          key={`${item.slug}-${item.option ?? ''}`}
                          layout
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: 'auto' }}
                          exit={{ opacity: 0, height: 0 }}
                          className="overflow-hidden"
                        >
                          <div className="flex gap-3.5 py-4">
                            <Link to={`/product/${item.slug}`} onClick={() => store.setOpen(false)} className="image-frame size-[80px] shrink-0 rounded-[13px]">
                              <img src={item.product.image} alt="" className="size-full object-cover" />
                            </Link>
                            <div className="flex min-w-0 flex-1 flex-col">
                              <div className="flex items-start justify-between gap-3">
                                <div className="min-w-0">
                                  <Link to={`/product/${item.slug}`} onClick={() => store.setOpen(false)} className="line-clamp-2 text-[13.5px] font-medium leading-snug">
                                    {loc(item.product.name, lang)}
                                  </Link>
                                  <p className="mt-0.5 text-[11px] text-faint">
                                    {seller ? loc(seller.name, lang) : ''}
                                    {item.option ? ` · ${item.option}` : ''}
                                  </p>
                                </div>
                                <p className="shrink-0 text-[13.5px] font-medium tabular-nums">{money(item.product.price * item.quantity)}</p>
                              </div>
                              <div className="mt-auto flex items-center justify-between pt-2">
                                <div className="grid h-8 grid-cols-[30px_28px_30px] items-center rounded-[9px] border border-line-strong text-[12.5px]">
                                  <button type="button" aria-label={t('Decrease', 'কমান')} onClick={() => store.setQuantity(item.slug, item.option, item.quantity - 1)} className="h-full text-muted hover:text-fg">
                                    −
                                  </button>
                                  <span className="text-center tabular-nums">{number(item.quantity)}</span>
                                  <button type="button" aria-label={t('Increase', 'বাড়ান')} onClick={() => store.setQuantity(item.slug, item.option, item.quantity + 1)} className="h-full text-muted hover:text-fg">
                                    +
                                  </button>
                                </div>
                                <button type="button" onClick={() => store.remove(item.slug, item.option)} className="text-[11.5px] text-muted underline-offset-4 hover:text-accent hover:underline">
                                  {t('Remove', 'সরান')}
                                </button>
                              </div>
                            </div>
                          </div>
                        </motion.li>
                      )
                    })}
                  </AnimatePresence>
                </ul>

                <footer className="border-t border-line px-5 py-4">
                  <div className="flex items-center justify-between text-[15px]">
                    <span className="text-muted">{t('Subtotal', 'সাবটোটাল')}</span>
                    <span className="font-semibold tabular-nums">{money(store.subtotal)}</span>
                  </div>
                  <p className="mt-1 text-[11.5px] text-faint">{t('Delivery calculated at checkout. Cash on delivery available.', 'ডেলিভারি চার্জ চেকআউটে যুক্ত হবে। ক্যাশ অন ডেলিভারি চালু।')}</p>
                  <Button
                    size="lg"
                    className="mt-3.5 w-full"
                    onClick={() => {
                      store.setOpen(false)
                      navigate('/checkout')
                    }}
                  >
                    {t('Proceed to checkout', 'চেকআউটে যান')}
                    <ArrowRight />
                  </Button>
                  <button type="button" onClick={() => store.setOpen(false)} className="mt-2 h-9 w-full text-[12.5px] text-muted transition-colors hover:text-fg">
                    {t('Continue shopping', 'কেনাকাটা চালিয়ে যান')}
                  </button>
                </footer>
              </>
            )}
          </motion.aside>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
