import {
  ArrowDown, ArrowUp, Check, Download, Film, GripVertical, Image as ImageIcon,
  Link2, Pencil, Plus, Search, Share2, Trash2, Upload,
} from 'lucide-react'
import { useEffect, useRef, useState } from 'react'

import { useMySeller, useMyStore, useSaas } from './context'
import {
  uid, youtubeId, type LandingBlock, type MediaAsset, type MediaGallery, type MediaKind,
  type Role, type Store,
} from './engine'
import {
  canDownloadAsset, canShareAsset, canUseAsset, createStorageKey, deleteMediaBlob,
  formatBytes, joinAssetRefs, mediaKindLabels, mediaQuotaBytes,
  mediaRef, mediaRoleLabels, mediaStorageSummary, mediaUsedBytes, readImageFile,
  renderEditedImage, resolveAssetUrl, statusToneForMedia, unusedMediaAssets,
  validateImageFile, type CropAspect, type ImageEditOptions,
} from './media'
import { MediaImage, YouTubeEmbed } from './MediaImage'
import {
  Badge, Button, Empty, Field, Modal, Panel, SelectField, Stat, Table, TextArea, Toggle,
} from './ui'

type ManagerRole = 'admin' | 'seller' | 'reseller'
type MediaTab = 'library' | 'galleries' | 'videos' | 'review' | 'usage'

const kindOptions = (Object.keys(mediaKindLabels) as MediaKind[]).map((kind) => ({ value: kind, label: mediaKindLabels[kind] }))

function defaultAspect(kind: MediaKind): CropAspect {
  if (kind === 'store_logo') return 'square'
  if (kind === 'cover' || kind === 'banner') return 'wide'
  if (kind === 'product_image') return 'portrait'
  return 'original'
}

export function MediaManager({ role }: { role: ManagerRole }) {
  const { state, session, actions } = useSaas()
  const store = useMyStore()
  const seller = useMySeller()
  const [tab, setTab] = useState<MediaTab>('library')
  const [uploadOpen, setUploadOpen] = useState(false)
  const [editing, setEditing] = useState<MediaAsset | null>(null)
  const [preview, setPreview] = useState<MediaAsset | null>(null)
  const [useAsset, setUseAsset] = useState<MediaAsset | null>(null)
  const [query, setQuery] = useState('')
  const [kind, setKind] = useState('all')
  const [message, setMessage] = useState('')
  const isPlatform = role === 'admin'
  const summary = mediaStorageSummary(state, session.userId, session.role)
  const visible = state.mediaAssets.filter((asset) => isPlatform || asset.ownerUserId === session.userId || canUseAsset(asset, session.userId, session.role))
  const filtered = visible.filter((asset) => {
    if (kind !== 'all' && asset.kind !== kind) return false
    const text = `${asset.title} ${asset.description} ${asset.alt}`.toLowerCase()
    return !query.trim() || text.includes(query.trim().toLowerCase())
  })
  const central = filtered.filter((asset) => asset.scope === 'central')
  const personal = filtered.filter((asset) => asset.scope === 'personal')
  const pending = state.mediaAssets.filter((asset) => asset.scope === 'personal' && asset.status === 'pending')
  const myGalleries = state.mediaGalleries.filter((gallery) => isPlatform || gallery.ownerUserId === session.userId)
  const myVideos = state.youtubeEmbeds.filter((embed) => isPlatform || embed.ownerUserId === session.userId)
  const usage = state.mediaUsage.filter((entry) => isPlatform || entry.userId === session.userId)
  const unused = unusedMediaAssets(state, session.userId, session.role)

  useEffect(() => {
    if (!message) return
    const handle = window.setTimeout(() => setMessage(''), 2500)
    return () => window.clearTimeout(handle)
  }, [message])

  const flash = (text: string) => setMessage(text)
  const tabs: { key: MediaTab; label: string; count?: number }[] = [
    { key: 'library', label: 'Media library', count: visible.length },
    { key: 'galleries', label: 'Galleries', count: myGalleries.length },
    { key: 'videos', label: 'YouTube videos', count: myVideos.length },
    ...(isPlatform ? [{ key: 'review' as const, label: 'Review queue', count: pending.length }] : []),
    { key: 'usage', label: 'Storage & usage' },
  ]

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        <Stat label="Storage used" value={`${formatBytes(summary.used)} / ${formatBytes(summary.quota)}`} note={`${summary.percent}% of your plan`} />
        <Stat label="Assets" value={visible.length} note={`${central.length} central · ${personal.length} personal`} />
        <Stat label="Galleries" value={myGalleries.length} note="Reusable image sets" />
        <Stat label="Video embeds" value={myVideos.length} note="YouTube, never rehosted" />
      </div>

      <div className="card-surface overflow-hidden">
        <div className="border-b border-line px-3 py-2 sm:px-4">
          <div className="flex gap-1 overflow-x-auto scrollbar-none">
            {tabs.map((item) => (
              <button
                key={item.key}
                type="button"
                onClick={() => setTab(item.key)}
                className={`flex h-8 shrink-0 items-center gap-1.5 rounded-[8px] px-2.5 text-[11.5px] transition-colors ${tab === item.key ? 'bg-fg text-bg' : 'text-muted hover:bg-surface-2'}`}
              >
                {item.label}
                {item.count != null && <span className={`rounded-full px-1.5 py-0.5 text-[9px] ${tab === item.key ? 'bg-white/15' : 'bg-surface-2'}`}>{item.count}</span>}
              </button>
            ))}
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2 border-b border-line px-3 py-2.5 sm:px-4">
          <div className="relative min-w-[180px] flex-1">
            <Search className="absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-faint" />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search title, description or alt text"
              className="field h-9 pl-8 text-[12px]"
            />
          </div>
          {tab === 'library' && (
            <select value={kind} onChange={(event) => setKind(event.target.value)} className="h-9 rounded-[8px] border border-line-strong bg-surface px-2 text-[11.5px]">
              <option value="all">All types</option>
              {kindOptions.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
            </select>
          )}
          <Button size="sm" onClick={() => setUploadOpen(true)}><Upload className="size-3.5" /> Upload media</Button>
        </div>

        <div className="p-3 sm:p-4">
          {tab === 'library' && (
            <div className="space-y-5">
              {personal.length > 0 && (
                <section>
                  <SectionTitle title={isPlatform ? 'Personal and tenant uploads' : 'Your media'} body="Private to your account. Approvals and storage quotas are enforced per tenant." />
                  <div className="mt-2 grid gap-2.5 sm:grid-cols-2 xl:grid-cols-3">
                    {personal.map((asset) => (
                      <AssetCard
                        key={asset.id} asset={asset} isPlatform={isPlatform}
                        onPreview={() => { setPreview(asset); if (canUseAsset(asset, session.userId, session.role)) actions.trackMediaUse(asset.id, 'view', 'library') }}
                        onEdit={() => setEditing(asset)}
                        onUse={() => setUseAsset(asset)}
                        onDelete={() => {
                          if (!window.confirm(`Delete “${asset.title}”? This cannot be undone.`)) return
                          try { actions.deleteMedia(asset.id); if (asset.storageKey) void deleteMediaBlob(asset.storageKey); flash('Media deleted.') }
                          catch (error) { flash(error instanceof Error ? error.message : 'Could not delete media.') }
                        }}
                        onDownload={() => void downloadAsset(asset, session.userId, session.role, actions)}
                        onShare={() => void shareAsset(asset, session.userId, session.role, actions, flash)}
                      />
                    ))}
                  </div>
                </section>
              )}
              {central.length > 0 && (
                <section>
                  <SectionTitle title="Central marketplace library" body="Published by Bazario. Reuse, editing, download and sharing follow each asset's permissions." />
                  <div className="mt-2 grid gap-2.5 sm:grid-cols-2 xl:grid-cols-3">
                    {central.map((asset) => (
                      <AssetCard
                        key={asset.id} asset={asset} isPlatform={isPlatform}
                        onPreview={() => { setPreview(asset); actions.trackMediaUse(asset.id, 'view', 'library') }}
                        onEdit={() => setEditing(asset)}
                        onUse={() => setUseAsset(asset)}
                        onDelete={() => {
                          if (!window.confirm(`Delete central asset “${asset.title}”?`)) return
                          try { actions.deleteMedia(asset.id); if (asset.storageKey) void deleteMediaBlob(asset.storageKey); flash('Media deleted.') }
                          catch (error) { flash(error instanceof Error ? error.message : 'Could not delete media.') }
                        }}
                        onDownload={() => void downloadAsset(asset, session.userId, session.role, actions)}
                        onShare={() => void shareAsset(asset, session.userId, session.role, actions, flash)}
                      />
                    ))}
                  </div>
                </section>
              )}
              {personal.length === 0 && central.length === 0 && (
                <Empty title="No media yet" body="Upload a product image, logo, cover or banner. Images are cropped, compressed and stored in this browser for the preview." action={<Button size="sm" onClick={() => setUploadOpen(true)}><Upload className="size-3.5" /> Upload first image</Button>} />
              )}
            </div>
          )}

          {tab === 'galleries' && <GalleriesPanel galleries={myGalleries} assets={visible} onFlash={flash} />}
          {tab === 'videos' && <VideosPanel embeds={myVideos} store={store} seller={seller} onFlash={flash} />}
          {tab === 'review' && isPlatform && <ReviewPanel pending={pending} />}
          {tab === 'usage' && (
            <UsagePanel
              role={role} assets={state.mediaAssets} usage={usage} unused={unused}
              onFlash={flash}
            />
          )}
          {message && <p className="mt-3 rounded-[8px] bg-surface-2 px-3 py-2 text-[11.5px] text-muted">{message}</p>}
        </div>
      </div>

      <UploadModal open={uploadOpen} onClose={() => setUploadOpen(false)} role={role} onDone={(text) => { flash(text); setTab('library') }} />
      <AssetEditModal asset={editing} onClose={() => setEditing(null)} onDone={flash} />
      <PreviewModal asset={preview} onClose={() => setPreview(null)} />
      <UseAssetModal asset={useAsset} onClose={() => setUseAsset(null)} onDone={flash} store={store} />
    </div>
  )
}

