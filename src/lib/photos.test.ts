import { describe, expect, it } from 'vitest'
import { photoFor, PHOTOS } from './photos'

describe('photoFor', () => {
  it('matches activity titles to meaningful photos', () => {
    expect(photoFor('gaming', 'Board games & Mario Kart')).toBe(PHOTOS.gaming) // regression: "Kart" contains "art"
    expect(photoFor('creative', 'Zine-making afternoon')).toBe(PHOTOS.painting)
    expect(photoFor('creative', 'Art club open studio')).toBe(PHOTOS.painting)
    expect(photoFor('sports', 'Sunset badminton doubles')).toBe(PHOTOS.badminton)
    expect(photoFor('language_exchange', 'Thai–English coffee exchange')).toBe(PHOTOS.cafe)
  })
  it('falls back to a stable photo from the category', () => {
    const a = photoFor('volunteering', 'Something new', 'id-1')
    expect(photoFor('volunteering', 'Something new', 'id-1')).toBe(a)
    expect([PHOTOS.volunteers, PHOTOS.cleanup]).toContain(a)
  })
})
