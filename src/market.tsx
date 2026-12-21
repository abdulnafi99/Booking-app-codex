import { useState, useEffect } from 'react'
import { usePopupState } from './motion'
import {
  ArrowRight,
  ArrowUpRight,
  CalendarDays,
  ChevronDown,
  ChevronRight,
  ChevronLeft,
  Heart,
  MapPin,
  Search,
  Star,
  Clock3,
  CheckCircle2,
  Store,
} from 'lucide-react'
import { categories, available, day, dateMY, atMY, type Shop, type Booking } from '../shared'
import { go, useApp, money, Heading, Empty, api, Submit, Modal, dateLabel } from './common'

const illustrations = [
  <>
    <circle cx="15" cy="45" r="8" />
    <circle cx="45" cy="45" r="8" />
    <path d="M20 39 46 7q5 6-3 15L22 41M40 39 14 7q-5 6 3 15l21 19" />
    <circle cx="30" cy="30" r="2" fill="currentColor" />
  </>,
  <g transform="rotate(-28 32 32)">
    <path d="M29 30l-3 23q-1 4 3 4h6q3 0 3-3l2-21M43 10c-11 0-15 6-35 6v15c16 0 27 6 35 6a13.5 13.5 0 0 0 0-27Z" />
    <circle cx="43" cy="23.5" r="8" />
    <path d="M15 16v15M31 39l4 .4M31 44l4 .4M43 20v7M47 22v3M39 22v3" />
  </g>,
  <>
    <path d="M12 34h20v21H12zM15 34V22h14v12M17 21V9q1-5 10 3v10M12 40h20M38 55q-3-7 1-15h12q5 9 1 15zM41 40l1-16h7l1 16" />
    <path d="M41 9v10M36 14h10M54 18v5M51.5 20.5h5" />
  </>,
  <>
    <path d="M32 50C14 49 6 41 4 28q7 0 14 3M32 50c18-1 26-9 28-22-7 0-12 2-14 3M32 50Q12 40 14 18q7 1 11 6M32 50q20-10 18-32-7 1-11 6M32 50Q15 30 32 8q17 22 0 42ZM10 51q10 6 22 0 12 6 22 0" />
  </>,
]
function Categories() {
  const { shops } = useApp()
  return (
    <section className="block">
      <h2>Teroka kategori</h2>
      <div className="categoryGrid">
        {categories.map((cat, i) => (
          <button key={cat} className={'category c' + i} onClick={() => go('teroka/' + i)}>
            <svg
              viewBox="0 0 64 64"
              stroke="currentColor"
              strokeWidth="2.6"
              strokeLinejoin="round"
              strokeLinecap="round"
              fill="currentColor"
              fillOpacity=".13"
            >
              {illustrations[i]}
            </svg>
            <span>
              <strong>{cat}</strong>
              <small>{shops.filter((s) => s.category === cat && !s.suspended).length} kedai</small>
            </span>
            <ChevronRight size={19} />
          </button>
        ))}
      </div>
    </section>
  )
}
function SearchBar({ initial = '', location = '' }: { initial?: string; location?: string }) {
  const { shops } = useApp()
  return (
    <form
      className="search"
      onSubmit={(e) => {
        e.preventDefault()
        const data = new FormData(e.currentTarget)
        go(
          'teroka/all/' +
            encodeURIComponent(data.get('q') as string) +
            '/' +
            encodeURIComponent(data.get('city') as string),
        )
      }}
    >
      <label>
        <Search />
        <input
          name="q"
          placeholder="Cari kedai atau servis"
          defaultValue={initial}
          aria-label="Cari kedai atau servis"
        />
      </label>
      <label>
        <MapPin />
        <select name="city" defaultValue={location} aria-label="Lokasi">
          <option value="">Semua lokasi</option>
          {[...new Set(shops.filter((s) => !s.suspended).map((s) => s.city))].sort().map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
        <ChevronDown size={16} />
      </label>
      <button className="primary">
        Cari <ArrowRight size={18} />
      </button>
    </form>
  )
}
export function Cards({ items }: { items: Shop[] }) {
  const { user, login, run } = useApp()
  return items.length ? (
    <div className="cards">
      {items.map((s) => {
        const saved = user?.likes.includes(s.id)
        return (
          <article key={s.id} className="card">
            <a href={'#kedai/' + s.id}>
              <div className="picture">
                <img loading="lazy" src={s.image} alt={s.name} />
                {s.rating && (
                  <span className="rating">
                    <Star size={14} fill="currentColor" />
                    {s.rating}
                  </span>
                )}
              </div>
              <div className="info">
                <small>{s.category}</small>
                <h3>{s.name}</h3>
                <p className="flex">
                  <MapPin size={15} />
                  {s.city}
                </p>
                <div className="row">
                  <span>
                    {s.services.length ? (
                      <>
                        Dari <b>{money(Math.min(...available(s).map((v) => v.price)))}</b>
                      </>
                    ) : (
                      'Lihat kedai'
                    )}
                  </span>
                  <ArrowUpRight size={18} />
                </div>
              </div>
            </a>
            <button
              aria-label={saved ? 'Buang kegemaran' : 'Simpan kegemaran'}
              className={'heart ' + (saved ? 'liked' : '')}
              onClick={() =>
                user
                  ? run(
                      'like',
                      { shop: s.id },
                      saved ? 'Dibuang daripada kegemaran' : 'Disimpan dalam kegemaran',
                    )
                  : login()
              }
            >
              <Heart size={18} fill={saved ? 'currentColor' : 'none'} />
            </button>
          </article>
        )
      })}
    </div>
  ) : (
    <Empty>Tiada kedai ditemui.</Empty>
  )
}
const slides = [
  [
    '19',
    'Gaya pilihan anda,',
    'semudah satu klik.',
    'Tempah barbershop, salon dan spa kegemaran anda dengan mudah.',
  ],
  ['6', 'Sentuhan baharu,', 'lebih yakin.', 'Cari salon untuk potongan dan warna rambut pilihan anda.'],
  ['15', 'Masa untuk anda', 'berehat seketika.', 'Terokai rawatan spa dan kecantikan di sekitar anda.'],
]
export function Home() {
  const { shops } = useApp()
  const [i, set] = useState(0)
  const [img, title, line, copy] = slides[i]
  const all = shops.filter((s) => !s.suspended).sort((a, b) => Number(b.featured) - Number(a.featured))
  return (
    <>
      <section className="hero">
        <img key={img} className="heroPhoto" src={'/' + img + '.webp'} alt="" />
        <div className="heroContent">
          <h1>
            {title}
            <br />
            <span>{line}</span>
          </h1>
          <p>{copy}</p>
          <SearchBar />
        </div>
        <div className="dots">
          {slides.map((_, j) => (
            <button
              key={j}
              aria-label={'Slaid ' + (j + 1)}
              className={i === j ? 'selected' : ''}
              onClick={() => set(j)}
            />
          ))}
        </div>
        <div className="carousel">
          <button aria-label="Slaid sebelumnya" onClick={() => set((i + 2) % 3)}>
            <ChevronLeft size={20} />
          </button>
          <button aria-label="Slaid seterusnya" onClick={() => set((i + 1) % 3)}>
            <ChevronRight size={20} />
          </button>
        </div>
      </section>
      <Categories />
      <section className="block">
        <div className="row">
          <h2>Kedai pilihan</h2>
          <a className="link" href="#teroka">
            Lihat semua <ArrowRight size={17} />
          </a>
        </div>
        <Cards items={all.slice(0, Math.max(4, all.filter((s) => s.featured).length))} />
      </section>
    </>
  )
}
export function Explore() {
  const { route, shops } = useApp()
  const [cat, set] = useState((categories[+route[1]] as string) || '')
  const q = decodeURIComponent(route[2] || ''),
    city = decodeURIComponent(route[3] || '')
  const results = shops.filter(
    (s) =>
      !s.suspended &&
      (!cat || s.category === cat) &&
      (!city || city === s.city) &&
      [s.name, s.city, s.category, ...available(s).map((v) => v.name)]
        .join(' ')
        .toLowerCase()
        .includes(q.trim().toLowerCase()),
  )
  return (
    <>
      <Heading title="Teroka kedai" />
      <SearchBar initial={q} location={city} />
      <div className="filters">
        {['', ...categories].map((c) => (
          <button key={c} className={c === cat ? 'on' : ''} onClick={() => set(c)}>
            {c || 'Semua'}
          </button>
        ))}
      </div>
      <Cards items={results} />
      {!results.length && (
        <a className="link" onClick={() => set('')} href="#teroka">
          Kosongkan carian
        </a>
      )}
    </>
  )
}
export function Detail() {
  const { shops, route } = useApp()
  const s = shops.find((x) => x.id === route[1] && !x.suspended)
  if (!s) return <Empty>Kedai tidak tersedia.</Empty>
  return (
    <>
      <Heading title={s.name} back="teroka" />
      <div className="columns">
        <section className="panel stack">
          <img className="cover" src={s.image} />
          <div className="row">
            <b>{s.category}</b>
            {s.rating && (
              <span className="flex">
                <Star size={17} color="#fac559" fill="#fac559" />
                {s.rating} ({s.reviews} ulasan)
              </span>
            )}
          </div>
          <p>{s.about}</p>
          <p className="flex">
            <MapPin size={18} />
            {s.address}
          </p>
          <h3>Waktu operasi staf</h3>
          {s.staff.map((p) => (
            <div key={p.id}>
              <b>{p.name}</b>
              <p>
                {p.days.map((i) => ['Ahd', 'Isn', 'Sel', 'Rab', 'Kha', 'Jum', 'Sab'][i]).join(', ')} ·{' '}
                {p.open} – {p.close} {p.pause && ' · Rehat ' + p.pause + ' – ' + p.resume}
              </p>
            </div>
          ))}
        </section>
        <section className="panel stack">
          <h2>Servis tersedia</h2>
          {available(s).map((v) => (
            <button key={v.id} className="choice row" onClick={() => go('tempah/' + s.id + '/' + v.id)}>
              <span>
                {v.name}
                <small>{v.minutes} minit</small>
              </span>
              <span className="flex">
                {money(v.price)}
                <ChevronRight size={17} />
              </span>
            </button>
          ))}
          {(!s.services.length || !s.staff.length) && <p>Tempahan belum dibuka.</p>}
          <p>Pembatalan selewat-lewatnya {s.hours} jam sebelum waktu tempahan.</p>
        </section>
      </div>
    </>
  )
}
export function Wizard() {
  const { shops, route, run, user, login, toast, bookings } = useApp()
  const shop = route[1],
    s = shops.find((x) => x.id === shop),
    service = route[2],
    item = s && available(s).find((x) => x.id === service)
  const [staff, select] = useState(''),
    [date, setDate] = useState(dateMY()),
    [times, setTimes] = useState<string[]>(),
    [time, setTime] = useState(''),
    [step, next] = useState(1),
    [retry, bump] = useState(0)
  const stylist = s?.staff.find((x) => x.id === staff)
  useEffect(() => {
    let live = true
    setTime('')
    setTimes(undefined)
    if (staff && date)
      api<string[]>('slots', { shop, staff, date, service })
        .then((r) => {
          if (live) setTimes(r)
        })
        .catch((e) => {
          if (live) {
            toast(e.message)
            setTimes([])
          }
        })
    return () => {
      live = false
    }
  }, [staff, date, retry])
  if (!s || !item) return <Empty>Servis tidak tersedia.</Empty>
  const back = () => (step === 1 ? go('kedai/' + shop) : next(step - 1))
  return (
    <div className="narrow">
      <Heading title="Buat tempahan" />
      <section className="panel stack">
        <div className="flex">
          <img className="thumb" src={s.image} />
          <span>
            <b>{s.name}</b>
            <small>
              {item.name} · {item.minutes} minit · {money(item.price)}
            </small>
          </span>
        </div>
        <div className="steps">
          {['Servis', 'Staf', 'Masa', 'Semak'].map((t, i) => (
            <span key={t} className={step >= i ? 'active' : ''}>
              {t}
            </span>
          ))}
        </div>
        {step === 1 && (
          <>
            <h2>Pilih staf</h2>
            {s.staff.map((p) => (
              <button
                key={p.id}
                className="choice row"
                onClick={() => {
                  select(p.id)
                  next(2)
                }}
              >
                <span>
                  {p.name}
                  <small>
                    {p.open} – {p.close}
                  </small>
                </span>
                <ChevronRight />
              </button>
            ))}
            {!s.staff.length && <p>Belum ada staf tersedia.</p>}
          </>
        )}
        {step === 2 && (
          <>
            <h2>Pilih tarikh & masa</h2>
            <label>
              Tarikh
              <input
                type="date"
                value={date}
                min={dateMY()}
                max={dateMY(Date.now() + 90 * day)}
                onChange={(e) => setDate(e.target.value)}
              />
            </label>
            <p>Slot {stylist?.name} · Waktu Malaysia</p>
            <div className="slots">
              {times?.map((t) => (
                <button key={t} className={t === time ? 'on' : ''} onClick={() => setTime(t)}>
                  {t}
                </button>
              ))}
            </div>
            {!times ? (
              <p>Memuatkan slot…</p>
            ) : (
              !times.length && <p>Tiada slot tersedia. Sila pilih tarikh lain.</p>
            )}
            <button className="primary" disabled={!time} onClick={() => next(3)}>
              Teruskan
            </button>
          </>
        )}
        {step === 3 && (
          <>
            <h2>Semak tempahan</h2>
            <p>
              {stylist?.name} · {dateLabel(atMY(date, time))} · {time}
            </p>
            <p>
              {user?.name} {user?.phone}
            </p>
            <div className="row">
              <span>Bayar di kedai</span>
              <b>{money(item.price)}</b>
            </div>
            <small>Boleh dibatalkan sehingga {s.hours} jam sebelum waktu tempahan.</small>
            <form
              onSubmit={async (e) => {
                e.preventDefault()
                if (!user) return login()
                let success = false
                await run(
                  'book',
                  { shop, service, staff, date, time, price: item.price, minutes: item.minutes },
                  'Tempahan berjaya dihantar',
                  () => {
                    success = true
                    go('tempahan')
                  },
                )
                if (!success) {
                  bump(retry + 1)
                  next(2)
                }
              }}
            >
              <Submit>{user ? 'Sahkan tempahan' : 'Log masuk untuk menempah'}</Submit>
            </form>
          </>
        )}
        <button className="secondary" onClick={back}>
          Kembali
        </button>
      </section>
    </div>
  )
}
export function Bookings({ list, manager = false }: { list: Booking[]; manager?: boolean }) {
  const { run } = useApp()
  const [filter, set] = useState('Semua'),
    [cancel, ask, exiting] = usePopupState<Booking>()
  const rows = list.filter((b) => filter === 'Semua' || b.status === filter)
  function update(b: Booking, status: string) {
    run('status', { shop: b.shop, id: b.id, status }, 'Status dikemas kini', () => ask(undefined))
  }
  return (
    <>
      <div className="filters">
        {['Semua', 'Menunggu', 'Disahkan', 'Selesai', 'Dibatalkan'].map((f) => (
          <button key={f} onClick={() => set(f)} className={filter === f ? 'on' : ''}>
            {f}
          </button>
        ))}
      </div>
      <div className="grid">
        {rows.map((b) => {
          const active = ['Menunggu', 'Disahkan'].includes(b.status)
          return (
            <section className="panel stack" key={b.id}>
              <div className="row">
                <h3>{b.store}</h3>
                <span className={'badge ' + b.status}>{b.status}</span>
              </div>
              <b>
                {b.service.name} · {money(b.service.price)}
              </b>
              <p className="flex">
                <CalendarDays size={17} />
                {dateLabel(b.start)} · {b.time} · {b.service.minutes} minit
              </p>
              <p>Staf · {b.stylist}</p>
              {manager && (
                <p>
                  {b.name} · <a href={'tel:' + b.phone}>{b.phone}</a>
                </p>
              )}
              {active && (
                <div className="flex">
                  {manager && (
                    <button
                      className="primary"
                      onClick={() => update(b, b.status === 'Menunggu' ? 'Disahkan' : 'Selesai')}
                    >
                      {b.status === 'Menunggu' ? 'Sahkan' : 'Selesai'}
                    </button>
                  )}
                  {manager || b.start - Date.now() >= b.hours * 3600000 ? (
                    <button className="danger" onClick={() => ask(b)}>
                      Batal
                    </button>
                  ) : (
                    <small>Had pembatalan telah berlalu.</small>
                  )}
                </div>
              )}
            </section>
          )
        })}
      </div>
      {!rows.length && <Empty>Tiada tempahan untuk dipaparkan.</Empty>}
      {cancel && (
        <Modal exiting={exiting} title="Batalkan tempahan?" close={() => ask(undefined)}>
          <p>
            {cancel.store} · {cancel.date} · {cancel.time}
          </p>
          <button className="danger" onClick={() => update(cancel, 'Dibatalkan')}>
            Ya, batalkan
          </button>
        </Modal>
      )}
    </>
  )
}