function SectionTitle({ title, body }: { title: string; body: string }) {
  return (
    <div>
      <h3 className="text-[12.5px] font-semibold">{title}</h3>
      <p className="text-[10.5px] leading-relaxed text-muted">{body}</p>
    </div>
  )
}

function AssetCard({
  asset, isPlatform, onPreview, onEdit, onUse, onDelete, onDownload, onShare,
}: {
  asset: MediaAsset
  isPlatform: boolean
  onPreview: () => void
  onEdit: () => void
  onUse: () => void
  onDelete: () => void
  onDownload: () => void
  onShare: () => void
}) {
  const { session } = useSaas()
  const canDownload = canDownloadAsset(asset, session.userId, session.role)
  const canShare = canShareAsset(asset, session.userId, session.role)
  return (
    <article className="group overflow-hidden rounded-[11px] border border-line bg-surface">
      <button type="button" onClick={onPreview} className="relative block aspect-[4/3] w-full overflow-hidden bg-surface-2 text-left">
        <MediaImage src={asset.url ?? (asset.storageKey ? `media:${asset.id}` : undefined)} alt={asset.alt} className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.02]" />
        <span className="absolute left-2 top-2 flex gap-1">
          <Badge tone={statusToneForMedia(asset.status)}>{asset.status}</Badge>
          {asset.scope === 'central' && <Badge tone="info">central</Badge>}
        </span>
        {asset.permissions.reuse && <span className="absolute right-2 top-2 rounded-full bg-white/90 px-2 py-0.5 text-[9px] font-medium text-ink">reusable</span>}
      </button>
      <div className="p-2.5">
        <p className="line-clamp-1 text-[12px] font-medium">{asset.title}</p>
        <p className="mt-0.5 line-clamp-1 text-[10px] text-faint">{mediaKindLabels[asset.kind]} · {formatBytes(asset.sizeBytes)} · {mediaRoleLabels[asset.ownerRole]}</p>
        {asset.description && <p className="mt-1 line-clamp-2 text-[10.5px] leading-relaxed text-muted">{asset.description}</p>}
        {asset.reviewNote && <p className="mt-1 line-clamp-1 text-[10px] text-[#8d3f27]">Review: {asset.reviewNote}</p>}
        <div className="mt-2 flex flex-wrap gap-1">
          {asset.scope === 'central' && (
            <>
              <span className={`rounded-[4px] px-1.5 py-0.5 text-[9px] ${asset.permissions.reuse ? 'bg-[#e5f0e8] text-[#2f6b4f]' : 'bg-surface-2 text-faint'}`}>reuse</span>
              <span className={`rounded-[4px] px-1.5 py-0.5 text-[9px] ${asset.permissions.edit ? 'bg-[#e4ebf2] text-[#355a72]' : 'bg-surface-2 text-faint'}`}>edit</span>
              <span className={`rounded-[4px] px-1.5 py-0.5 text-[9px] ${asset.permissions.download ? 'bg-[#f9eed6] text-[#8a641b]' : 'bg-surface-2 text-faint'}`}>download</span>
              <span className={`rounded-[4px] px-1.5 py-0.5 text-[9px] ${asset.permissions.share ? 'bg-[#e5f0e8] text-[#2f6b4f]' : 'bg-surface-2 text-faint'}`}>share</span>
            </>
          )}
        </div>
        <div className="mt-2 flex flex-wrap items-center gap-1 border-t border-line pt-2">
          {(asset.ownerUserId === session.userId || isPlatform) && <Button size="sm" variant="ghost" onClick={onEdit}><Pencil className="size-3" /> Edit</Button>}
          <Button size="sm" variant="secondary" onClick={onUse} disabled={!canUseAsset(asset, session.userId, session.role)}><Link2 className="size-3" /> Use</Button>
          {canDownload && <Button size="sm" variant="ghost" onClick={onDownload}><Download className="size-3" /></Button>}
          {canShare && <Button size="sm" variant="ghost" onClick={onShare}><Share2 className="size-3" /></Button>}
          {(asset.ownerUserId === session.userId || isPlatform) && <Button size="sm" variant="ghost" onClick={onDelete}><Trash2 className="size-3" /></Button>}
        </div>
      </div>
    </article>
  )
}

async function downloadAsset(
  asset: MediaAsset,
  userId: string,
  role: Role,
  actions: ReturnType<typeof useSaas>['actions'],
) {
  if (!canDownloadAsset(asset, userId, role)) return
  const url = await resolveAssetUrl(asset)
  if (!url) throw new Error('The image bytes are no longer available.')
  const link = document.createElement('a')
  link.href = url
  link.download = `${asset.title.replace(/[^a-z0-9]+/gi, '-').toLowerCase()}.${asset.mimeType.split('/')[1] || 'jpg'}`
  link.click()
  actions.trackMediaUse(asset.id, 'download', 'library')
}

async function shareAsset(
  asset: MediaAsset,
  userId: string,
  role: Role,
  actions: ReturnType<typeof useSaas>['actions'],
  flash: (text: string) => void,
) {
  if (!canShareAsset(asset, userId, role)) return
  const url = asset.url && !asset.url.startsWith('media:') ? new URL(asset.url, window.location.origin).toString() : window.location.href
  if (navigator.share) {
    try {
      await navigator.share({ title: asset.title, text: asset.description, url })
      actions.trackMediaUse(asset.id, 'share', 'library')
      return
    } catch {
      /* fall back to the clipboard */
    }
  }
  try {
    await navigator.clipboard.writeText(url)
    actions.trackMediaUse(asset.id, 'share', 'library')
    flash('Share link copied.')
  } catch {
    flash('Sharing is not available in this browser.')
  }
}

