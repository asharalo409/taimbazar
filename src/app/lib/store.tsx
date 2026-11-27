import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'

import { bySlug, suggestedResalePrice, type Product } from '../../data/marketplace'

export interface CartLine {
  slug: string
  option?: string
  quantity: number
}

export interface ResellEntry {
  slug: string
  price: number
}

interface StoreState {
  // Cart
  lines: CartLine[]
  items: (CartLine & { product: Product })[]
  count: number
  subtotal: number
  open: boolean
  add: (product: Product, option?: string, quantity?: number, options?: { open?: boolean }) => void
  setQuantity: (slug: string, option: string | undefined, quantity: number) => void
  remove: (slug: string, option?: string) => void
  clear: () => void
  setOpen: (open: boolean) => void
  // Wishlist
  wishlist: string[]
  wished: (slug: string) => boolean
  toggleWish: (slug: string) => void
  // Reseller studio
  resell: ResellEntry[]
  reselling: (slug: string) => boolean
  addResell: (product: Product, price?: number) => void
  updateResell: (slug: string, price: number) => void
  removeResell: (slug: string) => void
}

const StoreContext = createContext<StoreState | null>(null)
const CART_KEY = 'bazario-cart-v1'
const WISH_KEY = 'bazario-wishlist-v1'
const RESELL_KEY = 'bazario-resell-v1'

function read<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key)
    if (!raw) return fallback
    return JSON.parse(raw) as T
  } catch {
    return fallback
  }
}

function persist(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {
    /* storage is optional */
  }
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const [lines, setLines] = useState<CartLine[]>(() => read<CartLine[]>(CART_KEY, []).filter((line) => bySlug(line.slug)))
  const [wishlist, setWishlist] = useState<string[]>(() => read<string[]>(WISH_KEY, []).filter((slug) => bySlug(slug)))
  const [resell, setResell] = useState<ResellEntry[]>(() => read<ResellEntry[]>(RESELL_KEY, []).filter((entry) => bySlug(entry.slug)))
  const [open, setOpen] = useState(false)

  useEffect(() => persist(CART_KEY, lines), [lines])
  useEffect(() => persist(WISH_KEY, wishlist), [wishlist])
  useEffect(() => persist(RESELL_KEY, resell), [resell])

  const same = (line: CartLine, slug: string, option?: string) => line.slug === slug && (line.option ?? '') === (option ?? '')

  const add = useCallback((product: Product, option?: string, quantity = 1, options?: { open?: boolean }) => {
    setLines((prev) => {
      const existing = prev.find((line) => same(line, product.slug, option))
      if (existing) return prev.map((line) => (line === existing ? { ...line, quantity: Math.min(99, line.quantity + quantity) } : line))
      return [...prev, { slug: product.slug, option, quantity }]
    })
    if (options?.open !== false) setOpen(true)
  }, [])

  const setQuantity = useCallback((slug: string, option: string | undefined, quantity: number) => {
    setLines((prev) =>
      quantity <= 0 ? prev.filter((line) => !same(line, slug, option)) : prev.map((line) => (same(line, slug, option) ? { ...line, quantity } : line)),
    )
  }, [])

  const remove = useCallback((slug: string, option?: string) => setLines((prev) => prev.filter((line) => !same(line, slug, option))), [])
  const clear = useCallback(() => setLines([]), [])

  const toggleWish = useCallback((slug: string) => {
    setWishlist((prev) => (prev.includes(slug) ? prev.filter((s) => s !== slug) : [...prev, slug]))
  }, [])

  const addResell = useCallback((product: Product, price?: number) => {
    const nextPrice = price && price > product.price ? Math.round(price) : suggestedResalePrice(product)
    setResell((prev) => {
      const existing = prev.find((entry) => entry.slug === product.slug)
      if (existing) return prev.map((entry) => (entry.slug === product.slug ? { ...entry, price: nextPrice } : entry))
      return [...prev, { slug: product.slug, price: nextPrice }]
    })
  }, [])

  const updateResell = useCallback((slug: string, price: number) => {
    const product = bySlug(slug)
    if (!product) return
    const floor = product.price + 1
    setResell((prev) => prev.map((entry) => (entry.slug === slug ? { ...entry, price: Math.max(floor, Math.round(price)) } : entry)))
  }, [])

  const removeResell = useCallback((slug: string) => setResell((prev) => prev.filter((entry) => entry.slug !== slug)), [])

  const value = useMemo<StoreState>(() => {
    const items = lines.flatMap((line) => {
      const product = bySlug(line.slug)
      return product ? [{ ...line, product }] : []
    })
    return {
      lines,
      items,
      count: items.reduce((total, item) => total + item.quantity, 0),
      subtotal: items.reduce((total, item) => total + item.quantity * item.product.price, 0),
      open,
      add,
      setQuantity,
      remove,
      clear,
      setOpen,
      wishlist,
      wished: (slug: string) => wishlist.includes(slug),
      toggleWish,
      resell,
      reselling: (slug: string) => resell.some((entry) => entry.slug === slug),
      addResell,
      updateResell,
      removeResell,
    }
  }, [lines, open, add, setQuantity, remove, clear, wishlist, toggleWish, resell, addResell, updateResell, removeResell])

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>
}

export function useStore(): StoreState {
  const ctx = useContext(StoreContext)
  if (!ctx) throw new Error('useStore outside StoreProvider')
  return ctx
}
