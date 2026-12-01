/**
 * SEASONAL RITUALS
 *
 * The spirit of each season, the way people actually live it, as a one-line
 * story and a small ritual the visitor can take part in:
 *
 * - Christmas: the Filipino parol, a star lantern that stands for hope; one
 *   light for each of the nine nights of Simbang Gabi (16–24 December).
 * - New Year: Media Noche, where Filipino families set out 12 round fruits,
 *   one for each month; twelve wishes, each a firework.
 * - Lunar New Year: lanterns carrying wishes (恭喜发财, 身体健康, 万事如意…)
 *   into the year of that zodiac animal.
 * - Winter: hygge, the warmth people make together in the long dark (the
 *   word shares its root with "hug"); the visitor's warmth melts the frost.
 * - Summer: tōrō nagashi, paper lanterns floated on the water during Obon,
 *   today often carrying a wish.
 * - Halloween: Samhain, when lanterns were set out to guide spirits home;
 *   the visitor carries a lantern and lights the jack-o'-lanterns.
 * - Autumn: the Mid-Autumn full moon, which means reunion.
 * - Thanksgiving: gratitude, the heart of harvest festivals everywhere,
 *   said in many languages.
 * - Spring: hanami, cherry blossoms loved because they don't last.
 * - Easter: eggs as new life, hidden on the page to be found.
 * - Valentine's: love, in many languages.
 */

// Thank you, starting at home
const THANKS = [
  ['Salamat', 'Filipino'], ['Thank you', 'English'], ['Gracias', 'Spanish'], ['Arigatō', 'Japanese'],
  ['Merci', 'French'], ['Danke', 'German'], ['谢谢', 'Chinese'], ['감사합니다', 'Korean'], ['Grazie', 'Italian'],
  ['Obrigado', 'Portuguese'], ['Shukran', 'Arabic'], ['Dhanyavaad', 'Hindi'], ['Asante', 'Swahili'],
  ['Terima kasih', 'Malay'], ['Cảm ơn', 'Vietnamese'], ['Tack', 'Swedish'], ['Kiitos', 'Finnish'], ['Mahalo', 'Hawaiian'],
]

const LOVE = [
  ['Pag-ibig', 'Filipino'], ['Love', 'English'], ['Amor', 'Spanish'], ['愛', 'Japanese'], ['Amour', 'French'],
  ['사랑', 'Korean'], ['Liebe', 'German'], ['Amore', 'Italian'], ['爱', 'Chinese'], ['Kärlek', 'Swedish'], ['Upendo', 'Swahili'],
]

// Lunar New Year wishes (吉祥话, "auspicious words")
const LUNAR_WISHES = [
  ['恭喜发财', 'Prosperity'], ['身体健康', 'Good health'], ['万事如意', 'All goes well'], ['心想事成', 'Dreams come true'],
  ['平安喜乐', 'Peace and joy'], ['步步高升', 'Rising higher'], ['笑口常开', 'Always smiling'],
]

// Wishes for lanterns on summer water
const WATER_WISHES = ['Peace', 'Family', 'Rest', 'Health', 'Gratitude', 'Joy', 'Home', 'Courage', 'Calm', 'Love']

/* ── Dates ── */

// Lunar New Year: first day and the zodiac animal of the year that starts then
const LUNAR_YEARS = [
  ['2025-01-29', 'Snake'], ['2026-02-17', 'Horse'], ['2027-02-06', 'Goat'], ['2028-01-26', 'Monkey'],
  ['2029-02-13', 'Rooster'], ['2030-02-03', 'Dog'], ['2031-01-23', 'Pig'],
]

function localDate(iso) {
  const [y, m, d] = iso.split('-').map(Number)
  return new Date(y, m - 1, d)
}

/** The zodiac year being celebrated around a date, and whether it has begun. */
export function lunarYear(date = new Date()) {
  const upcoming = LUNAR_YEARS.find(([iso]) => localDate(iso) > date)
  const current = [...LUNAR_YEARS].reverse().find(([iso]) => localDate(iso) <= date)
  // Before the new moon in the new-year season, look ahead to the coming animal
  if (upcoming && (localDate(upcoming[0]) - date) / 86400000 <= 40) {
    return { animal: upcoming[1], begins: localDate(upcoming[0]), started: false }
  }
  return current ? { animal: current[1], begins: localDate(current[0]), started: true } : null
}

/** Nights of Simbang Gabi kept so far (16–24 December): 0 to 9. */
export function simbangGabiNights(date = new Date()) {
  if (date.getMonth() !== 11) return date.getMonth() === 0 ? 9 : 0
  return Math.max(0, Math.min(9, date.getDate() - 15))
}

/** Days until 1 January, in December; otherwise null. */
export function daysToNewYear(date = new Date()) {
  if (date.getMonth() !== 11) return null
  const next = new Date(date.getFullYear() + 1, 0, 1)
  const today = new Date(date.getFullYear(), date.getMonth(), date.getDate())
  return Math.round((next - today) / 86400000)
}