function UploadModal({ open, onClose, role, onDone }: { open: boolean; onClose: () => void; role: ManagerRole; onDone: (message: string) => void }) {
  const { state, session, actions } = useSaas()
  const isPlatform = role === 'admin'
  const fileInput = useRef<HTMLInputElement>(null)
  const [file, setFile] = useState<File | null>(null)
  const [previewUrl, setPreviewUrl] = useState('')
  const [dimensions, setDimensions] = useState<{ width: number; height: number } | null>(null)
  const [options, setOptions] = useState<ImageEditOptions>({ aspect: 'original', zoom: 1, offsetX: 0, offsetY: 0, maxWidth: 1600, quality: 0.86 })
  const [title, setTitle] = useState('')
  const [alt, setAlt] = useState('')
  const [description, setDescription] = useState('')
  const [kind, setKind] = useState<MediaKind>(role === 'reseller' ? 'cover' : role === 'seller' ? 'product_image' : 'marketing')
  const [scope, setScope] = useState<'personal' | 'central'>(isPlatform ? 'central' : 'personal')
  const [galleryId, setGalleryId] = useState('')
  const [permissions, setPermissions] = useState({ reuse: true, edit: false, download: true, share: true })
  const [progress, setProgress] = useState(0)
  const [phase, setPhase] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!open) return
    setFile(null); setPreviewUrl(''); setDimensions(null); setOptions({ aspect: 'original', zoom: 1, offsetX: 0, offsetY: 0, maxWidth: 1600, quality: 0.86 })
    setTitle(''); setAlt(''); setDescription(''); setKind(role === 'reseller' ? 'cover' : role === 'seller' ? 'product_image' : 'marketing')
    setScope(isPlatform ? 'central' : 'personal'); setGalleryId(''); setPermissions({ reuse: true, edit: false, download: true, share: true })
    setProgress(0); setPhase(''); setBusy(false); setError('')
  }, [open, isPlatform, role])

  const choose = async (selected: File | null) => {
    if (!selected) return
    setError('')
    const maxBytes = state.settings.mediaMaxUploadMb * 1024 * 1024
    const validation = validateImageFile(selected, maxBytes)
    if (validation) { setError(validation); return }
    try {
      setBusy(true); setProgress(3); setPhase('Reading file')
      const result = await readImageFile(selected, (percent, label) => { setProgress(percent); setPhase(label) })
      setFile(selected); setPreviewUrl(result.dataUrl); setDimensions({ width: result.width, height: result.height })
      setTitle(selected.name.replace(/\.[a-z0-9]+$/i, '').slice(0, 80))
      const nextKind = kind || 'marketing'
      setOptions((current) => ({ ...current, aspect: defaultAspect(nextKind) }))
      setProgress(0); setPhase('')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not read the image.')
    } finally {
      setBusy(false)
    }
  }

  const changeKind = (value: string) => {
    const next = value as MediaKind
    setKind(next)
    setOptions((current) => ({ ...current, aspect: defaultAspect(next) }))
  }

  const upload = async () => {
    if (!file) { setError('Choose an image first.'); return }
    setError(''); setBusy(true); setProgress(68); setPhase('Cropping and compressing')
    let storageKey: string | undefined
    try {
      const rendered = await renderEditedImage(file, options)
      setProgress(80); setPhase('Saving image bytes')
      storageKey = createStorageKey(session.userId, rendered.mimeType)
      const { putMediaBlob } = await import('./media')
      await putMediaBlob(storageKey, rendered.blob)
      setProgress(92); setPhase('Saving media record')
      actions.addMedia({
        title: title || file.name, kind, scope, mimeType: rendered.mimeType, sizeBytes: rendered.blob.size,
        width: rendered.width, height: rendered.height, storageKey, alt, description,
        galleryId: galleryId || undefined,
        permissions: scope === 'central' ? permissions : undefined,
      })
      setProgress(100); setPhase('Done')
      onDone(scope === 'central' ? 'Published to the central library.' : 'Media uploaded and saved.')
      onClose()
    } catch (err) {
      if (storageKey) await deleteMediaBlob(storageKey)
      setError(err instanceof Error ? err.message : 'Could not upload the image.')
    } finally {
      setBusy(false)
    }
  }

  const aspect = options.aspect === 'original' && dimensions ? dimensions.width / dimensions.height : ({ square: 1, landscape: 4 / 3, portrait: 4 / 5, wide: 16 / 9 } as Record<string, number>)[options.aspect] ?? 1
  return (
    <Modal open={open} onClose={onClose} title="Upload media" wide>
      <div className="space-y-3">
        <input ref={fileInput} type="file" accept="image/jpeg,image/png,image/webp,image/gif" className="hidden" onChange={(event) => void choose(event.target.files?.[0] ?? null)} />
        {!file ? (
          <button type="button" onClick={() => fileInput.current?.click()} className="grid w-full place-items-center rounded-[12px] border border-dashed border-line-strong bg-surface-2/50 px-4 py-10 text-center hover:border-fg">
            <Upload className="size-6 text-muted" />
            <span className="mt-2 text-[13px] font-medium">Choose an image from this device</span>
            <span className="mt-1 max-w-sm text-[11px] leading-relaxed text-muted">JPEG, PNG, WebP or GIF · up to {state.settings.mediaMaxUploadMb} MB. Mobile camera and photo library uploads are supported.</span>
            <span className="mt-2 text-[10px] text-faint">Selected image can be cropped, zoomed and resized before upload.</span>
          </button>
        ) : (
          <div className="grid gap-3 md:grid-cols-[1.1fr_1fr]">
            <div className="space-y-2">
              <div className="overflow-hidden rounded-[10px] border border-line bg-ink/5">
                <div className="relative mx-auto max-h-[300px] overflow-hidden" style={{ aspectRatio: String(aspect) }}>
                  <img
                    src={previewUrl}
                    alt="Upload preview"
                    className="h-full w-full object-cover"
                    style={{
                      transform: `scale(${options.zoom}) translate(${options.offsetX * 12}%, ${options.offsetY * 12}%)`,
                    }}
                  />
                  <div className="pointer-events-none absolute inset-0 border-[3px] border-white/50" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <SelectField label="Crop shape" value={options.aspect} onChange={(value) => setOptions({ ...options, aspect: value as CropAspect })} options={[{ value: 'original', label: 'Original' }, { value: 'square', label: 'Square' }, { value: 'portrait', label: 'Portrait 4:5' }, { value: 'landscape', label: 'Landscape 4:3' }, { value: 'wide', label: 'Wide 16:9' }]} />
                <Field label="Output max width" type="number" value={options.maxWidth} onChange={(value) => setOptions({ ...options, maxWidth: Number(value) })} hint={`${dimensions?.width ?? 0}×${dimensions?.height ?? 0} source`} />
              </div>
              <label className="block text-[11.5px] font-medium text-muted">Zoom <span className="font-normal text-faint">{options.zoom.toFixed(1)}×</span>
                <input type="range" min={1} max={3} step={0.05} value={options.zoom} onChange={(event) => setOptions({ ...options, zoom: Number(event.target.value) })} className="mt-1 w-full accent-[#1d2a26]" />
              </label>
              <div className="grid grid-cols-2 gap-2">
                <label className="block text-[10.5px] text-muted">Horizontal shift<input type="range" min={-1} max={1} step={0.05} value={options.offsetX} onChange={(event) => setOptions({ ...options, offsetX: Number(event.target.value) })} className="w-full accent-[#1d2a26]" /></label>
                <label className="block text-[10.5px] text-muted">Vertical shift<input type="range" min={-1} max={1} step={0.05} value={options.offsetY} onChange={(event) => setOptions({ ...options, offsetY: Number(event.target.value) })} className="w-full accent-[#1d2a26]" /></label>
              </div>
              <Button size="sm" variant="ghost" onClick={() => fileInput.current?.click()}>Choose a different image</Button>
            </div>
            <div className="space-y-2.5">
              <Field label="Title" value={title} onChange={setTitle} />
              <Field label="Alt text" value={alt} onChange={setAlt} placeholder="Describe the image for screen readers" />
              <TextArea label="Description" value={description} onChange={setDescription} rows={2} />
              <SelectField label="Media type" value={kind} onChange={changeKind} options={kindOptions} />
              {isPlatform && <SelectField label="Library" value={scope} onChange={(value) => setScope(value as 'personal' | 'central')} options={[{ value: 'central', label: 'Central marketplace library' }, { value: 'personal', label: 'Personal platform media' }]} />}
              {state.mediaGalleries.filter((gallery) => gallery.ownerUserId === session.userId).length > 0 && (
                <SelectField label="Add to gallery (optional)" value={galleryId} onChange={setGalleryId} options={[{ value: '', label: 'No gallery' }, ...state.mediaGalleries.filter((gallery) => gallery.ownerUserId === session.userId).map((gallery) => ({ value: gallery.id, label: gallery.title }))]} />
              )}
              {isPlatform && scope === 'central' && (
                <div className="space-y-1.5 rounded-[9px] border border-line bg-surface-2/50 p-2.5">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.1em] text-faint">Reuse permissions</p>
                  <Toggle label="Reuse allowed" checked={permissions.reuse} onChange={(reuse) => setPermissions({ ...permissions, reuse })} />
                  <Toggle label="Editing allowed" checked={permissions.edit} onChange={(edit) => setPermissions({ ...permissions, edit })} />
                  <Toggle label="Download allowed" checked={permissions.download} onChange={(download) => setPermissions({ ...permissions, download })} />
                  <Toggle label="Sharing allowed" checked={permissions.share} onChange={(share) => setPermissions({ ...permissions, share })} />
                </div>
              )}
              <div className="rounded-[8px] bg-surface-2/60 px-2.5 py-2 text-[10.5px] leading-relaxed text-muted">
                Storage used: <strong>{formatBytes(mediaUsedBytes(state, session.userId))}</strong> of <strong>{formatBytes(mediaQuotaBytes(state, session.userId, session.role))}</strong>. {scope === 'personal' && state.settings.mediaRequireApproval && !isPlatform ? 'This upload waits for admin approval before it can be attached.' : 'This upload is usable immediately.'}
              </div>
            </div>
          </div>
        )}
        {(busy || progress > 0) && (
          <div>
            <div className="flex justify-between text-[10px] text-muted"><span>{phase || 'Preparing'}</span><span>{progress}%</span></div>
            <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-surface-2"><div className="h-full rounded-full bg-accent transition-all" style={{ width: `${progress}%` }} /></div>
          </div>
        )}
        {error && <p className="rounded-[8px] bg-[#fbeee8] px-3 py-2 text-[11.5px] text-[#8d3f27]">{error}</p>}
        <div className="flex items-center justify-between gap-2">
          <p className="text-[10px] leading-relaxed text-faint">Images are resized in the browser and stored in this browser’s IndexedDB. Nothing is uploaded to Supabase in the local preview.</p>
          <div className="flex gap-2"><Button variant="secondary" onClick={onClose} disabled={busy}>Cancel</Button><Button onClick={() => void upload()} disabled={!file || busy}>{busy ? 'Working…' : 'Upload image'}</Button></div>
        </div>
      </div>
    </Modal>
  )
}

