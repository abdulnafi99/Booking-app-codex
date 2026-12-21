export const categories = ['Barbershop', 'Hair Salon', 'Beauty Salon', 'Spa'] as const
export type Category = (typeof categories)[number]
export type Service = { id: string; name: string; minutes: number; price: number }
export type Schedule = { open: string; close: string; pause: string; resume: string; days: number[] }
export type Staff = Schedule & { id: string; name: string }
export type Shop = {
  id: string
  owner: string
  name: string
  category: Category
  city: string
  address: string
  about: string
  image: string
  featured: boolean
  suspended: boolean
  plan: 'trial' | 'free' | 'pro'
  until: number
  hours: number
  services: Service[]
  staff: Staff[]
  rating?: string
  reviews?: number
}
export type Booking = {
  id: string
  shop: string
  store: string
  customer: string
  name: string
  phone: string
  service: Service
  staff: string
  stylist: string
  date: string
  time: string
  start: number
  status: 'Menunggu' | 'Disahkan' | 'Selesai' | 'Dibatalkan'
  hours: number
}
export type Profile = {
  id: string
  name: string
  phone: string
  email: string
  consent: number
  likes: string[]
}
export type Notice = { id: string; uid: string; title: string; body: string; at: number; read: boolean }
export type Settings = {
  name: string
  announcement: string
  maintenance: boolean
  trial: number
  price: number
  qr: string
}
export type RequestPro = {
  id: string
  shop: string
  owner: string
  name: string
  phone: string
  store: string
  receipt: string
  at: number
  status: 'Menunggu' | 'Diluluskan' | 'Ditolak'
  note: string
  price: number
}
export type State = {
  user: Profile | null
  admin: boolean
  shops: Shop[]
  bookings: Booking[]
  requests: RequestPro[]
  settings: Settings
  admins: { id: string; email: string }[]
  notices: Notice[]
}
export const defaults: Settings = {
  name: 'BookingKita',
  announcement: '',
  maintenance: false,
  trial: 14,
  price: 50,
  qr: '',
}
export const schedule: Schedule = {
  open: '09:00',
  close: '20:00',
  pause: '13:00',
  resume: '14:00',
  days: [0, 1, 2, 3, 4, 5, 6],
}
export const day = 86400000
export const dateMY = (t = Date.now()) => new Date(t + 8 * 3600000).toISOString().slice(0, 10)
export const atMY = (date: string, time: string) => Date.parse(date + 'T' + time + ':00+08:00')
export const minutes = (s: string) => Number(s.slice(0, 2)) * 60 + Number(s.slice(3))
export const clock = (n: number) => [Math.floor(n / 60), n % 60].map((x) => ('0' + x).slice(-2)).join(':')
export const plan = (s: Shop) => (s.until <= Date.now() ? 'free' : s.plan)
export const available = (s: Shop) => (plan(s) === 'free' ? s.services.slice(0, 10) : s.services)
export type Lock = { id: string; from: number; to: number }
export function slots(staff: Staff, date: string, duration: number, locks: Lock[], now = Date.now()) {
  const result: string[] = []
  const midnight = atMY(date, '00:00')
  if (
    !staff.days.includes(new Date(date).getUTCDay()) ||
    dateMY(midnight) !== date ||
    date > dateMY(now + 90 * day)
  )
    return []
  for (let from = minutes(staff.open); from + duration <= minutes(staff.close); from += 15) {
    const to = from + duration
    if (midnight + from * 60000 <= now) continue
    if (staff.pause && from < minutes(staff.resume) && to > minutes(staff.pause)) continue
    if (!locks.some((l) => from < l.to && to > l.from)) result.push(clock(from))
  }
  return result
}
