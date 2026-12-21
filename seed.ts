import { categories, defaults, schedule, day, type Shop } from '../shared.ts'
const names = [
  ['Kingsman Barbershop', 'Bangsar', 'Jalan Telawi 3', '2', '4.9', 128],
  ['Studio Muse Hair Salon', 'Mont Kiara', 'Jalan Kiara', '20', '4.8', 96],
  ['Serenity Spa & Wellness', 'Bukit Bintang', 'Jalan Imbi', '15', '4.9', 214],
  ['Lumière Beauty Studio', 'Damansara', 'Jalan SS 21/39', '12', '4.7', 87],
  ['The Fade Room', 'Mont Kiara', 'Jalan Solaris', '1', '4.8', 67],
  ['Forma Hair Studio', 'Bangsar', 'Jalan Maarof', '13', '4.9', 78],
  ['Bloom Beauty Bar', 'Bukit Bintang', 'Jalan Alor', '10', '4.7', 43],
  ['Bali Retreat Spa', 'Damansara', 'Jalan Damanlela', '16', '4.8', 164],
] as const
const services = [
  [
    ['Gunting Rambut', 35, 30],
    ['Cukur & Trim Janggut', 20, 15],
    ['Gunting & Cuci', 45, 45],
    ['Premium Fade', 55, 60],
  ],
  [
    ['Potong & Gaya', 65, 45],
    ['Pewarnaan Rambut', 150, 120],
    ['Cuci & Blow', 40, 30],
  ],
  [
    ['Rawatan Wajah', 80, 60],
    ['Manikur Gel', 55, 45],
    ['Solekan Acara', 120, 90],
  ],
  [
    ['Urutan Aromaterapi', 110, 60],
    ['Terapi Batu Panas', 140, 90],
    ['Refleksologi Kaki', 60, 45],
  ],
] as const
export function seed() {
  const shops: Record<string, Shop> = {}
  names.forEach(([name, city, address, image, rating, reviews], i) => {
    const c = [0, 1, 3, 2, 0, 1, 2, 3][i],
      id = 'shop' + i
    shops[id] = {
      id,
      owner: 'owner' + i,
      name,
      city,
      address: 10 + i + ', ' + address + ', ' + city + ', Malaysia',
      category: categories[c],
      image: '/' + image + '.webp',
      rating,
      reviews,
      about: [
        'Potongan klasik dan moden, kemasan janggut serta penjagaan rambut lelaki.',
        'Dari potongan baharu hingga sentuhan warna mengikut gaya anda.',
        'Serlahkan kecantikan semula jadi dengan rawatan wajah dan kuku.',
        'Nikmati masa untuk diri sendiri dengan urutan dan rawatan yang menenangkan.',
      ][c],
      featured: i < 4,
      suspended: false,
      plan: 'trial',
      until: Date.now() + 14 * day,
      hours: 2,
      services: services[c].map(([name, price, minutes], j) => ({ id: 's' + j, name, price, minutes })),
      staff: (c === 0 ? ['Amir Hakim', 'Daniel Lee', 'Rizal Aziz'] : ['Nadia', 'Sara', 'Aina']).map(
        (name, j) => ({ ...schedule, id: 'p' + j, name }),
      ),
    }
  })
  const person = (id: string, name: string) => ({
    id,
    name,
    email: id + '@example.com',
    phone: '0123456789',
    consent: Date.now(),
    likes: [],
  })
  return {
    shops,
    users: {
      guest: person('guest', 'Aiman Hakimi'),
      owner0: person('owner0', 'Amir Hakim'),
      admin: person('admin', 'Super Admin'),
    },
    admins: { admin: { id: 'admin', email: 'admin@example.com' } },
    settings: { main: defaults },
    notices: {
      welcome: {
        id: 'welcome',
        uid: 'guest',
        title: 'Selamat datang ke BookingKita',
        body: 'Terokai kedai dan tempah slot pertama anda.',
        at: Date.now(),
        read: false,
      },
    },
  }
}
