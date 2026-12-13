import { useState } from 'react'
import { clsx } from 'clsx'
import type { Category } from '../lib/domain'
import { photoFor, photoSrc, photoSrcSet, type Photo } from '../lib/photos'
import { publicFileUrl } from '../lib/supabase'
import { SunMark } from './ui'

/**
 * A photo that never shows a broken-image icon or a blank panel:
 * warm placeholder while loading → fade in when loaded → branded fallback if it fails.
 */
export function PhotoImg({ photo, src, sizes = '100vw', eager = false, className, imgClassName, alt = '' }: {
  photo?: Photo; src?: string | null; sizes?: string; eager?: boolean; className?: string; imgClassName?: string; alt?: string
}) {
  const [state, setState] = useState<'loading' | 'loaded' | 'error'>('loading')
  const url = src ?? (photo ? photoSrc(photo) : null)
  return (
    // `relative` only when the caller has not positioned it (e.g. `absolute inset-0` backgrounds), otherwise it would win.
    <div className={clsx(!/\b(absolute|fixed|sticky)\b/.test(className ?? '') && 'relative', 'h-full w-full overflow-hidden bg-peach', className)} data-photo-state={url ? state : 'error'}>
      {url && state !== 'error' && (
        <img
          src={url}
          srcSet={!src && photo ? photoSrcSet(photo) : undefined}
          sizes={!src && photo ? sizes : undefined}
          alt={alt}
          loading={eager ? 'eager' : 'lazy'}
          decoding="async"
          onLoad={() => setState('loaded')}
          onError={() => setState('error')}
          style={photo && !src ? { objectPosition: photo.focus } : undefined}
          className={clsx('h-full w-full object-cover transition-[opacity,transform] duration-700 ease-out', state === 'loaded' ? 'opacity-100' : 'opacity-0', imgClassName)}
        />
      )}
      {(state === 'error' || !url) && (
        <div className="absolute inset-0 flex items-center justify-center bg-[linear-gradient(135deg,#ffdcc6,#ffede0)]" aria-hidden>
          <SunMark className="h-1/3 max-h-24 w-1/3 max-w-24 opacity-80" />
        </div>
      )}
    </div>
  )
}

/** Activity image: an organizer's uploaded cover wins; otherwise the photo chosen for its title/category. */
export function Cover({ id, category, title, coverPath, className, sizes = '(min-width: 1024px) 33vw, 100vw', eager = false }: {
  id: string; category: Category; title?: string; coverPath?: string | null; className?: string; ratio?: number; sizes?: string; eager?: boolean
}) {
  const uploaded = publicFileUrl('covers', coverPath)
  return <PhotoImg photo={uploaded ? undefined : photoFor(category, title ?? '', id)} src={uploaded} sizes={sizes} eager={eager} className={className} />
}
