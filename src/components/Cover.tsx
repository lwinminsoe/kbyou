import { useState } from 'react'
import { clsx } from 'clsx'
import type { Category } from '../lib/domain'
import { photoFor, photoSrc, photoSrcSet, type Photo } from '../lib/photos'
import { publicFileUrl } from '../lib/supabase'

/**
 * Activity image. An organizer's uploaded cover wins; otherwise a rights-cleared photo chosen for the
 * activity's title/category. Fades in when loaded over a warm placeholder (no layout shift: parent sets the ratio).
 */
export function Cover({ id, category, title, coverPath, className, ratio = 16 / 10, sizes = '(min-width: 1024px) 33vw, 100vw', eager = false }: {
  id: string; category: Category; title?: string; coverPath?: string | null; className?: string
  ratio?: number; sizes?: string; eager?: boolean
}) {
  const uploaded = publicFileUrl('covers', coverPath)
  const photo: Photo = photoFor(category, title ?? '', id)
  const [loaded, setLoaded] = useState(false)
  return (
    <div aria-hidden className={clsx('relative h-full w-full overflow-hidden bg-peach', className)}>
      <img
        src={uploaded ?? photoSrc(photo, 800, Math.round(800 / ratio))}
        srcSet={uploaded ? undefined : photoSrcSet(photo, ratio)}
        sizes={uploaded ? undefined : sizes}
        alt=""
        loading={eager ? 'eager' : 'lazy'}
        decoding="async"
        onLoad={() => setLoaded(true)}
        className={clsx('h-full w-full object-cover transition-[opacity,transform] duration-700 ease-out', loaded ? 'opacity-100' : 'opacity-0')}
      />
    </div>
  )
}
