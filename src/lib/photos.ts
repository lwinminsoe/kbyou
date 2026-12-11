import type { Category } from './domain'

/**
 * Rights-cleared photography: free Unsplash License (https://unsplash.com/license; free photos only —
 * Unsplash+ is not used). Optimized WebP copies are self-hosted in public/photos/<key>-<600|1400>.webp, so the
 * app does not depend on a third-party CDN. Photos are illustrative and do not show KBU students.
 * Sources and photographers are recorded in docs/ASSETS.md.
 */
export type Photo = { key: string; id: string; by: string; page: string; alt: string; focus: string }

const P = (id: string, by: string, page: string, alt: string, focus = '50% 50%') =>
  ({ key: '', id, by, page: `https://unsplash.com/photos/${page}`, alt, focus })

export const PHOTOS = {
  badminton: P('photo-1626224583764-f87db24ac4ea', 'Muktasim Azlan', 'rjWfNR_AC5g', 'Badminton player jumping for a smash on an indoor court', '55% 18%'),
  basketball: P('photo-1636662978233-bbaf957292c9', 'Lukas Janßen', 'Y36pAJTt-CY', 'Friends playing street basketball on a blue court'),
  basketball2: P('photo-1594623274890-6b45ce7cf44a', 'Tim Mossholder', '8BDsISuooUQ', 'Pickup basketball game by the sea'),
  football: P('photo-1676444920926-c8a084ec4003', 'Attareza Naufal', 'ne_NY-kLJig', 'Young players in a futsal match on an outdoor court'),
  jam: P('photo-1758272134258-293041d597f9', 'Vitaly Gariev', 'FNyAbCkd6Tk', 'Friends on a rooftop playing guitar and singing'),
  guitar: P('photo-1758525864139-831170f711fa', 'Vitaly Gariev', 'iEFhO20U3u8', 'Two friends learning guitar together'),
  selfie: P('photo-1758270705555-015de348a48a', 'Vitaly Gariev', 'kL58N0MRNY8', 'Students taking a selfie in a lecture hall'),
  gaming: P('photo-1758525862515-9b19def6175a', 'Vitaly Gariev', 'y2sYCmdgaPM', 'Two friends playing video games on a couch'),
  cafe: P('photo-1790749870955-3d734399d9d5', 'Vitaly Gariev', 'U3BnuvbkW14', 'Friends laughing over coffee in a café'),
  talk: P('photo-1758274252296-a63b1d7d4bb8', 'Vitaly Gariev', '9ZNNeEUM7Q4', 'Two people in conversation at an outdoor café table'),
  study: P('photo-1531496378573-7be09a2697d8', 'Mimi Thian', '54uolC2jjm4', 'Two students working together at a laptop'),
  study2: P('photo-1758270704534-fd9715bffc0e', 'Vitaly Gariev', 'QCNJ3xGnFR4', 'Students sharing notes and phones in class'),
  painting: P('photo-1770739879041-22f0dfc37301', 'Júlia Assis', 'D9xb8dJYp5E', 'People painting together at an outdoor art class'),
  studio: P('photo-1758522274945-7f000385a3dd', 'Vitaly Gariev', 'blKU4JXultQ', 'People painting in a bright art studio'),
  volunteers: P('photo-1758599669406-d5179ccefcb9', 'Vitaly Gariev', 'NGdaKKVt4w0', 'Smiling volunteers holding bags after a clean-up'),
  cleanup: P('photo-1758599668429-121d54188b9c', 'Vitaly Gariev', 'U20gjfPjtuI', 'Volunteers picking up litter in a park'),
  nightmarket: P('photo-1628324716243-0c9c29971a58', 'Streets of Food', 'tzpyIQ7tsHs', 'Busy night market with street food stalls'),
  streetfood: P('photo-1552912470-ee2e96439539', 'Vernon Raineil Cenzon', 'QAkqxrH6mvc', 'Street food being cooked at a market stall'),
  crowd: P('photo-1780893006073-2f914b1ae832', 'jason hu', 'JSdDBJQlFNg', 'A large group of students gathered outdoors'),
} satisfies Record<string, Photo>
for (const [k, v] of Object.entries(PHOTOS)) v.key = k

const BY_CATEGORY: Record<Category, Photo[]> = {
  sports: [PHOTOS.badminton, PHOTOS.basketball, PHOTOS.football],
  gaming: [PHOTOS.gaming],
  music: [PHOTOS.jam, PHOTOS.guitar],
  social: [PHOTOS.cafe, PHOTOS.jam, PHOTOS.selfie],
  food: [PHOTOS.nightmarket, PHOTOS.streetfood],
  education: [PHOTOS.study, PHOTOS.study2],
  language_exchange: [PHOTOS.talk, PHOTOS.cafe],
  creative: [PHOTOS.painting, PHOTOS.studio],
  volunteering: [PHOTOS.volunteers, PHOTOS.cleanup],
  campus_life: [PHOTOS.selfie, PHOTOS.crowd],
}

const KEYWORDS: [RegExp, Photo][] = [
  [/badminton|แบด/i, PHOTOS.badminton],
  [/basketball|บาส/i, PHOTOS.basketball],
  [/futsal|football|soccer|ฟุต/i, PHOTOS.football],
  [/guitar|jam|band|ดนตรี/i, PHOTOS.jam],
  [/coffee|café|cafe|กาแฟ/i, PHOTOS.cafe],
  [/study|exam|midterm|ติว/i, PHOTOS.study],
  [/food|street|อาหาร/i, PHOTOS.nightmarket],
  [/zine|paint|draw|\bart(s|ist)?\b|workshop/i, PHOTOS.painting], // whole word: "Mario Kart" is not art
  [/clean|volunteer|จิตอาสา/i, PHOTOS.volunteers],
  [/photo|selfie|walk/i, PHOTOS.selfie],
  [/game|mario|board/i, PHOTOS.gaming],
]

function hash(s: string) {
  let h = 2166136261
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619)
  return h >>> 0
}

/** The most relevant photo for an activity: title keywords first, then a stable pick from its category. */
export function photoFor(category: Category, title = '', seed = title): Photo {
  const hit = KEYWORDS.find(([re]) => re.test(title))
  if (hit) return hit[1]
  const pool = BY_CATEGORY[category]
  return pool[hash(seed) % pool.length]
}

/** Self-hosted, pre-optimized sizes. `w` picks the nearest stored width. */
export function photoSrc(p: Photo, w = 1400) {
  return `/photos/${p.key}-${w <= 600 ? 600 : 1400}.webp`
}
export function photoSrcSet(p: Photo) {
  return `/photos/${p.key}-600.webp 600w, /photos/${p.key}-1400.webp 1400w`
}
