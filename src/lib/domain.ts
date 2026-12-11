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
  organizer: Pick<Profile, 'id' | 'display_name' | 'avatar_path' | 'member_type' | 'is_demo'> & {
    organizers: Pick<Organizer, 'verified' | 'title'> | null
  }
  club: { name: string; source_url: string | null } | null
}

export const ACTIVITY_SELECT =
  '*, organizer:profiles!activities_organizer_id_fkey(id, display_name, avatar_path, member_type, is_demo, organizers!organizers_user_id_fkey(verified, title)), club:clubs(name, source_url)'

/** Category identity: icon + the palette pair used for its generative cover. */
export const CATEGORIES: { id: Category; icon: LucideIcon; bg: string; fg: string; accent: string }[] = [
  { id: 'sports', icon: Bike, bg: '#DDF77A', fg: '#191919', accent: '#7047EB' },
  { id: 'gaming', icon: Gamepad2, bg: '#7047EB', fg: '#FFFEFA', accent: '#DDF77A' },
  { id: 'music', icon: Music2, bg: '#191919', fg: '#FFFEFA', accent: '#FF7A59' },
  { id: 'social', icon: PartyPopper, bg: '#FF7A59', fg: '#191919', accent: '#FFFEFA' },
  { id: 'food', icon: UtensilsCrossed, bg: '#FFE3DA', fg: '#191919', accent: '#FF7A59' },
  { id: 'education', icon: GraduationCap, bg: '#E0EFFF', fg: '#191919', accent: '#7047EB' },
  { id: 'language_exchange', icon: Languages, bg: '#8EC5FF', fg: '#191919', accent: '#191919' },
  { id: 'creative', icon: Palette, bg: '#EBE5FD', fg: '#191919', accent: '#FF7A59' },
  { id: 'volunteering', icon: HandHeart, bg: '#B9DC3C', fg: '#191919', accent: '#FFFEFA' },
  { id: 'campus_life', icon: School, bg: '#EFECE2', fg: '#191919', accent: '#7047EB' },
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
