import { useState, useEffect, useRef, type ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import {
  Bell,
  ChevronDown,
  Sun,
  Moon,
  House,
  Compass,
  CalendarDays,
  BriefcaseBusiness,
  UserRound,
  Menu,
  PanelLeftClose,
  LayoutDashboard,
  Store,
  Scissors,
  Users,
  Settings,
  CreditCard,
  Crown,
  LogOut,
  Heart,
  Shield,
  ArrowLeft,
  RefreshCw,
} from 'lucide-react'
import '@fontsource-variable/plus-jakarta-sans/index.css'
import './style.css'
import { usePresence, usePopupState } from './motion'
import { type State } from '../shared'
import {
  AppContext,
  api,
  setup,
  auth,
  config,
  role,
  go,
  form,
  Consent,
  Submit,
  Modal,
  Heading,
  Empty,
  useApp,
  chime,
  PushCard,
  unpush,
} from './common'
import { Home, Explore, Detail, Wizard, Bookings, Cards } from './market'
import { Portal, Plans, ShopForm } from './portals'
const nav = [
  ['utama', 'Utama', House],
  ['teroka', 'Teroka', Compass],
  ['tempahan', 'Tempahan Saya', CalendarDays],
  ['harga', 'Rakan Niaga', BriefcaseBusiness],
  ['profil', 'Profil', UserRound],
] as const
const owner = [
  ['', 'Papan pemuka', LayoutDashboard],
  ['tempahan', 'Tempahan', CalendarDays],
  ['servis', 'Servis', Scissors],
  ['staf', 'Staf & jadual', Users],
  ['tetapan', 'Tetapan kedai', Settings],
  ['bil', 'Bil & pelan', CreditCard],
  ['push', 'Notifikasi', Bell],
] as const
const adminNav = [
  ['', 'Ringkasan', LayoutDashboard],
  ['kedai', 'Semua kedai', Store],
  ['pro', 'Permohonan Pro', Crown],
  ['tempahan', 'Tempahan', CalendarDays],
  ['admin', 'Urus admin', Users],
  ['tetapan', 'Tetapan sistem', Settings],
  ['push', 'Notifikasi', Bell],
] as const
function Logo() {
  const { settings } = useApp()
  return (
    <a className="logo" href="#utama">
      <img src="/logo.svg" alt="" />
      <span>
        {settings.name === 'BookingKita' ? (
          <>
            Booking<span>Kita</span>
          </>
        ) : (
          settings.name
        )}
        <small>by Pwastudio</small>
      </span>
    </a>
  )
}
function Avatar() {
  const { user } = useApp()
  return user && config.demo && user.id === 'guest' ? (
    <img className="avatar" alt="" src="/avatar.jpg" />
  ) : (
    <span className="avatar">{user?.name[0] || <UserRound size={20} />}</span>
  )
}
async function switchDemo(id: string, dest: string) {
  await unpush()
  sessionStorage.demoRole = id
  location.hash = dest
  location.reload()
}
function Account() {
  const { user, shop, admin, login, logout } = useApp()
  return (
    <div className="menuLinks">
      {user ? (
        <>
          <b>{user.name}</b>
          <small>{user.email}</small>
          <a href="#profil">
            <UserRound />
            Profil saya
          </a>
          <a href="#kegemaran">
            <Heart />
            Kegemaran
          </a>
          {shop && (
            <a href="#owner">
              <Store />
              Portal pemilik
            </a>
          )}
          {admin && (
            <a href="#admin">
              <Shield />
              Super Admin
            </a>
          )}
          <button onClick={logout}>
            <LogOut />
            Log keluar
          </button>
        </>
      ) : (
        <button onClick={login}>Log masuk</button>
      )}
      {config.demo && (
        <>
          <small>Mod demo · Tukar peranan</small>
          <button onClick={() => switchDemo('guest', 'utama')}>
            <UserRound />
            Pelanggan
          </button>
          <button onClick={() => switchDemo('owner0', 'owner')}>
            <Store />
            Pemilik kedai
          </button>
          <button onClick={() => switchDemo('admin', 'admin')}>
            <Shield />
            Super Admin
          </button>
        </>
      )}
    </div>
  )
}
function Login({ close, exiting }: { close: () => void; exiting: boolean }) {
  const { toast } = useApp()
  return (
    <Modal exiting={exiting} title="Log masuk" close={close}>
      <form
        className="stack"
        onSubmit={async (e) => {
          e.preventDefault()
          if (config.demo) return switchDemo('new', location.hash || 'utama')
          try {
            await auth!.login()
            close()
          } catch {
            toast('Log masuk Google tidak selesai. Cuba lagi.')
          }
        }}
      >
        <p>Log masuk untuk menyimpan kedai dan mengurus tempahan anda.</p>
        <Consent />
        <button className="primary">
          {config.demo ? 'Teruskan dengan akaun demo' : 'Log masuk dengan Google'}
        </button>
      </form>
    </Modal>
  )
}
function Profile({ first = false }: { first?: boolean }) {
  const { user, run, logout } = useApp()
  return (
    <div className="narrow">
      <Heading title={first ? 'Lengkapkan profil' : 'Profil saya'} />
      <div className="stack">
        <form
          className="panel stack"
          onSubmit={(e) => run('profile', { ...form(e), consent: true }, 'Profil disimpan')}
        >
          <div className="flex">
            <Avatar />
            {user?.email || auth?.account()?.email || 'new@example.com'}
          </div>
          <label>
            Nama penuh
            <input
              name="name"
              required
              maxLength={85}
              defaultValue={user?.name || auth?.account()?.displayName || ''}
            />
          </label>
          <label>
            No. telefon
            <input
              name="phone"
              type="tel"
              required
              minLength={8}
              maxLength={19}
              defaultValue={user?.phone}
            />
          </label>
          <Consent />
          <Submit>{first ? 'Daftar profil' : 'Simpan profil'}</Submit>
        </form>
        {!first && <PushCard />}
        <button className="secondary" onClick={logout}>
          Log keluar
        </button>
      </div>
    </div>
  )
}
function Customer() {
  const { route, user, bookings, settings, admin, shops, login, shop } = useApp()
  const page = route[0]
  if (settings.maintenance && !admin)
    return <Empty>Platform sedang diselenggara. {settings.announcement}</Empty>
  if (!user && (auth?.account() || (config.demo && role()))) return <Profile first />
  switch (page) {
    case 'teroka':
      return <Explore />
    case 'kedai':
      return <Detail />
    case 'tempah':
      return <Wizard />
    case 'harga':
      return <Plans />
    case 'kegemaran':
      if (user)
        return (
          <>
            <Heading title="Kegemaran" />
            <Cards items={shops.filter((s) => user.likes.includes(s.id) && !s.suspended)} />
          </>
        )
      break
    case 'daftar':
      if (user) return shop ? <Plans /> : <ShopForm />
      break
    case 'profil':
      if (user) return <Profile />
      break
    case 'tempahan':
      if (user)
        return (
          <>
            <Heading
              title="Tempahan Saya"
              aside={
                <a className="link" href="#teroka">
                  Teroka kedai
                </a>
              }
            />
            <Bookings list={bookings.filter((b) => b.customer === user.id)} />
          </>
        )
      break
    case 'owner':
    case 'admin':
      if (user) return <Empty>Akses tidak dibenarkan.</Empty>
      break
    default:
      return <Home />
  }
  return (
    <Empty>
      <button className="primary" onClick={login}>
        Log masuk untuk meneruskan
      </button>
    </Empty>
  )
}
function Shell() {
  const { route, user, admin, shop, notices, settings, run, refresh } = useApp()
  const [page, tab] = route
  const portal = user && ((page === 'admin' && admin) || (page === 'owner' && shop))
  const [menu, open] = useState(''),
    [hidden, toggle] = useState(false),
    [light, theme] = useState(localStorage.theme === 'light')
  const ref = useRef<HTMLDivElement>(null)
  const [shownMenu, menuExiting] = usePresence(menu)
  const unread = notices.filter((n) => !n.read).length
  useEffect(() => {
    function out(e: Event) {
      if (!ref.current?.contains(e.target as Node)) open('')
    }
    function key(e: KeyboardEvent) {
      if (e.key === 'Escape') open('')
    }
    document.addEventListener('pointerdown', out)
    document.addEventListener('keydown', key)
    return () => {
      document.removeEventListener('pointerdown', out)
      document.removeEventListener('keydown', key)
    }
  }, [])
  useEffect(() => {
    open('')
    toggle(false)
    window.scrollTo(0, 0)
  }, [route.join('/')])
  useEffect(() => {
    document.documentElement.classList.toggle('light', light)
    localStorage.theme = light ? 'light' : 'dark'
    document.querySelector('meta[name=theme-color]')?.setAttribute('content', light ? '#f3f6ff' : '#090D18')
  }, [light])
  const navigation = (
    <>
      {nav.map(([key, label, Icon]) => (
        <a
          key={key}
          href={'#' + key}
          className={
            page === key || (key === 'teroka' && ['kedai', 'tempah'].includes(page)) ? 'current' : ''
          }
        >
          <Icon size={19} />
          <span>{label}</span>
        </a>
      ))}
    </>
  )
  return (
    <div className={(portal ? 'business' : 'customer') + (hidden ? ' folded' : '')}>
      {portal && (
        <>
          <div className="shade" onClick={() => toggle(false)} />
          <aside>
            <Logo />
            <small>{page === 'admin' ? 'Super Admin' : 'Portal Pemilik'}</small>
            {(page === 'admin' ? adminNav : owner).map(([key, label, Icon]) => (
              <a key={key} href={'#' + page + '/' + key} className={key === (tab || '') ? 'current' : ''}>
                <Icon />
                {label}
              </a>
            ))}
            <a href="#utama">
              <ArrowLeft />
              Portal pelanggan
            </a>
          </aside>
        </>
      )}
      <header>
        <div className="frame row">
          {portal ? (
            <div className="flex">
              <button className="icon" aria-label="Togol sidebar" onClick={() => toggle(!hidden)}>
                <Menu />
              </button>
              <b>{page === 'admin' ? 'Super Admin' : 'Portal Pemilik'}</b>
            </div>
          ) : (
            <>
              <Logo />
              <nav>{navigation}</nav>
            </>
          )}
          <div className="tools" ref={ref}>
            {portal && (
              <button className="icon" aria-label="Segarkan" onClick={refresh}>
                <RefreshCw size={17} />
              </button>
            )}
            <button
              aria-label="Notifikasi"
              aria-expanded={menu === 'bell'}
              className="bell"
              onClick={() => {
                open(menu === 'bell' ? '' : 'bell')
                if (unread) run('read', {})
              }}
            >
              <Bell size={21} />
              {!!unread && <i />}
            </button>
            <button
              aria-label="Menu akaun"
              aria-expanded={menu === 'account'}
              className="account"
              onClick={() => open(menu === 'account' ? '' : 'account')}
            >
              <Avatar />
              {!user && <b>Log masuk</b>}
              <ChevronDown size={16} />
            </button>
            {shownMenu && (
              <section
                key={shownMenu}
                data-panel={shownMenu}
                data-exiting={menuExiting || undefined}
                inert={menuExiting}
                className="popover panel"
                onClick={(e) => {
                  if ((e.target as HTMLElement).closest('a,button')) open('')
                }}
              >
                {shownMenu === 'account' ? (
                  <Account />
                ) : (
                  <div className="stack">
                    <h3>Notifikasi</h3>
                    {notices.length ? (
                      notices.map((n) => (
                        <div key={n.id}>
                          <b>{n.title}</b>
                          <p>{n.body}</p>
                          <small>
                            {new Date(n.at).toLocaleString('ms-MY', { timeZone: 'Asia/Kuala_Lumpur' })}
                          </small>
                        </div>
                      ))
                    ) : (
                      <p>Tiada notifikasi.</p>
                    )}
                    <a href={portal ? '#' + page + '/push' : '#profil'} className="link">
                      Tetapan notifikasi
                    </a>
                  </div>
                )}
              </section>
            )}
          </div>
        </div>
      </header>
      <main className="frame">
        {import.meta.env.VITE_BROWSER_DEMO === 'true' && (
          <p className="demoNote">
            <b>Demo</b> Data disimpan pada pelayar ini sahaja. Gunakan maklumat dan resit contoh.
          </p>
        )}
        {settings.announcement && <p className="announcement">{settings.announcement}</p>}
        {portal ? <Portal key={route.join('/')} /> : <Customer key={route.join('/')} />}
      </main>
      <button
        className="theme"
        aria-label={light ? 'Mod gelap' : 'Mod cerah'}
        title={light ? 'Mod gelap' : 'Mod cerah'}
        onClick={() => theme(!light)}
      >
        {light ? <Moon /> : <Sun />}
      </button>
      {!portal && <nav className="mobile">{navigation}</nav>}
    </div>
  )
}
const routeNow = () => location.hash.slice(1) || 'utama'
function App() {
  const [state, set] = useState<State>(),
    [error, fail] = useState(false),
    [path, route] = useState(routeNow),
    [busy, wait] = useState(false),
    [login, show, loginExiting] = usePopupState(false),
    [message, say] = useState('')
  const [toastText, toastExiting] = usePresence(
    message || (error ? 'Sambungan terganggu. Menyambung semula…' : ''),
  )
  const timer = useRef<number>(0),
    seq = useRef(0),
    known = useRef<string | null>(null)
  function toast(msg: string) {
    say(msg)
    clearTimeout(timer.current)
    timer.current = window.setTimeout(() => say(''), 3500)
  }
  async function refresh() {
    const n = ++seq.current
    try {
      const data = await api<State>('state')
      if (n !== seq.current) return
      const last = data.notices[0]
      if (last && known.current !== null && known.current !== last.id && !last.read) {
        toast(last.title + ' · ' + last.body)
        chime()
      }
      known.current = last?.id || ''
      set(data)
      fail(false)
    } catch {
      fail(true)
    }
  }
  useEffect(() => {
    setup(refresh).catch(() => fail(true))
    const change = () => {
      route(routeNow())
      if (config) refresh()
    }
    window.addEventListener('hashchange', change)
    window.addEventListener('online', () => location.reload())
    let tick = 0
    const t = setInterval(() => {
      if (config && !document.hidden && (config.demo || ++tick % 8 === 0)) refresh()
    }, 8000)
    return () => {
      clearInterval(t)
      window.removeEventListener('hashchange', change)
    }
  }, [])
  useEffect(() => {
    if (auth && state?.user) return auth.watch(state.user.id, refresh)
  }, [state?.user?.id])
  async function run(action: string, p: unknown, msg?: string, done?: () => void) {
    if (busy) return
    say('')
    wait(true)
    try {
      await api(action, p)
      await refresh()
      if (msg) toast(msg)
      done?.()
    } catch (e) {
      toast((e as Error).message)
    } finally {
      wait(false)
    }
  }
  async function logout() {
    if (config.demo) return switchDemo('', 'utama')
    await unpush()
    await auth?.logout()
    go('utama')
    location.reload()
  }
  if (!state)
    return (
      <div className="splash">
        <img src="/logo.svg" />
        <h2>BookingKita</h2>
        {error && (
          <>
            <p>Tiada sambungan ke pelayan. Tempahan memerlukan internet.</p>
            <button className="primary" onClick={() => location.reload()}>
              Cuba lagi
            </button>
          </>
        )}
      </div>
    )
  return (
    <AppContext.Provider
      value={{
        ...state,
        message,
        shop: state.shops.find((s) => s.owner === state.user?.id),
        route: path.split('/'),
        run,
        busy,
        login: () => show(true),
        logout,
        refresh,
        toast,
      }}
    >
      <Shell />
      {login && <Login exiting={loginExiting} close={() => show(false)} />}
      {toastText && (
        <div key={toastText} className="toast" role="status" data-exiting={toastExiting || undefined}>
          {toastText}
        </div>
      )}
    </AppContext.Provider>
  )
}
createRoot(document.getElementById('root')!).render(<App />)
if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw-push.js').catch(() => {})