function AssetEditModal({ asset, onClose, onDone }: { asset: MediaAsset | null; onClose: () => void; onDone: (message: string) => void }) {
  const { session, actions } = useSaas()
  const [draft, setDraft] = useState<MediaAsset | null>(asset ? structuredClone(asset) : null)
  const [error, setError] = useState('')
  useEffect(() => { setDraft(asset ? structuredClone(asset) : null); setError('') }, [asset])
  if (!draft) return null
  const isPlatform = ['super_admin', 'admin', 'staff'].includes(session.role)
  return (
    <Modal open={Boolean(asset)} onClose={onClose} title="Edit media details">
      <div className="space-y-2.5">
        <Field label="Title" value={draft.title} onChange={(value) => setDraft({ ...draft, title: value })} />
        <Field label="Alt text" value={draft.alt} onChange={(value) => setDraft({ ...draft, alt: value })} />
        <TextArea label="Description" value={draft.description} onChange={(value) => setDraft({ ...draft, description: value })} />
        <SelectField label="Media type" value={draft.kind} onChange={(value) => setDraft({ ...draft, kind: value as MediaKind })} options={kindOptions} />
        {isPlatform && draft.scope === 'central' && (
          <div className="space-y-1.5 rounded-[9px] border border-line bg-surface-2/50 p-2.5">
            <p className="text-[10px] font-semibold uppercase tracking-[0.1em] text-faint">Anyone with access may</p>
            <Toggle label="Reuse this asset" checked={draft.permissions.reuse} onChange={(reuse) => setDraft({ ...draft, permissions: { ...draft.permissions, reuse } })} />
            <Toggle label="Edit a copy" checked={draft.permissions.edit} onChange={(edit) => setDraft({ ...draft, permissions: { ...draft.permissions, edit } })} />
            <Toggle label="Download" checked={draft.permissions.download} onChange={(download) => setDraft({ ...draft, permissions: { ...draft.permissions, download } })} />
            <Toggle label="Share" checked={draft.permissions.share} onChange={(share) => setDraft({ ...draft, permissions: { ...draft.permissions, share } })} />
          </div>
        )}
        {isPlatform && (
          <div className="flex flex-wrap gap-1.5">
            <Button size="sm" variant="secondary" onClick={() => { actions.reviewMedia(draft.id, 'approved'); onDone('Media approved.'); onClose() }}><Check className="size-3" /> Approve</Button>
            <Button size="sm" variant="danger" onClick={() => { actions.reviewMedia(draft.id, 'disabled', 'Disabled by admin'); onDone('Media disabled.'); onClose() }}>Disable</Button>
            <Button size="sm" variant="ghost" onClick={() => { actions.reviewMedia(draft.id, 'rejected', 'Rejected by admin'); onDone('Media rejected.'); onClose() }}>Reject</Button>
          </div>
        )}
        {error && <p className="text-[11px] text-[#8d3f27]">{error}</p>}
        <div className="flex justify-end gap-2"><Button variant="secondary" onClick={onClose}>Cancel</Button><Button onClick={() => {
          try { actions.updateMedia(draft); onDone('Media details saved.'); onClose() }
          catch (err) { setError(err instanceof Error ? err.message : 'Could not save media.') }
        }}>Save changes</Button></div>
      </div>
    </Modal>
  )
}

function PreviewModal({ asset, onClose }: { asset: MediaAsset | null; onClose: () => void }) {
  return (
    <Modal open={Boolean(asset)} onClose={onClose} title={asset?.title ?? 'Media preview'} wide>
      {asset && (
        <div className="space-y-2">
          <MediaImage src={asset.url ?? `media:${asset.id}`} alt={asset.alt} className="max-h-[65vh] w-full rounded-[10px] object-contain" />
          <p className="text-[11px] text-muted">{asset.description}</p>
          <p className="text-[10px] text-faint">{mediaKindLabels[asset.kind]} · {asset.width}×{asset.height} · {formatBytes(asset.sizeBytes)} · {asset.scope}</p>
        </div>
      )}
    </Modal>
  )
}