/**
 * A season's ritual. `kind` is what the visitor does; `story` explains what the
 * season means; `invite` says how to take part; `action` names the button that
 * does it for keyboard and screen-reader users.
 */
export function ritualFor(season, date = new Date(), { touch = false } = {}) {
  const tap = touch ? 'Tap' : 'Click'
  switch (season) {
    case 'christmas': {
      const nights = simbangGabiNights(date)
      const lights =
        nights === 0
          ? 'From 16 December it lights up night by night for the nine nights of Simbang Gabi.'
          : nights < 9
            ? `One light for each night of Simbang Gabi: ${nights} of 9 lit.`
            : 'All nine nights of Simbang Gabi are lit. Maligayang Pasko!'
      return {
        kind: 'parol',
        label: 'Maligayang Pasko',
        story: `In the Philippines, the parol star lantern means hope. ${lights}`,
        invite: `${tap} the star to change its light.`,
        action: 'Change the light',
        nights,
      }
    }
    case 'new_year':
    case 'newyear': {
      const days = daysToNewYear(date)
      return {
        kind: 'firework',
        label: 'Manigong Bagong Taon',
        story:
          (days ? `${days} ${days === 1 ? 'day' : 'days'} to ${date.getFullYear() + 1}. ` : '') +
          'At Media Noche, Filipino families set out 12 round fruits, one for each month.',
        invite: `Make 12 wishes: ${tap.toLowerCase()} the sky.`,
        action: 'Make a wish',
        goal: 12,
        doneText: 'Twelve wishes made, one for every month. Happy New Year!',
      }
    }
    case 'cny': {
      const year = lunarYear(date)
      const yearText = year
        ? year.started
          ? `Year of the ${year.animal}.`
          : `The Year of the ${year.animal} begins on ${year.begins.toLocaleDateString(undefined, { day: 'numeric', month: 'long' })}.`
        : ''
      return {
        kind: 'lantern',
        label: '新年快乐',
        story: `${yearText} Lanterns carry wishes up into the new year.`.trim(),
        invite: `${tap} the sky to release one.`,
        action: 'Release a lantern',
        words: LUNAR_WISHES,
      }
    }
    case 'winter':
      return {
        kind: 'frost',
        label: 'Hygge',
        story: 'The Danish word for the warmth we make together in the long dark. It shares a root with “hug”.',
        invite: touch ? 'Touch the frost to melt it.' : 'Move your cursor to melt the frost.',
        action: 'Warm the window',
      }
    case 'summer':
      return {
        kind: 'float',
        label: 'Tōrō nagashi',
        story: 'At the end of Obon in Japan, paper lanterns are set on the water to guide ancestors’ spirits back; many now carry a wish.',
        invite: `${tap} the sea to set one afloat.`,
        action: 'Float a lantern',
        words: WATER_WISHES.map((w) => [w, '']),
      }
    case 'halloween':
      return {
        kind: 'lantern-light',
        label: 'Samhain',
        story: 'Long before pumpkins, carved lanterns were set out to guide spirits home.',
        invite: touch ? 'Tap the hills to light all five.' : 'Carry your light over the hills to light all five.',
        action: 'Light a lantern',
        goal: 5,
        doneText: 'All five lanterns are lit. Happy Halloween!',
      }
    case 'autumn':
    case 'fall':
      return {
        kind: 'gust',
        piece: 'leaves',
        label: 'Harvest moon',
        story: 'At Mid-Autumn, the full moon means reunion: families come home to each other.',
        invite: `${tap} to scatter the leaves.`,
        action: 'Scatter the leaves',
      }
    case 'thanksgiving':
      return {
        kind: 'thanks',
        label: 'Salamat',
        story: 'Every harvest festival, from Chuseok to Pongal to Thanksgiving, is a way of saying thank you.',
        invite: `${tap} to say it in another language.`,
        action: 'Say thank you',
        words: THANKS,
      }
    case 'spring':
      return {
        kind: 'gust',
        piece: 'petals',
        label: 'Hanami',
        story: 'In Japan, cherry blossoms are loved because they don’t last.',
        invite: `${tap} to let the petals fly.`,
        action: 'Let the petals fly',
      }
    case 'easter':
      return {
        kind: 'eggs',
        label: 'Happy Easter',
        story: 'Eggs stand for new life.',
        invite: 'Three are hidden on this page.',
        goal: 3,
        doneText: 'You found all three. Happy Easter!',
      }
    case 'valentine':
      return {
        kind: 'heart',
        label: 'Love, in many languages',
        story: 'From Manila to Tokyo to Cardiff, the day is about saying it.',
        invite: `${tap} anywhere to send some.`,
        action: 'Send love',
        words: LOVE,
      }
    default:
      return null
  }
}
