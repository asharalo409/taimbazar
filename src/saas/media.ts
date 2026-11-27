// Local-first media storage and policy helpers.
//
// Image blobs live in IndexedDB so the preview can keep working with large
// files without exhausting localStorage. Metadata, permissions and usage stay
// in the SaaS state. The Supabase migration in
// supabase/migrations/20261127090000_media_content.sql mirrors the same rules
// for production Storage and Postgres.

import {
  activePlan,
  type MediaAsset,
  type MediaKind,
  type MediaRole,
  type MediaStatus,
  type Role,
  type SaasState,
} from './engine'

const DB_NAME = 'bazario-media-v1'
const BLOB_STORE = 'blobs'
const memoryBlobs = new Map<string, Blob>()
const urlCache = new Map<string, string>()

export const MEDIA_REF_PREFIX = 'media:'
export const MAX_IMAGE_BYTES = 8 * 1024 * 1024
export const MAX_VIDEO_EMBEDS = 24
export const ADMIN_STORAGE_MB = 20 * 1024
export const SELLER_FALLBACK_MB = 500
export const RESELLER_FALLBACK_MB = 100

export const ACCEPTED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif']

export const mediaKindLabels: Record<MediaKind, string> = {
  product_image: 'Product image',
  store_logo: 'Store logo',
  cover: 'Cover photo',
  banner: 'Promotional banner',
  marketing: 'Marketing image',
  gallery: 'Gallery image',
  content: 'Content image',
}

export const mediaRoleLabels: Record<MediaRole, string> = {
  admin: 'Platform',
  seller: 'Seller',
  reseller: 'Reseller',
}

export function mediaRef(assetId: string): string {
  return `${MEDIA_REF_PREFIX}${assetId}`
}

export function mediaIdFromRef(value: string | undefined): string | null {
  if (!value?.startsWith(MEDIA_REF_PREFIX)) return null
  return value.slice(MEDIA_REF_PREFIX.length) || null
}

export function assetRefs(value: string | undefined): string[] {
  if (!value) return []
  return value.split(',').map((part) => part.trim()).filter(Boolean)
}

export function joinAssetRefs(values: string[]): string {
  return values.join(',')
}

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B'
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(bytes < 10 * 1024 * 1024 ? 1 : 0)} MB`
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(1)} GB`
}

export function mediaQuotaBytes(state: SaasState, userId: string, role: Role): number {
  if (role === 'super_admin' || role === 'admin' || role === 'staff') {
    return (state.settings.adminMediaStorageMb || ADMIN_STORAGE_MB) * 1024 * 1024
  }
  const plan = activePlan(state, userId)
  if (plan) return plan.storageMb * 1024 * 1024
  const fallback = role === 'seller' ? SELLER_FALLBACK_MB : role === 'reseller' ? RESELLER_FALLBACK_MB : 0
  return fallback * 1024 * 1024
}

export function mediaUsedBytes(state: SaasState, userId: string): number {
  return state.mediaAssets
    .filter((asset) => asset.ownerUserId === userId)
    .reduce((total, asset) => total + asset.sizeBytes, 0)
}

export function mediaStorageSummary(state: SaasState, userId: string, role: Role) {
  const used = mediaUsedBytes(state, userId)
  const quota = mediaQuotaBytes(state, userId, role)
  return {
    used,
    quota,
    remaining: Math.max(0, quota - used),
    percent: quota === 0 ? 100 : Math.min(100, Math.round((used / quota) * 100)),
  }
}

export function canUseAsset(asset: MediaAsset, userId: string, role: Role): boolean {
  if (role === 'super_admin' || role === 'admin' || role === 'staff') return true
  if (asset.ownerUserId === userId) return asset.status !== 'disabled'
  return asset.scope === 'central' && asset.status === 'approved' && asset.permissions.reuse
}

export function canDownloadAsset(asset: MediaAsset, userId: string, role: Role): boolean {
  if (asset.ownerUserId === userId) return true
  return canUseAsset(asset, userId, role) && asset.permissions.download
}

