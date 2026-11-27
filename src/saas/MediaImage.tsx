import { Play } from 'lucide-react'
import { useEffect, useState, type ImgHTMLAttributes } from 'react'

import { useSaas } from './context'
import { youtubeId } from './engine'
import {
  mediaIdFromRef,
  resolveAssetUrl,
  youtubeEmbedUrl,
  youtubeThumbnail,
} from './media'

const TRANSPARENT = 'data:image/gif;base64,R0lGODlhAQABAAD/ACwAAAAAAQABAAACADs='

export function MediaImage({
  src, alt = '', className, ...rest
}: Omit<ImgHTMLAttributes<HTMLImageElement>, 'src'> & { src?: string }) {
  const { state } = useSaas()
  const [url, setUrl] = useState<string | undefined>(() => src && !mediaIdFromRef(src) ? src : undefined)

  useEffect(() => {
    let alive = true
    const id = mediaIdFromRef(src)
    if (!id) {
      setUrl(src)
      return
    }
    const asset = state.mediaAssets.find((item) => item.id === id)
    if (!asset) {
      setUrl(undefined)
      return
    }
    void resolveAssetUrl(asset).then((resolved) => {
      if (alive) setUrl(resolved)
    })
    return () => { alive = false }
  }, [src, state.mediaAssets])

  return (
    <img
      {...rest}
      src={url ?? TRANSPARENT}
      alt={alt}
      className={className}
      data-media-pending={!url ? 'true' : undefined}
      style={{ ...rest.style, opacity: url ? rest.style?.opacity : 0 }}
    />
  )
}

export function YouTubeEmbed({
  url, title, className, posterClassName,
}: { url: string; title: string; className?: string; posterClassName?: string }) {
  const [playing, setPlaying] = useState(false)
  const [failed, setFailed] = useState(false)
  const videoId = youtubeId(url)
  if (!videoId) {
    return (
      <div className={`grid place-items-center rounded-[12px] border border-dashed border-line bg-surface-2 p-5 text-center text-[11px] text-muted ${className ?? ''}`}>
        This video URL is not valid. Paste a YouTube watch, share, Shorts or embed link.
      </div>
    )
  }
  if (playing) {
    return (
      <div className={`overflow-hidden rounded-[12px] bg-black ${className ?? ''}`}>
        <iframe
          src={`${youtubeEmbedUrl(videoId)}&autoplay=1`}
          title={title}
          className="aspect-video w-full"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          referrerPolicy="strict-origin-when-cross-origin"
          allowFullScreen
        />
      </div>
    )
  }
  return (
    <button
      type="button"
      onClick={() => setPlaying(true)}
      className={`group relative block aspect-video w-full overflow-hidden rounded-[12px] bg-ink text-left ${className ?? ''}`}
      aria-label={`Play ${title}`}
    >
      {!failed && (
        <img
          src={youtubeThumbnail(videoId)}
          alt=""
          loading="lazy"
          className={`h-full w-full object-cover opacity-85 transition-transform duration-500 group-hover:scale-[1.02] ${posterClassName ?? ''}`}
          onError={() => setFailed(true)}
        />
      )}
      {failed && <span className="absolute inset-0 grid place-items-center bg-gradient-to-br from-[#2d2921] to-[#11100d] text-[11px] text-white/60">YouTube preview</span>}
      <span className="absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-transparent" />
      <span className="absolute left-3 top-3 rounded-full bg-black/55 px-2 py-0.5 text-[9px] font-medium uppercase tracking-[0.12em] text-white/80">YouTube</span>
      <span className="absolute inset-0 grid place-items-center">
        <span className="grid size-12 place-items-center rounded-full bg-white/95 text-ink shadow-lift transition-transform group-hover:scale-105">
          <Play className="ml-0.5 size-5 fill-current" />
        </span>
      </span>
      <span className="absolute inset-x-3 bottom-2 line-clamp-1 text-[11px] font-medium text-white">{title}</span>
    </button>
  )
}
