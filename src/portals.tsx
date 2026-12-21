import { useState } from 'react'
import { usePopupState } from './motion'
import {
  Plus,
  Check,
  Download,
  Trash2,
  Pencil,
  Store,
  CalendarDays,
  Wallet,
  Users,
  Star,
  Clock,
  ArrowRight,
} from 'lucide-react'
import {
  categories,
  type Service,
  type Staff,
  type Shop,
  type RequestPro,
  plan,
  schedule,
  dateMY,
  day,
} from '../shared'
import {
  useApp,
  Empty,
  Heading,
  Modal,
  form,
  go,
  money,
  Submit,
  FileField,
  Consent,
  PushCard,
  dateLabel,
} from './common'
import { Bookings } from './market'
const covers = [2, 20, 12, 15]
function Contact({ store = false }: { store?: boolean }) {
  const { user, shop } = useApp()
  return (
    <>
      <label>
        Nama penuh
        <input name="name" required maxLength={85} defaultValue={user?.name} />
      </label>
      <label>
        No. telefon
        <input type="tel" name="phone" required minLength={8} maxLength={19} defaultValue={user?.phone} />
      </label>
      {store && (
        <label>
          Nama kedai
          <input name="store" required defaultValue={shop?.name} />
        </label>
      )}
    </>
  )
}
export function ShopForm({ edit = false }: { edit?: boolean }) {
  const { run, shop, settings } = useApp()
  const s = edit ? shop : undefined
  const [img, set] = useState(s?.image || '')
  return (
    <div className="narrow">
      <Heading title={edit ? 'Tetapan kedai' : 'Daftar kedai'} back={edit ? undefined : 'harga'} />
      <form
        className="panel stack"
        onSubmit={(e) => {
          const f = form(e)
          run(
            edit ? 'shop' : 'register',
            {
              ...f,
              shop: s?.id,
              image: img || '/' + covers[categories.indexOf(f.category as Shop['category'])] + '.webp',
              hours: +f.hours,
              consent: !!f.consent,
            },
            edit ? 'Tetapan disimpan' : 'Kedai berjaya didaftarkan',
            () => go('owner'),
          )
        }}
      >
        <label>
          Nama kedai
          <input name="name" required defaultValue={s?.name} />
        </label>
        <label>
          Kategori
          <select name="category" defaultValue={s?.category}>
            {categories.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </label>
        <label>
          Kawasan / bandar
          <input required name="city" defaultValue={s?.city} />
        </label>
        <label>
          Alamat penuh
          <input required name="address" minLength={3} maxLength={240} defaultValue={s?.address} />
        </label>
        <label>
          Tentang kedai
          <textarea name="about" maxLength={500} defaultValue={s?.about} />
        </label>
        <FileField label="Foto kedai" value={img} onChange={set} small />
        <label>
          Had pembatalan sebelum tempahan (jam)
          <input type="number" min="0" max="168" required name="hours" defaultValue={s?.hours ?? 2} />
        </label>
        {!edit && (
          <>
            <p>
              Percubaan Studio Pro selama {settings.trial} hari. Pelan Percuma diaktifkan selepas tamat
              percubaan.
            </p>
            <Consent />
          </>
        )}
        <Submit>{edit ? 'Simpan perubahan' : 'Daftar kedai'}</Submit>
      </form>
    </div>
  )
}
export function Plans({ billing = false }: { billing?: boolean }) {
  const { settings, shop, user, login, requests, run } = useApp()
  const [apply, set, exiting] = usePopupState(false),
    [receipt, upload] = useState('')
  const pending = requests.filter((r) => r.shop === shop?.id).sort((a, b) => b.at - a.at)
  const current = shop && plan(shop)
  return (
    <>
      <Heading title={billing ? 'Bil & pelan' : 'Rakan niaga'} />
      {!billing && (
        <div className="banner">
          <h1>Urus tempahan kedai anda</h1>
          <p>Cuba semua ciri Studio Pro secara percuma selama {settings.trial} hari.</p>
          <button className="primary" onClick={() => (!user ? login() : go(shop ? 'owner' : 'daftar'))}>
            {shop ? 'Buka portal pemilik' : 'Daftar kedai'} <ArrowRight size={18} />
          </button>
        </div>
      )}
      {billing && shop && (
        <div className="panel stack">
          <small>Percubaan percuma untuk kedai baharu · {settings.trial} hari</small>
          <h3>
            {shop.name} · {current === 'trial' ? 'Percubaan' : current === 'pro' ? 'Studio Pro' : 'Percuma'}
          </h3>
          <p>
            {current === 'free'
              ? 'Hanya 10 servis pertama dipaparkan.'
              : 'Aktif sehingga ' +
                dateLabel(shop.until) +
                ' · ' +
                Math.ceil((shop.until - Date.now()) / day) +
                ' hari lagi'}
          </p>
          {pending.map((r) => (
            <p key={r.id}>
              Permohonan {dateLabel(r.at)} · {r.status} {r.note}
            </p>
          ))}
        </div>
      )}
      <div className="columns block">
        {['Percuma', 'Studio Pro'].map((name, i) => (
          <section key={name} className={'panel stack ' + (i ? 'pro' : '')}>
            <h2>{name}</h2>
            <h1>
              {money(i ? settings.price : 0)} <small>/ bulan</small>
            </h1>
            {[
              'Pengurusan staf dan jadual',
              'Tempahan dan notifikasi',
              i ? 'Servis tanpa had' : 'Sehingga 10 servis',
            ].map((x) => (
              <div className="flex" key={x}>
                <Check size={18} />
                {x}
              </div>
            ))}
            {billing && !!i && (
              <button
                className="primary"
                disabled={pending.some((r) => r.status === 'Menunggu')}
                onClick={() => set(true)}
              >
                {current === 'pro' ? 'Perbaharui' : 'Aktifkan'} Studio Pro
              </button>
            )}
          </section>
        ))}
      </div>
      {apply && (
        <Modal exiting={exiting} title="Pengaktifan Studio Pro" close={() => set(false)}>
          <form
            className="stack"
            onSubmit={(e) =>
              run('apply', { ...form(e), shop: shop!.id, receipt }, 'Permohonan dihantar', () => {
                set(false)
                upload('')
              })
            }
          >
            <Contact store />
            <h3>Bayar {money(settings.price)} melalui DuitNow</h3>
            <p>Tempoh langganan ialah 30 hari selepas kelulusan.</p>
            {settings.qr ? (
              <>
                <img className="qr" src={settings.qr} alt="DuitNow QR" />
                <a className="link" href={settings.qr} download="DuitNow.jpg">
                  <Download size={16} /> Muat turun QR
                </a>
                <FileField label="Bukti resit pembayaran" value={receipt} onChange={upload} />
                {receipt && <Submit>Hantar permohonan</Submit>}
              </>
            ) : (
              <p>QR belum dimuat naik oleh Super Admin. Sila semak semula nanti.</p>
            )}
          </form>
        </Modal>
      )}
    </>
  )
}
function Team({ people }: { people: boolean }) {
  const { shop, run } = useApp(),
    s = shop!
  const [editing, edit, editExiting] = usePopupState<Partial<Staff & Service>>(),
    [deleting, remove, deleteExiting] = usePopupState<Service | Staff>()
  const action = people ? 'staff' : 'services'
  const name = people ? 'staf' : 'servis'
  const [rest, toggle] = useState(true)
  function start(v: Partial<Staff & Service>) {
    toggle(!!v.pause)
    edit(v)
  }
  return (
    <>
      <Heading
        title={people ? 'Staf & jadual' : 'Servis'}
        aside={
          <button className="primary" onClick={() => start(people ? schedule : {})}>
            <Plus size={18} /> Tambah {name}
          </button>
        }
      />
      <div className="grid">
        {s[action].map((v, i) => (
          <section className="panel stack" key={v.id}>
            <div className="row">
              <h3>{v.name}</h3>
              <div className="flex">
                <button className="icon" aria-label={'Edit ' + v.name} onClick={() => start(v)}>
                  <Pencil size={17} />
                </button>
                <button className="icon red" aria-label={'Padam ' + v.name} onClick={() => remove(v)}>
                  <Trash2 size={17} />
                </button>
              </div>
            </div>
            {'price' in v ? (
              <p>
                {money(v.price)} · {v.minutes} minit {i >= 10 && plan(s) === 'free' && ' · Tersembunyi'}
              </p>
            ) : (
              <>
                <p>
                  {v.open} – {v.close} {v.pause && ' · Rehat ' + v.pause + ' – ' + v.resume}
                </p>
                <p>{v.days.map((d) => days[d]).join(' · ')}</p>
              </>
            )}
          </section>
        ))}
      </div>
      {!s[action].length && <Empty>Belum ada {name}.</Empty>}
      {editing && (
        <Modal
          exiting={editExiting}
          title={(editing.id ? 'Edit ' : 'Tambah ') + name}
          close={() => edit(undefined)}
        >
          <form
            className="stack"
            onSubmit={(e) => {
              const f = form(e)
              const fields = people
                ? {
                    open: f.open,
                    close: f.close,
                    pause: f.pause || '',
                    resume: f.resume || '',
                    days: new FormData(e.currentTarget).getAll('days').map(Number),
                  }
                : { minutes: +f.minutes, price: +f.price }
              run(
                action,
                { ...fields, name: f.name, shop: s.id, id: editing.id },
                'Perubahan disimpan',
                () => edit(undefined),
              )
            }}
          >
            <label>
              Nama {name}
              <input name="name" required defaultValue={editing.name} />
            </label>
            {people ? (
              <>
                <div className="columns">
                  <label>
                    Mula
                    <input type="time" name="open" required defaultValue={editing.open} />
                  </label>
                  <label>
                    Tamat
                    <input type="time" name="close" required defaultValue={editing.close} />
                  </label>
                </div>
                <label className="flex">
                  <input type="checkbox" checked={rest} onChange={() => toggle(!rest)} /> Waktu rehat
                </label>
                {rest && (
                  <div className="columns">
                    <label>
                      Mula rehat
                      <input type="time" required name="pause" defaultValue={editing.pause} />
                    </label>
                    <label>
                      Tamat rehat
                      <input type="time" required name="resume" defaultValue={editing.resume} />
                    </label>
                  </div>
                )}
                <b>Hari bekerja</b>
                <div className="flex wrap">
                  {days.map((d, i) => (
                    <label key={d} className="flex">
                      <input
                        name="days"
                        type="checkbox"
                        value={i}
                        defaultChecked={editing.days?.includes(i)}
                      />
                      {d}
                    </label>
                  ))}
                </div>
              </>
            ) : (
              <>
                <label>
                  Harga (RM)
                  <input
                    required
                    type="number"
                    min="0"
                    step=".01"
                    name="price"
                    defaultValue={editing.price}
                  />
                </label>
                <label>
                  Tempoh (minit)
                  <input
                    type="number"
                    min="5"
                    max="720"
                    name="minutes"
                    required
                    defaultValue={editing.minutes ?? 30}
                  />
                </label>
              </>
            )}
            <Submit>Simpan</Submit>
          </form>
        </Modal>
      )}
      {deleting && (
        <Modal
          exiting={deleteExiting}
          title={'Padam ' + deleting.name + '?'}
          close={() => remove(undefined)}
        >
          <button
            className="danger"
            onClick={() =>
              run(action, { shop: s.id, id: deleting.id, remove: true }, 'Rekod dipadam', () =>
                remove(undefined),
              )
            }
          >
            Padam
          </button>
        </Modal>
      )}
    </>
  )
}
const days = ['Ahd', 'Isn', 'Sel', 'Rab', 'Kha', 'Jum', 'Sab']
function Shops() {
  const { shops, run } = useApp()
  const [search, set] = useState(''),
    [confirm, ask, exiting] = usePopupState<{ s: Shop; op: string; label: string }>()
  return (
    <>
      <Heading title="Semua kedai" />
      <input placeholder="Cari kedai" value={search} onChange={(e) => set(e.target.value)} />
      <div className="grid block">
        {shops
          .filter((s) => s.name.toLowerCase().includes(search.toLowerCase()))
          .map((s) => (
            <section className="panel stack" key={s.id}>
              <div className="flex">
                <img className="thumb" src={s.image} />
                <span>
                  <b>
                    {s.name} {s.featured && '★'}
                  </b>
                  <small>
                    {s.city} · {plan(s).toUpperCase()} {s.suspended && '· Digantung'}
                  </small>
                </span>
              </div>
              <div className="flex wrap">
                {Object.entries({
                  featured: s.featured ? 'Buang pilihan' : 'Jadikan pilihan',
                  suspend: s.suspended ? 'Aktifkan' : 'Gantung',
                  pro: 'Set Pro',
                  free: 'Set Free',
                  trial: 'Reset trial',
                  delete: 'Padam',
                }).map(([op, label]) => (
                  <button
                    key={op}
                    className={op === 'delete' ? 'danger' : 'secondary'}
                    onClick={() => ask({ s, op, label })}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </section>
          ))}
      </div>
      {confirm && (
        <Modal
          exiting={exiting}
          title={confirm.label + ' · ' + confirm.s.name + '?'}
          close={() => ask(undefined)}
        >
          <button
            className="primary"
            onClick={() =>
              run('manage', { shop: confirm.s.id, op: confirm.op }, 'Kedai dikemas kini', () =>
                ask(undefined),
              )
            }
          >
            Sahkan
          </button>
        </Modal>
      )}
    </>
  )
}
function Review() {
  const { requests, run } = useApp()
  const [item, select, exiting] = usePopupState<RequestPro>(),
    [reject, set] = useState(false)
  return (
    <>
      <Heading title="Permohonan Pro" />
      <div className="grid">
        {[...requests]
          .sort((a, b) => b.at - a.at)
          .map((r) => (
            <section className="panel stack" key={r.id}>
              <div className="row">
                <h3>{r.store}</h3>
                <span className="badge">{r.status}</span>
              </div>
              <p>
                {r.name} · {r.phone}
              </p>
              <p>
                {dateLabel(r.at)} · {money(r.price)}
              </p>
              <button
                className="secondary"
                onClick={() => {
                  select(r)
                  set(false)
                }}
              >
                Lihat resit
              </button>
              {r.note}
            </section>
          ))}
      </div>
      {!requests.length && <Empty>Belum ada permohonan.</Empty>}
      {item && (
        <Modal exiting={exiting} title={item.store} close={() => select(undefined)}>
          <img className="receipt" alt="Resit" src={item.receipt} />
          {item.status === 'Menunggu' &&
            (reject ? (
              <form
                className="stack"
                onSubmit={(e) =>
                  run(
                    'review',
                    { shop: item.shop, id: item.id, note: form(e).note, approve: false },
                    'Permohonan ditolak',
                    () => select(undefined),
                  )
                }
              >
                <label>
                  Nota penolakan
                  <textarea name="note" required maxLength={300} />
                </label>
                <Submit>Tolak permohonan</Submit>
              </form>
            ) : (
              <div className="flex">
                <button
                  className="primary"
                  onClick={() =>
                    run(
                      'review',
                      { shop: item.shop, id: item.id, approve: true },
                      'Studio Pro diaktifkan',
                      () => select(undefined),
                    )
                  }
                >
                  Lulus & buka Pro
                </button>
                <button className="danger" onClick={() => set(true)}>
                  Tolak
                </button>
              </div>
            ))}
        </Modal>
      )}
    </>
  )
}
function System() {
  const { settings: s, run } = useApp()
  const [qr, set] = useState(s.qr)
  return (
    <div className="narrow">
      <Heading title="Tetapan sistem" />
      <form
        className="panel stack"
        onSubmit={(e) => {
          const f = form(e)
          run(
            'settings',
            { ...f, qr, trial: +f.trial, price: +f.price, maintenance: !!f.maintenance },
            'Tetapan disimpan',
          )
        }}
      >
        <label>
          Nama platform
          <input name="name" defaultValue={s.name} required />
        </label>
        <label>
          Pengumuman
          <textarea name="announcement" defaultValue={s.announcement} maxLength={300} />
        </label>
        <label className="flex">
          <input type="checkbox" name="maintenance" defaultChecked={s.maintenance} />
          Mod penyelenggaraan
        </label>
        <label>
          Tempoh percubaan (hari)
          <input name="trial" required min="0" max="365" type="number" defaultValue={s.trial} />
        </label>
        <label>
          Harga bulanan (RM)
          <input type="number" required name="price" min="0" step=".01" defaultValue={s.price} />
        </label>
        <FileField label="DuitNow QR" value={qr} onChange={set} />
        {qr && (
          <>
            <img className="qr" src={qr} />
            <button className="danger" type="button" onClick={() => set('')}>
              Buang QR
            </button>
          </>
        )}
        <Submit>Simpan tetapan</Submit>
      </form>
    </div>
  )
}
function Admins() {
  const { admins, user, run } = useApp()
  return (
    <div className="narrow">
      <Heading title="Urus admin" />
      <div className="stack">
        {admins.map((a) => (
          <section key={a.id} className="row panel">
            {a.email}
            {a.id !== user?.id && (
              <button
                className="danger"
                onClick={() => run('admin', { email: a.email, remove: true }, 'Akses ditarik balik')}
              >
                Buang
              </button>
            )}
          </section>
        ))}
        <form className="panel stack" onSubmit={(e) => run('admin', form(e), 'Admin ditambah')}>
          <label>
            E-mel pengguna berdaftar
            <input name="email" type="email" required />
          </label>
          <Submit>Tambah admin</Submit>
        </form>
      </div>
    </div>
  )
}
export function Portal() {
  const {
      route: [role, page],
      shop,
      bookings,
      requests,
      shops,
    } = useApp(),
    admin = role === 'admin'
  const list = admin ? bookings : bookings.filter((b) => b.shop === shop?.id)
  if (!admin && shop?.suspended) return <Empty>Kedai anda digantung. Sila hubungi pentadbir.</Empty>
  if (page === 'tempahan')
    return (
      <>
        <Heading title="Urus tempahan" />
        <Bookings list={list} manager />
      </>
    )
  if (page === 'push')
    return (
      <div className="narrow">
        <Heading title="Notifikasi" />
        <PushCard />
      </div>
    )
  if (admin) {
    if (page === 'kedai') return <Shops />
    if (page === 'pro') return <Review />
    if (page === 'admin') return <Admins />
    if (page === 'tetapan') return <System />
  } else {
    if (page === 'servis' || page === 'staf') return <Team key={page} people={page === 'staf'} />
    if (page === 'tetapan') return <ShopForm edit />
    if (page === 'bil') return <Plans billing />
  }
  const stats = admin
    ? ([
        [Store, 'Kedai', shops.length],
        [Star, 'Studio Pro', shops.filter((s) => plan(s) === 'pro').length],
        [Wallet, 'Permohonan baharu', requests.filter((r) => r.status === 'Menunggu').length],
      ] as const)
    : ([
        [Users, 'Staf', shop!.staff.length],
        [Clock, 'Hari ini', list.filter((b) => b.date === dateMY() && b.status !== 'Dibatalkan').length],
        [
          Wallet,
          'Hasil selesai',
          money(list.reduce((v, b) => v + (b.status === 'Selesai' ? b.service.price : 0), 0)),
        ],
      ] as const)
  return (
    <>
      <Heading title={admin ? 'Ringkasan platform' : shop!.name} />
      <div className="stats">
        {[[CalendarDays, 'Tempahan', list.length] as const, ...stats].map(([Icon, title, val]) => (
          <section className="panel stack" key={title}>
            <Icon />
            <p>{title}</p>
            <h2>{val}</h2>
          </section>
        ))}
      </div>
      <div className="row block">
        <h2>Tempahan menunggu</h2>
        <a href={'#' + role + '/tempahan'} className="link">
          Lihat semua
        </a>
      </div>
      <div className="stack block">
        {list.filter((b) => b.status === 'Menunggu').length === 0 && (
          <Empty>Tiada tempahan menunggu.</Empty>
        )}
        {list
          .filter((b) => b.status === 'Menunggu')
          .map((b) => (
            <a href={'#' + role + '/tempahan'} className="panel row" key={b.id}>
              {b.name} · {b.service.name}
              <span>
                {b.date} · {b.time}
              </span>
            </a>
          ))}
      </div>
    </>
  )
}