export function canShareAsset(asset: MediaAsset, userId: string, role: Role): boolean {
  if (asset.ownerUserId === userId) return true
  return canUseAsset(asset, userId, role) && asset.permissions.share
}

export function assetStatusLabel(asset: MediaAsset): string {
  if (asset.scope === 'central' && asset.status === 'approved') return 'published'
  return asset.status
}

export function statusToneForMedia(status: MediaStatus): 'neutral' | 'good' | 'warn' | 'bad' | 'info' {
  if (status === 'approved') return 'good'
  if (status === 'pending') return 'warn'
  if (status === 'rejected' || status === 'disabled') return 'bad'
  if (status === 'draft') return 'info'
  return 'neutral'
}

export function validateImageFile(file: File, maxBytes = MAX_IMAGE_BYTES): string | null {
  if (!ACCEPTED_IMAGE_TYPES.includes(file.type)) return 'Use a JPEG, PNG, WebP or GIF image. SVG uploads are blocked.'
  if (file.size > maxBytes) return `That file is ${formatBytes(file.size)}. The limit is ${formatBytes(maxBytes)} per image.`
  if (file.size === 0) return 'That file is empty.'
  return null
}

export function readImageFile(file: File, onProgress?: (percent: number, phase: string) => void): Promise<{
  dataUrl: string
  width: number
  height: number
}> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onprogress = (event) => {
      if (event.lengthComputable) onProgress?.(Math.round((event.loaded / event.total) * 55), 'Reading file')
    }
    reader.onerror = () => reject(new Error('The browser could not read that file.'))
    reader.onload = () => {
      const dataUrl = typeof reader.result === 'string' ? reader.result : ''
      if (!dataUrl) {
        reject(new Error('The browser could not read that image.'))
        return
      }
      const image = new Image()
      image.onload = () => {
        onProgress?.(65, 'Preparing crop')
        resolve({ dataUrl, width: image.naturalWidth, height: image.naturalHeight })
      }
      image.onerror = () => reject(new Error('That image could not be previewed.'))
      image.src = dataUrl
    }
    reader.readAsDataURL(file)
  })
}

export function imageDimensions(file: File): Promise<{ width: number; height: number }> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file)
    const image = new Image()
    image.onload = () => {
      const dimensions = { width: image.naturalWidth, height: image.naturalHeight }
      URL.revokeObjectURL(url)
      resolve(dimensions)
    }
    image.onerror = () => {
      URL.revokeObjectURL(url)
      reject(new Error('That image could not be read. Try another JPEG, PNG or WebP file.'))
    }
    image.src = url
  })
}

export type CropAspect = 'original' | 'square' | 'landscape' | 'portrait' | 'wide'

export interface ImageEditOptions {
  aspect: CropAspect
  zoom: number
  offsetX: number
  offsetY: number
  maxWidth: number
  quality: number
}

export const defaultImageEdit: ImageEditOptions = {
  aspect: 'original', zoom: 1, offsetX: 0, offsetY: 0, maxWidth: 1600, quality: 0.86,
}

const ASPECT_VALUES: Record<Exclude<CropAspect, 'original'>, number> = {
  square: 1,
  landscape: 4 / 3,
  portrait: 4 / 5,
  wide: 16 / 9,
}

function canvasToBlob(canvas: HTMLCanvasElement, type: string, quality: number): Promise<Blob | null> {
  return new Promise((resolve) => canvas.toBlob(resolve, type, quality))
}

