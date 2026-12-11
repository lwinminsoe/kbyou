import {
  Bike, Gamepad2, Music2, PartyPopper, UtensilsCrossed, GraduationCap, Languages, Palette, HandHeart, School,
  type LucideIcon,
} from 'lucide-react'
import type { Database } from './database.types'

type Tables = Database['public']['Tables']
type Enums = Database['public']['Enums']
type Fns = Database['public']['Functions']

export type Profile = Tables['profiles']['Row']
export type ComfortPrefs = Tables['comfort_prefs']['Row']
export type Activity = Tables['activities']['Row']
export type JoinRequest = Tables['activity_join_requests']['Row']
export type Organizer = Tables['organizers']['Row']
export type Message = Tables['messages']['Row']
export type Notification = Tables['notifications']['Row']
export type BuddyRequest = Tables['buddy_requests']['Row']
export type Report = Tables['reports']['Row']
export type Category = Enums['activity_category']
export type MemberType = Enums['member_type']
export type GroupSize = Enums['group_size_pref']
export type PersonCard = Fns['suggest_buddies']['Returns'][number]
export type ActivityBuddy = Fns['activity_buddies']['Returns'][number]
export type ChatSummary = Fns['my_chats']['Returns'][number]

export type ActivityWithOrganizer = Activity & {
  organizer: Pick<Profile, 'id' | 'display_name' | 'avatar_path' | 'member_type' | 'identity_verified' | 'is_demo'> & {
    organizers: Pick<Organizer, 'verified' | 'title'> | null
  }
  club: { name: string; source_url: string | null } | null
}

export const ACTIVITY_SELECT =
  '*, organizer:profiles!activities_organizer_id_fkey(id, display_name, avatar_path, member_type, identity_verified, is_demo, organizers!organizers_user_id_fkey(verified, title)), club:clubs(name, source_url)'

export type CoverPattern = 'rays' | 'grid' | 'waves' | 'dots' | 'stripes' | 'ruled' | 'halves' | 'arcs'

/** Category identity: icon + orange-family palette + pattern for its generative poster cover. */
export const CATEGORIES: { id: Category; icon: LucideIcon; bg: string; fg: string; sun: string; pattern: CoverPattern }[] = [
  { id: 'sports', icon: Bike, bg: '#F45C19', fg: '#181818', sun: '#FFDCC6', pattern: 'rays' },
  { id: 'gaming', icon: Gamepad2, bg: '#181818', fg: '#FFDCC6', sun: '#F45C19', pattern: 'grid' },
  { id: 'music', icon: Music2, bg: '#FFDCC6', fg: '#181818', sun: '#F45C19', pattern: 'waves' },
  { id: 'social', icon: PartyPopper, bg: '#F45C19', fg: '#181818', sun: '#FFF9F2', pattern: 'dots' },
  { id: 'food', icon: UtensilsCrossed, bg: '#FFF9F2', fg: '#181818', sun: '#F45C19', pattern: 'stripes' },
  { id: 'education', icon: GraduationCap, bg: '#FFFFFF', fg: '#181818', sun: '#F45C19', pattern: 'ruled' },
  { id: 'language_exchange', icon: Languages, bg: '#181818', fg: '#FFDCC6', sun: '#F45C19', pattern: 'halves' },
  { id: 'creative', icon: Palette, bg: '#FFDCC6', fg: '#181818', sun: '#F45C19', pattern: 'dots' },
  { id: 'volunteering', icon: HandHeart, bg: '#F45C19', fg: '#181818', sun: '#FFDCC6', pattern: 'arcs' },
  { id: 'campus_life', icon: School, bg: '#FFEDE0', fg: '#181818', sun: '#F45C19', pattern: 'grid' },
]
export const categoryMeta = (c: Category) => CATEGORIES.find((x) => x.id === c) ?? CATEGORIES[0]

/** Display names live in i18n.languageName(). */
export const LANGUAGE_CODES = ['th', 'en', 'zh', 'my', 'ja', 'ko', 'vi', 'lo', 'km', 'id', 'es', 'fr']

export const AVAILABILITY = ['weekday_morning', 'weekday_afternoon', 'weekday_evening', 'weekend'] as const
export const GROUP_SIZES: GroupSize[] = ['small', 'medium', 'large', 'any']
export const MBTI = ['INTJ','INTP','ENTJ','ENTP','INFJ','INFP','ENFJ','ENFP','ISTJ','ISFJ','ESTJ','ESFJ','ISTP','ISFP','ESTP','ESFP']
export const ZODIAC = ['aries','taurus','gemini','cancer','leo','virgo','libra','scorpio','sagittarius','capricorn','aquarius','pisces']

export const FACULTIES = [
  'Business Administration', 'Accountancy', 'Communication Arts', 'Engineering', 'Information Technology',
  'Liberal Arts', 'Law', 'Political Science', 'Fine and Applied Arts', 'Architecture', 'Tourism and Hospitality',
  'Public Health', 'Other',
]

export const spotsLeft = (a: Pick<Activity, 'capacity' | 'approved_count'>) => Math.max(a.capacity - a.approved_count, 0)
export const isPast = (a: Pick<Activity, 'ends_at'>) => new Date(a.ends_at).getTime() < Date.now()