function UseAssetModal({ asset, onClose, onDone, store }: { asset: MediaAsset | null; onClose: () => void; onDone: (message: string) => void; store: Store | null }) {
  const { state, session, actions } = useSaas()
  const seller = useMySeller()
  const [destination, setDestination] = useState('cover')
  const [productId, setProductId] = useState('')
  const [error, setError] = useState('')
  useEffect(() => { setDestination('cover'); setProductId(''); setError('') }, [asset])
  if (!asset) return null
  const products = seller ? state.products.filter((product) => product.sellerId === seller.id) : []
  return (
    <Modal open={Boolean(asset)} onClose={onClose} title="Use this media">
      <div className="space-y-3">
        <div className="flex gap-2 rounded-[9px] border border-line p-2">
          <MediaImage src={asset.url ?? `media:${asset.id}`} alt={asset.alt} className="size-16 rounded-[7px] object-cover" />
          <div><p className="text-[12px] font-medium">{asset.title}</p><p className="text-[10.5px] text-muted">{mediaKindLabels[asset.kind]} · {asset.scope === 'central' ? 'central library' : 'personal'}</p></div>
        </div>
        {store && (
          <div className="space-y-2">
            <SelectField label="Attach to my store" value={destination} onChange={setDestination} options={[{ value: 'cover', label: 'Store cover' }, { value: 'logo', label: 'Store logo' }, { value: 'banner', label: 'Promotional banner' }, { value: 'gallery', label: 'Gallery attachment' }]} />
            <Button size="sm" onClick={() => {
              try { actions.attachStoreMedia(store.id, asset.id, destination as 'logo' | 'cover' | 'banner' | 'gallery'); onDone('Media attached to your store.'); onClose() }
              catch (err) { setError(err instanceof Error ? err.message : 'Could not attach media.') }
            }}>Attach to store</Button>
          </div>
        )}
        {seller && products.length > 0 && (
          <div className="space-y-2 border-t border-line pt-3">
            <SelectField label="Attach to a product" value={productId} onChange={setProductId} options={[{ value: '', label: 'Choose product' }, ...products.map((product) => ({ value: product.id, label: product.name.en }))]} />
            <div className="flex gap-2">
              <Button size="sm" variant="secondary" disabled={!productId} onClick={() => {
                try { actions.attachProductMedia(productId, asset.id, 'image', true); onDone('Media attached as the product image.'); onClose() }
                catch (err) { setError(err instanceof Error ? err.message : 'Could not attach media.') }
              }}>Set primary image</Button>
              <Button size="sm" variant="ghost" disabled={!productId} onClick={() => {
                try { actions.attachProductMedia(productId, asset.id, 'image'); onDone('Media added to the product gallery.'); onClose() }
                catch (err) { setError(err instanceof Error ? err.message : 'Could not attach media.') }
              }}>Add to gallery</Button>
            </div>
          </div>
        )}
        {!store && !seller && <p className="rounded-[8px] bg-surface-2 px-3 py-2 text-[11px] text-muted">This media is available to copy from the library. Open a seller or reseller workspace to attach it to a storefront.</p>}
        {!asset.permissions.reuse && asset.ownerUserId !== session.userId && <p className="text-[11px] text-[#8d3f27]">Reuse is disabled for this asset.</p>}
        {error && <p className="text-[11px] text-[#8d3f27]">{error}</p>}
      </div>
    </Modal>
  )
}