export async function renderEditedImage(file: File, options: ImageEditOptions): Promise<{
  blob: Blob
  width: number
  height: number
  mimeType: string
}> {
  const dimensions = await imageDimensions(file)
  const source = await createImageBitmap(file)
  const targetAspect = options.aspect === 'original'
    ? dimensions.width / dimensions.height
    : ASPECT_VALUES[options.aspect]
  const sourceAspect = dimensions.width / dimensions.height

  // Start with the largest centre crop that fills the output aspect, then zoom in.
  let cropWidth = dimensions.width
  let cropHeight = dimensions.height
  if (sourceAspect > targetAspect) cropWidth = dimensions.height * targetAspect
  else cropHeight = dimensions.width / targetAspect
  const zoom = Math.min(3, Math.max(1, options.zoom))
  cropWidth /= zoom
  cropHeight /= zoom

  const maxShiftX = Math.max(0, (dimensions.width - cropWidth) / 2)
  const maxShiftY = Math.max(0, (dimensions.height - cropHeight) / 2)
  const shiftX = Math.min(1, Math.max(-1, options.offsetX)) * maxShiftX
  const shiftY = Math.min(1, Math.max(-1, options.offsetY)) * maxShiftY
  const sourceX = (dimensions.width - cropWidth) / 2 + shiftX
  const sourceY = (dimensions.height - cropHeight) / 2 + shiftY

  const outputWidth = Math.max(160, Math.min(2400, Math.round(options.maxWidth)))
  const outputHeight = Math.max(160, Math.round(outputWidth / targetAspect))
  const canvas = document.createElement('canvas')
  canvas.width = outputWidth
  canvas.height = outputHeight
  const context = canvas.getContext('2d')
  if (!context) throw new Error('The browser could not prepare this image.')
  context.imageSmoothingEnabled = true
  context.imageSmoothingQuality = 'high'
  context.drawImage(source, sourceX, sourceY, cropWidth, cropHeight, 0, 0, outputWidth, outputHeight)
  source.close()

  let blob = await canvasToBlob(canvas, 'image/webp', options.quality)
  let mimeType = 'image/webp'
  if (!blob || blob.type !== 'image/webp') {
    blob = await canvasToBlob(canvas, 'image/jpeg', options.quality)
    mimeType = 'image/jpeg'
  }
  if (!blob) throw new Error('The browser could not compress this image.')
  return { blob, width: outputWidth, height: outputHeight, mimeType }
}

export function createStorageKey(userId: string, mimeType: string): string {
  const extension = mimeType === 'image/png' ? 'png' : mimeType === 'image/webp' ? 'webp' : mimeType === 'image/gif' ? 'gif' : 'jpg'
  return `${userId}/${Date.now()}-${Math.random().toString(36).slice(2, 10)}.${extension}`
}

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('Browser storage is unavailable.'))
      return
    }
    const request = indexedDB.open(DB_NAME, 1)
    request.onupgradeneeded = () => {
      const db = request.result
      if (!db.objectStoreNames.contains(BLOB_STORE)) db.createObjectStore(BLOB_STORE)
    }
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error ?? new Error('Could not open browser media storage.'))
  })
}

export async function putMediaBlob(storageKey: string, blob: Blob): Promise<void> {
  try {
    const db = await openDatabase()
    await new Promise<void>((resolve, reject) => {
      const transaction = db.transaction(BLOB_STORE, 'readwrite')
      transaction.objectStore(BLOB_STORE).put(blob, storageKey)
      transaction.oncomplete = () => resolve()
      transaction.onerror = () => reject(transaction.error ?? new Error('Could not save the image.'))
    })
    db.close()
  } catch {
    // Keep the preview usable in locked-down browsers; the blob lasts until reload.
    memoryBlobs.set(storageKey, blob)
  }
}

export async function getMediaBlob(storageKey: string): Promise<Blob | null> {
  if (memoryBlobs.has(storageKey)) return memoryBlobs.get(storageKey) ?? null
  try {
    const db = await openDatabase()
    const blob = await new Promise<Blob | null>((resolve, reject) => {
      const transaction = db.transaction(BLOB_STORE, 'readonly')
      const request = transaction.objectStore(BLOB_STORE).get(storageKey)
      request.onsuccess = () => resolve(request.result instanceof Blob ? request.result : null)
      request.onerror = () => reject(request.error ?? new Error('Could not read the image.'))
    })
    db.close()
    return blob
  } catch {
    return null
  }
}

export async function deleteMediaBlob(storageKey: string): Promise<void> {
  memoryBlobs.delete(storageKey)
  const cached = urlCache.get(storageKey)
  if (cached) URL.revokeObjectURL(cached)
  urlCache.delete(storageKey)
  try {
    const db = await openDatabase()
    await new Promise<void>((resolve, reject) => {
      const transaction = db.transaction(BLOB_STORE, 'readwrite')
      transaction.objectStore(BLOB_STORE).delete(storageKey)
      transaction.oncomplete = () => resolve()
      transaction.onerror = () => reject(transaction.error ?? new Error('Could not delete the image.'))
    })
    db.close()
  } catch {
    /* bytes may already be gone */
  }
}