function GalleriesPanel({ galleries, assets, onFlash }: { galleries: MediaGallery[]; assets: MediaAsset[]; onFlash: (message: string) => void }) {
  const { state, session, actions } = useSaas()
  const [editing, setEditing] = useState<MediaGallery | null>(null)
  const [open, setOpen] = useState(false)
  const blank: MediaGallery = { id: uid('gallery'), ownerUserId: session.userId, ownerRole: session.role === 'seller' ? 'seller' : session.role === 'reseller' ? 'reseller' : 'admin', title: '', description: '', assetIds: [], createdAt: new Date().toISOString() }
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <SectionTitle title="Image galleries" body="Group images once, then reuse the set in store blocks, products or landing pages." />
        <Button size="sm" onClick={() => { setEditing(structuredClone(blank)); setOpen(true) }}><Plus className="size-3.5" /> New gallery</Button>
      </div>
      {galleries.length === 0 ? <Empty title="No galleries" body="Create a reusable set of product or campaign images." /> : (
        <div className="grid gap-2.5 sm:grid-cols-2 xl:grid-cols-3">
          {galleries.map((gallery) => (
            <article key={gallery.id} className="overflow-hidden rounded-[11px] border border-line bg-surface">
              <div className="grid aspect-[2/1] grid-cols-2 gap-0.5 bg-surface-2">
                {gallery.assetIds.slice(0, 4).map((id) => {
                  const asset = state.mediaAssets.find((item) => item.id === id)
                  return asset ? <MediaImage key={id} src={asset.url ?? `media:${id}`} alt={asset.alt} className="h-full w-full object-cover" /> : <div key={id} className="grid place-items-center text-[9px] text-faint">missing</div>
                })}
                {gallery.assetIds.length === 0 && <div className="col-span-2 grid place-items-center text-[10px] text-faint">Empty gallery</div>}
              </div>
              <div className="p-2.5">
                <p className="text-[12px] font-medium">{gallery.title}</p>
                <p className="text-[10px] text-faint">{gallery.assetIds.length} images · {gallery.description}</p>
                <div className="mt-2 flex gap-1">
                  <Button size="sm" variant="secondary" onClick={() => { setEditing(structuredClone(gallery)); setOpen(true) }}>Edit</Button>
                  <Button size="sm" variant="ghost" onClick={() => { if (!window.confirm(`Delete “${gallery.title}”?`)) return; actions.deleteGallery(gallery.id); onFlash('Gallery deleted.') }}>Delete</Button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
      <Modal open={open} onClose={() => setOpen(false)} title={editing?.title ? 'Edit gallery' : 'New gallery'} wide>
        {editing && (
          <div className="space-y-3">
            <Field label="Gallery title" value={editing.title} onChange={(title) => setEditing({ ...editing, title })} />
            <TextArea label="Description" value={editing.description} onChange={(description) => setEditing({ ...editing, description })} rows={2} />
            <p className="text-[11px] font-medium text-muted">Choose images</p>
            <div className="grid max-h-64 grid-cols-2 gap-2 overflow-y-auto sm:grid-cols-4">
              {assets.filter((asset) => canUseAsset(asset, session.userId, session.role)).map((asset) => {
                const selected = editing.assetIds.includes(asset.id)
                return (
                  <button key={asset.id} type="button" onClick={() => setEditing({ ...editing, assetIds: selected ? editing.assetIds.filter((id) => id !== asset.id) : [...editing.assetIds, asset.id] })} className={`relative overflow-hidden rounded-[8px] border-2 text-left ${selected ? 'border-accent' : 'border-transparent'}`}>
                    <MediaImage src={asset.url ?? `media:${asset.id}`} alt={asset.alt} className="aspect-square w-full object-cover" />
                    {selected && <span className="absolute right-1 top-1 grid size-5 place-items-center rounded-full bg-accent text-white"><Check className="size-3" /></span>}
                    <span className="absolute inset-x-0 bottom-0 truncate bg-black/50 px-1.5 py-0.5 text-[9px] text-white">{asset.title}</span>
                  </button>
                )
              })}
            </div>
            <div className="flex justify-end gap-2"><Button variant="secondary" onClick={() => setOpen(false)}>Cancel</Button><Button onClick={() => {
              try { actions.saveGallery(editing); onFlash('Gallery saved.'); setOpen(false) }
              catch (err) { onFlash(err instanceof Error ? err.message : 'Could not save gallery.') }
            }}>Save gallery</Button></div>
          </div>
        )}
      </Modal>
    </div>
  )
}

function VideosPanel({ embeds, store, seller, onFlash }: { embeds: ReturnType<typeof useSaas>['state']['youtubeEmbeds']; store: Store | null; seller: ReturnType<typeof useMySeller>; onFlash: (message: string) => void }) {
  const { state, actions } = useSaas()
  const [open, setOpen] = useState(false)
  const [title, setTitle] = useState('')
  const [url, setUrl] = useState('')
  const [placement, setPlacement] = useState<'store_home' | 'product' | 'landing' | 'promo' | 'tutorial'>('store_home')
  const [productId, setProductId] = useState('')
  const [pageId, setPageId] = useState('')
  const [error, setError] = useState('')
  const products = seller ? state.products.filter((product) => product.sellerId === seller.id) : []
  const pages = store ? state.landingPages.filter((page) => page.storeId === store.id) : []
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <SectionTitle title="YouTube videos" body="Paste a YouTube link. Videos stream from youtube-nocookie.com and are never downloaded or rehosted." />
        <Button size="sm" onClick={() => { setOpen(true); setError(''); setTitle(''); setUrl(''); setPlacement('store_home'); setProductId(''); setPageId('') }}><Plus className="size-3.5" /> Add video</Button>
      </div>
      {embeds.length === 0 ? <Empty title="No videos yet" body="Add a product demo, store introduction, tutorial or promotional video." /> : (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {embeds.map((embed) => (
            <article key={embed.id} className="overflow-hidden rounded-[11px] border border-line bg-surface p-2">
              <YouTubeEmbed url={embed.url} title={embed.title} />
              <div className="mt-2 flex items-start justify-between gap-2">
                <div><p className="text-[12px] font-medium">{embed.title}</p><p className="text-[10px] text-faint">{embed.placement.replaceAll('_', ' ')} · {embed.videoId}</p></div>
                <Button size="sm" variant="ghost" onClick={() => { if (!window.confirm(`Remove “${embed.title}”?`)) return; actions.removeYoutubeEmbed(embed.id); onFlash('Video removed.') }}><Trash2 className="size-3" /></Button>
              </div>
            </article>
          ))}
        </div>
      )}
      <Modal open={open} onClose={() => setOpen(false)} title="Add YouTube video">
        <div className="space-y-2.5">
          <Field label="Video title" value={title} onChange={setTitle} />
          <Field label="YouTube URL" value={url} onChange={setUrl} placeholder="https://www.youtube.com/watch?v=..." hint="Watch, share, Shorts and embed URLs are accepted." />
          <SelectField label="Placement" value={placement} onChange={(value) => setPlacement(value as typeof placement)} options={[{ value: 'store_home', label: 'Store homepage' }, { value: 'product', label: 'Product demonstration' }, { value: 'landing', label: 'Landing page' }, { value: 'promo', label: 'Promotional' }, { value: 'tutorial', label: 'Tutorial' }]} />
          {store && <SelectField label="Store" value={store.id} onChange={() => undefined} options={[{ value: store.id, label: store.name }]} />}
          {products.length > 0 && <SelectField label="Product (optional)" value={productId} onChange={setProductId} options={[{ value: '', label: 'No product' }, ...products.map((product) => ({ value: product.id, label: product.name.en }))]} />}
          {pages.length > 0 && <SelectField label="Landing page (optional)" value={pageId} onChange={setPageId} options={[{ value: '', label: 'No landing page' }, ...pages.map((page) => ({ value: page.id, label: page.title }))]} />}
          {url && youtubeId(url) && <div className="rounded-[8px] bg-surface-2 p-2"><YouTubeEmbed url={url} title={title || 'Video preview'} /></div>}
          {url && !youtubeId(url) && <p className="text-[11px] text-[#8d3f27]">Enter a valid YouTube URL.</p>}
          {error && <p className="text-[11px] text-[#8d3f27]">{error}</p>}
          <div className="flex justify-end gap-2"><Button variant="secondary" onClick={() => setOpen(false)}>Cancel</Button><Button disabled={!url || !title} onClick={() => {
            setError('')
            try {
              actions.addYoutubeEmbed({ title, url, placement, storeId: placement === 'store_home' ? store?.id : undefined, productId: productId || undefined, landingPageId: pageId || undefined })
              setOpen(false); onFlash('YouTube video added.')
            } catch (err) { setError(err instanceof Error ? err.message : 'Could not add video.') }
          }}>Add video</Button></div>
        </div>
      </Modal>
    </div>
  )
}

function ReviewPanel({ pending }: { pending: MediaAsset[] }) {
  const { actions } = useSaas()
  const [note, setNote] = useState<Record<string, string>>({})
  return (
    <div className="space-y-3">
      <SectionTitle title="Review queue" body="Personal uploads waiting for approval. Approved assets can be used in public storefronts; rejected assets cannot." />
      {pending.length === 0 ? <Empty title="Review queue is clear" body="New seller and reseller uploads will appear here." /> : (
        <div className="space-y-2">
          {pending.map((asset) => (
            <div key={asset.id} className="grid gap-2 rounded-[10px] border border-line bg-surface p-2.5 sm:grid-cols-[120px_1fr_auto] sm:items-center">
              <MediaImage src={asset.url ?? `media:${asset.id}`} alt={asset.alt} className="h-20 w-full rounded-[7px] object-cover sm:h-16" />
              <div className="min-w-0">
                <p className="text-[12px] font-medium">{asset.title}</p>
                <p className="text-[10px] text-faint">{mediaRoleLabels[asset.ownerRole]} · {mediaKindLabels[asset.kind]} · {formatBytes(asset.sizeBytes)}</p>
                <p className="mt-0.5 line-clamp-2 text-[10.5px] leading-relaxed text-muted">{asset.description}</p>
                <input value={note[asset.id] ?? ''} onChange={(event) => setNote({ ...note, [asset.id]: event.target.value })} placeholder="Review note (optional)" className="field mt-1.5 h-8 text-[11px]" />
              </div>
              <div className="flex flex-wrap gap-1">
                <Button size="sm" onClick={() => actions.reviewMedia(asset.id, 'approved', note[asset.id] || 'Approved')}><Check className="size-3" /> Approve</Button>
                <Button size="sm" variant="secondary" onClick={() => actions.reviewMedia(asset.id, 'rejected', note[asset.id] || 'Rejected')}>Reject</Button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

function UsagePanel({ role, assets, usage, unused, onFlash }: {
  role: ManagerRole
  assets: MediaAsset[]
  usage: ReturnType<typeof useSaas>['state']['mediaUsage']
  unused: MediaAsset[]
  onFlash: (message: string) => void
}) {
  const { state, session, actions } = useSaas()
  const isPlatform = role === 'admin'
  const summary = mediaStorageSummary(state, session.userId, session.role)
  const people = isPlatform
    ? state.users.filter((user) => ['seller', 'reseller', 'admin', 'super_admin', 'staff'].includes(user.role))
    : []
  return (
    <div className="space-y-3">
      <div className="rounded-[10px] border border-line bg-surface p-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div><p className="text-[12px] font-medium">Storage quota</p><p className="text-[10.5px] text-muted">{formatBytes(summary.used)} used of {formatBytes(summary.quota)} · {summary.percent}%</p></div>
          <Button size="sm" variant="secondary" disabled={unused.length === 0} onClick={() => {
            if (!window.confirm(`Remove ${unused.length} unused media item${unused.length === 1 ? '' : 's'}?`)) return
            const keys = actions.cleanupUnusedMedia()
            for (const key of keys) void deleteMediaBlob(key)
            onFlash(`${unused.length} unused media item${unused.length === 1 ? '' : 's'} removed.`)
          }}>Clean unused ({unused.length})</Button>
        </div>
        <div className="mt-2 h-2 overflow-hidden rounded-full bg-surface-2"><div className={`h-full rounded-full ${summary.percent > 90 ? 'bg-[#b4573b]' : 'bg-positive'}`} style={{ width: `${summary.percent}%` }} /></div>
      </div>

      {isPlatform && (
        <div className="grid gap-2 sm:grid-cols-3">
          <Field label="Max upload size (MB)" type="number" value={state.settings.mediaMaxUploadMb} onChange={(value) => actions.updateSettings({ mediaMaxUploadMb: Math.max(1, Number(value)) })} />
          <Field label="Admin storage quota (MB)" type="number" value={state.settings.adminMediaStorageMb} onChange={(value) => actions.updateSettings({ adminMediaStorageMb: Math.max(100, Number(value)) })} />
          <div className="flex items-end"><Toggle label="Require approval" hint="For seller and reseller uploads" checked={state.settings.mediaRequireApproval} onChange={(mediaRequireApproval) => actions.updateSettings({ mediaRequireApproval })} /></div>
        </div>
      )}

      {isPlatform && (
        <Panel title="Tenant storage" subtitle="Derived from each live plan entitlement; the same limit is enforced by the SQL media quota trigger">
          <Table head={['Account', 'Role', 'Plan', 'Used', 'Quota', 'Files']}>
            {people.map((person) => {
              const plan = state.plans.find((item) => item.id === (state.resellers.find((r) => r.userId === person.id)?.planId ?? ''))
              const used = mediaUsedBytes(state, person.id)
              const quota = mediaQuotaBytes(state, person.id, person.role)
              const files = assets.filter((asset) => asset.ownerUserId === person.id).length
              return (
                <tr key={person.id}>
                  <td className="px-2 py-2">{person.name}<span className="block text-[10px] text-faint">{person.email}</span></td>
                  <td className="px-2 py-2"><Badge>{person.role.replace('_', ' ')}</Badge></td>
                  <td className="px-2 py-2">{plan?.name ?? (person.role.includes('admin') || person.role === 'staff' ? 'Platform' : 'Fallback')}</td>
                  <td className="px-2 py-2">{formatBytes(used)}</td>
                  <td className="px-2 py-2">{formatBytes(quota)}</td>
                  <td className="px-2 py-2">{files}</td>
                </tr>
              )
            })}
          </Table>
        </Panel>
      )}

      <Panel title="Recent media usage" subtitle="Views, reuse, downloads and shares recorded by this browser preview">
        {usage.length === 0 ? <Empty title="No usage yet" body="Use an asset in a store, product or landing page to create a usage record." /> : (
          <Table head={['Asset', 'User', 'Action', 'Context', 'When']}>
            {usage.slice(0, 40).map((entry) => {
              const asset = assets.find((item) => item.id === entry.assetId)
              const user = state.users.find((item) => item.id === entry.userId)
              return (
                <tr key={entry.id}>
                  <td className="px-2 py-2">{asset?.title ?? 'Deleted asset'}</td>
                  <td className="px-2 py-2">{user?.name ?? entry.userId}</td>
                  <td className="px-2 py-2"><Badge tone={entry.action === 'download' ? 'warn' : entry.action === 'share' ? 'info' : 'neutral'}>{entry.action}</Badge></td>
                  <td className="px-2 py-2">{entry.context}{entry.contextId ? ` · ${entry.contextId}` : ''}</td>
                  <td className="px-2 py-2 text-faint">{new Date(entry.at).toLocaleString()}</td>
                </tr>
              )
            })}
          </Table>
        )}
      </Panel>
    </div>
  )
}

export function MediaField({
  label, value, onChange, hint, aspect = 'video',
}: { label: string; value: string; onChange: (value: string) => void; hint?: string; aspect?: 'video' | 'square' | 'portrait' }) {
  const [open, setOpen] = useState(false)
  return (
    <div>
      <span className="mb-1.5 block text-[11.5px] font-medium text-muted">{label}</span>
      <div className="flex gap-2">
        <div className="size-16 shrink-0 overflow-hidden rounded-[8px] border border-line bg-surface-2">
          <MediaImage src={value || undefined} alt="" className="h-full w-full object-cover" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap gap-1">
            <Button size="sm" variant="secondary" onClick={() => setOpen(true)}><ImageIcon className="size-3" /> Choose</Button>
            {value && <Button size="sm" variant="ghost" onClick={() => onChange('')}>Remove</Button>}
          </div>
          <p className="mt-1 truncate text-[9.5px] text-faint">{value || 'No image selected'}</p>
          {hint && <p className="text-[9.5px] leading-relaxed text-faint">{hint}</p>}
        </div>
      </div>
      <AssetPicker open={open} onClose={() => setOpen(false)} onSelect={(asset) => { onChange(mediaRef(asset.id)); setOpen(false) }} aspect={aspect} />
    </div>
  )
}

export function MediaGalleryEditor({ label = 'Gallery images', values, onChange }: { label?: string; values: string[]; onChange: (values: string[]) => void }) {
  const [open, setOpen] = useState(false)
  return (
    <div>
      <div className="flex items-center justify-between gap-2"><span className="text-[11.5px] font-medium text-muted">{label}</span><Button size="sm" variant="secondary" onClick={() => setOpen(true)}><Plus className="size-3" /> Add images</Button></div>
      {values.length === 0 ? <p className="mt-1 rounded-[8px] border border-dashed border-line px-3 py-4 text-center text-[10.5px] text-faint">No gallery images yet.</p> : (
        <div className="mt-1.5 grid grid-cols-3 gap-1.5 sm:grid-cols-5">
          {values.map((value, index) => (
            <div key={`${value}-${index}`} className="group relative overflow-hidden rounded-[7px] border border-line">
              <MediaImage src={value} alt="" className="aspect-square w-full object-cover" />
              <div className="absolute inset-x-0 bottom-0 flex justify-between bg-black/50 px-1 py-0.5 opacity-0 transition-opacity group-hover:opacity-100">
                <button type="button" className="text-[10px] text-white" onClick={() => {
                  if (index === 0) return
                  const next = [...values]; const [item] = next.splice(index, 1); next.splice(index - 1, 0, item); onChange(next)
                }}>←</button>
                <button type="button" className="text-[10px] text-white" onClick={() => onChange(values.filter((_, i) => i !== index))}>×</button>
                <button type="button" className="text-[10px] text-white" onClick={() => {
                  if (index === values.length - 1) return
                  const next = [...values]; const [item] = next.splice(index, 1); next.splice(index + 1, 0, item); onChange(next)
                }}>→</button>
              </div>
            </div>
          ))}
        </div>
      )}
      <AssetPicker open={open} onClose={() => setOpen(false)} multiple onSelectMany={(assets) => { onChange([...new Set([...values, ...assets.map((asset) => mediaRef(asset.id))])]); setOpen(false) }} />
    </div>
  )
}

function AssetPicker({
  open, onClose, onSelect, onSelectMany, multiple = false, aspect = 'video',
}: {
  open: boolean
  onClose: () => void
  onSelect?: (asset: MediaAsset) => void
  onSelectMany?: (assets: MediaAsset[]) => void
  multiple?: boolean
  aspect?: 'video' | 'square' | 'portrait'
}) {
  const { state, session } = useSaas()
  const [query, setQuery] = useState('')
  const [selected, setSelected] = useState<string[]>([])
  useEffect(() => { if (open) { setQuery(''); setSelected([]) } }, [open])
  const assets = state.mediaAssets.filter((asset) => canUseAsset(asset, session.userId, session.role) && asset.status === 'approved')
    .filter((asset) => !query.trim() || `${asset.title} ${asset.alt}`.toLowerCase().includes(query.trim().toLowerCase()))
  const aspectClass = aspect === 'square' ? 'aspect-square' : aspect === 'portrait' ? 'aspect-[4/5]' : 'aspect-video'
  return (
    <Modal open={open} onClose={onClose} title={multiple ? 'Choose gallery images' : 'Choose media'} wide>
      <div className="space-y-3">
        <div className="relative">
          <Search className="absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-faint" />
          <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search approved media" className="field h-9 pl-8 text-[12px]" />
        </div>
        {assets.length === 0 ? <Empty title="No approved media" body="Upload an image or wait for admin approval." /> : (
          <div className="grid max-h-[55vh] grid-cols-2 gap-2 overflow-y-auto sm:grid-cols-4">
            {assets.map((asset) => {
              const isSelected = selected.includes(asset.id)
              return (
                <button key={asset.id} type="button" onClick={() => {
                  if (!multiple && onSelect) { onSelect(asset); return }
                  setSelected((current) => isSelected ? current.filter((id) => id !== asset.id) : [...current, asset.id])
                }} className={`relative overflow-hidden rounded-[9px] border-2 text-left ${isSelected ? 'border-accent' : 'border-transparent'}`}>
                  <MediaImage src={asset.url ?? `media:${asset.id}`} alt={asset.alt} className={`${aspectClass} w-full object-cover`} />
                  <span className="absolute inset-x-0 bottom-0 truncate bg-black/55 px-1.5 py-1 text-[9px] text-white">{asset.title}</span>
                  {asset.scope === 'central' && <span className="absolute left-1 top-1 rounded bg-white/90 px-1 py-0.5 text-[8px] font-medium text-ink">central</span>}
                  {isSelected && <span className="absolute right-1 top-1 grid size-5 place-items-center rounded-full bg-accent text-white"><Check className="size-3" /></span>}
                </button>
              )
            })}
          </div>
        )}
        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          {multiple && <Button disabled={selected.length === 0} onClick={() => { onSelectMany?.(assets.filter((asset) => selected.includes(asset.id))); onClose() }}>Add {selected.length || ''} images</Button>}
        </div>
      </div>
    </Modal>
  )
}

export function StoreBlocksEditor({ blocks, onChange, slug }: { blocks: LandingBlock[]; onChange: (blocks: LandingBlock[]) => void; slug: string }) {
  const [dragIndex, setDragIndex] = useState<number | null>(null)
  const [openAdd, setOpenAdd] = useState(false)
  const update = (id: string, content: Record<string, string>) => onChange(blocks.map((block) => block.id === id ? { ...block, content: { ...block.content, ...content } } : block))
  const move = (index: number, delta: number) => {
    const target = index + delta
    if (target < 0 || target >= blocks.length) return
    const next = [...blocks]
    const [item] = next.splice(index, 1)
    next.splice(target, 0, item)
    onChange(next)
  }
  const add = (type: LandingBlock['type']) => {
    const defaults: Record<string, Record<string, string>> = {
      hero: { heading: 'A strong promise', subheading: 'One sentence of support.', image: '', ctaLabel: 'Shop the edit', ctaUrl: `/s/${slug}` },
      gallery: { heading: 'From the collection', subheading: 'A closer look at the details.', assetIds: '' },
      video: { heading: 'See it in motion', body: 'A product demonstration or introduction.', youtubeUrl: '' },
      promo: { heading: 'A reason to buy today', body: 'Explain the offer without fake urgency.', image: '', ctaLabel: 'Browse the shop', ctaUrl: `/s/${slug}` },
      text: { heading: 'A section heading', body: 'Write a short, specific paragraph for your customer.' },
    }
    onChange([...blocks, { id: uid('blk'), type, content: defaults[type] ?? {} }])
    setOpenAdd(false)
  }
  return (
    <div className="space-y-2">
      {blocks.length === 0 && <p className="rounded-[8px] border border-dashed border-line px-3 py-5 text-center text-[11px] text-muted">No homepage sections yet. Add a hero, gallery, video, promotion or text section.</p>}
      {blocks.map((block, index) => (
        <div
          key={block.id}
          draggable
          onDragStart={() => setDragIndex(index)}
          onDragOver={(event) => event.preventDefault()}
          onDrop={() => { if (dragIndex == null || dragIndex === index) return; const next = [...blocks]; const [item] = next.splice(dragIndex, 1); next.splice(index, 0, item); onChange(next); setDragIndex(null) }}
          onDragEnd={() => setDragIndex(null)}
          className={`rounded-[10px] border bg-surface p-2.5 ${dragIndex === index ? 'border-accent opacity-60' : 'border-line'}`}
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5"><GripVertical className="size-3.5 cursor-grab text-faint" /><Badge>{block.type}</Badge><span className="text-[9px] text-faint">drag to reorder</span></div>
            <div className="flex gap-0.5">
              <Button size="sm" variant="ghost" disabled={index === 0} onClick={() => move(index, -1)}><ArrowUp className="size-3" /></Button>
              <Button size="sm" variant="ghost" disabled={index === blocks.length - 1} onClick={() => move(index, 1)}><ArrowDown className="size-3" /></Button>
              <Button size="sm" variant="ghost" onClick={() => onChange(blocks.filter((item) => item.id !== block.id))}><Trash2 className="size-3" /></Button>
            </div>
          </div>
          <div className="mt-2 grid gap-2 sm:grid-cols-2">
            {(['hero', 'gallery', 'video', 'promo', 'text'] as LandingBlock['type'][]).includes(block.type) && <Field label="Section heading" value={block.content.heading ?? ''} onChange={(value) => update(block.id, { heading: value })} className="sm:col-span-2" />}
            {(block.type === 'hero' || block.type === 'gallery') && <Field label="Subheading" value={block.content.subheading ?? ''} onChange={(value) => update(block.id, { subheading: value })} className="sm:col-span-2" />}
            {(block.type === 'video' || block.type === 'promo' || block.type === 'text') && <TextArea label="Body" value={block.content.body ?? ''} onChange={(value) => update(block.id, { body: value })} />}
            {(block.type === 'hero' || block.type === 'promo') && <MediaField label="Section image" value={block.content.image ?? ''} onChange={(value) => update(block.id, { image: value })} />}
            {block.type === 'gallery' && <div className="sm:col-span-2"><MediaGalleryEditor values={(block.content.assetIds ?? '').split(',').filter(Boolean)} onChange={(values) => update(block.id, { assetIds: joinAssetRefs(values) })} /></div>}
            {block.type === 'video' && (
              <div className="sm:col-span-2">
                <Field label="YouTube URL" value={block.content.youtubeUrl ?? ''} onChange={(value) => update(block.id, { youtubeUrl: value })} />
                {block.content.youtubeUrl && <div className="mt-1.5 max-w-md"><YouTubeEmbed url={block.content.youtubeUrl} title={block.content.heading || 'Video preview'} /></div>}
              </div>
            )}
            {(block.type === 'hero' || block.type === 'promo') && (
              <>
                <Field label="Button label" value={block.content.ctaLabel ?? ''} onChange={(value) => update(block.id, { ctaLabel: value })} />
                <Field label="Button URL" value={block.content.ctaUrl ?? ''} onChange={(value) => update(block.id, { ctaUrl: value })} placeholder={`/s/${slug}`} />
              </>
            )}
          </div>
        </div>
      ))}
      <Button size="sm" variant="secondary" onClick={() => setOpenAdd(true)}><Plus className="size-3.5" /> Add homepage section</Button>
      <Modal open={openAdd} onClose={() => setOpenAdd(false)} title="Add homepage section">
        <div className="grid grid-cols-2 gap-2">
          {(['hero', 'gallery', 'video', 'promo', 'text'] as LandingBlock['type'][]).map((type) => (
            <button key={type} type="button" onClick={() => add(type)} className="rounded-[9px] border border-line bg-surface p-3 text-left hover:border-fg">
              <span className="flex items-center gap-1.5 text-[12px] font-medium"><Film className={type === 'video' ? 'size-3.5' : 'hidden'} /><ImageIcon className={type !== 'video' ? 'size-3.5' : 'hidden'} />{type}</span>
              <span className="mt-1 block text-[10px] leading-relaxed text-muted">{type === 'hero' ? 'Large banner with headline and call to action' : type === 'gallery' ? 'Selected images in a responsive grid' : type === 'video' ? 'Secure YouTube product or brand video' : type === 'promo' ? 'Image-led promotion with a link' : 'Heading and body copy'}</span>
            </button>
          ))}
        </div>
      </Modal>
    </div>
  )
}

export function MediaPickerButton({ label = 'Media library', onClick }: { label?: string; onClick: () => void }) {
  return <Button size="sm" variant="secondary" onClick={onClick}><ImageIcon className="size-3.5" /> {label}</Button>
}