export async function resolveAssetUrl(asset: Pick<MediaAsset, 'url' | 'storageKey'>): Promise<string | undefined> {
  if (asset.url) return asset.url
  if (!asset.storageKey) return undefined
  const cached = urlCache.get(asset.storageKey)
  if (cached) return cached
  const blob = await getMediaBlob(asset.storageKey)
  if (!blob) return undefined
  const url = URL.createObjectURL(blob)
  urlCache.set(asset.storageKey, url)
  return url
}

export async function resolveMediaRef(value: string | undefined, state: SaasState): Promise<string | undefined> {
  if (!value) return undefined
  const id = mediaIdFromRef(value)
  if (!id) return value
  const asset = state.mediaAssets.find((item) => item.id === id)
  return asset ? resolveAssetUrl(asset) : undefined
}

export interface MediaReference {
  context: 'store' | 'product' | 'landing' | 'ad' | 'gallery'
  contextId: string
  label: string
}

export function mediaReferences(state: SaasState, assetId: string): MediaReference[] {
  const ref = mediaRef(assetId)
  const references: MediaReference[] = []
  const check = (value: string | undefined, label: string, context: MediaReference['context'], contextId: string) => {
    if (!value) return
    if (value === ref || assetRefs(value).includes(ref)) references.push({ context, contextId, label })
  }
  for (const store of state.stores) {
    check(store.logoUrl, `${store.name} logo`, 'store', store.id)
    check(store.cover, `${store.name} cover`, 'store', store.id)
    for (const block of store.blocks ?? []) {
      check(block.content.image, `${store.name} · ${block.type} block`, 'store', store.id)
      check(block.content.assetIds, `${store.name} · gallery`, 'store', store.id)
    }
  }
  for (const product of state.products) {
    check(product.image, `${product.name.en} primary image`, 'product', product.id)
    for (const image of product.images ?? []) check(image, `${product.name.en} gallery`, 'product', product.id)
  }
  for (const page of state.landingPages) {
    for (const block of page.blocks) {
      check(block.content.image, `${page.title} · ${block.type}`, 'landing', page.id)
      check(block.content.assetIds, `${page.title} · gallery`, 'landing', page.id)
    }
  }
  for (const ad of state.ads) check(ad.image, `${ad.title} campaign`, 'ad', ad.id)
  for (const gallery of state.mediaGalleries) {
    if (gallery.assetIds.includes(assetId)) references.push({ context: 'gallery', contextId: gallery.id, label: gallery.title })
  }
  const unique = new Map<string, MediaReference>()
  for (const reference of references) unique.set(`${reference.context}:${reference.contextId}:${reference.label}`, reference)
  return [...unique.values()]
}

export function unusedMediaAssets(state: SaasState, userId: string, role: Role): MediaAsset[] {
  return state.mediaAssets.filter((asset) => {
    if (asset.ownerUserId !== userId) return false
    if (asset.scope === 'central') return false
    if (role !== 'admin' && role !== 'super_admin' && role !== 'staff' && asset.status === 'approved') return false
    return mediaReferences(state, asset.id).length === 0
  })
}

export function youtubeEmbedUrl(videoId: string): string {
  return `https://www.youtube-nocookie.com/embed/${videoId}?rel=0&modestbranding=1&playsinline=1`
}

export function youtubeThumbnail(videoId: string): string {
  return `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`
}

export function nextMediaPosition(state: SaasState, storeId: string): number {
  const positions = state.storeMedia.filter((item) => item.storeId === storeId).map((item) => item.position)
  return positions.length ? Math.max(...positions) + 1 : 0
}

export function nextProductPosition(state: SaasState, productId: string): number {
  const positions = state.productMedia.filter((item) => item.productId === productId).map((item) => item.position)
  return positions.length ? Math.max(...positions) + 1 : 0
}
