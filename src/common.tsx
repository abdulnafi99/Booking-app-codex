import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
  type FormEvent,
} from 'react'
import { ArrowLeft, Check, Download, X, Upload, Volume2, BellRing } from 'lucide-react'
import type { State, Shop } from '../shared'
import type { connect } from './firebase'
export type Config = { demo: boolean; publicKey: string; firebase: object }
export let config: Config
export let auth: ReturnType<typeof connect> | undefined
export const role = () => sessionStorage.demoRole ?? 'guest'
export async function setup(refresh: () => void) {
  if (import.meta.env.VITE_BROWSER_DEMO === 'true') {
    config = { demo: true, publicKey: '', firebase: {} }
    refresh()
    return
  }
  config = await fetch('/api/config').then((r) => r.json())
  if (config.demo) {
    localStorage.demoID ||= crypto.randomUUID()
    refresh()
  } else auth = (await import('./firebase')).connect(config.firebase, refresh)
}
export async function api<T = boolean>(path: string, body: unknown = {}): Promise<T> {
  if (import.meta.env.VITE_BROWSER_DEMO === 'true')
    return (await import('./browser-demo')).demoApi<T>(role(), path, body)
  const token = await auth?.token()
  const headers: Record<string, string> = { 'Content-Type': 'application/json' }
  if (config.demo) {
    headers['X-Demo'] = localStorage.demoID
    headers['X-Role'] = role()
  }
  if (token) headers.Authorization = 'Bearer ' + token
  const res = await fetch('/api/' + path, { method: 'POST', body: JSON.stringify(body), headers })
  if (!res.ok) throw Error((await res.json().catch(() => null))?.error || 'Sambungan terganggu. Cuba lagi.')
  return res.json()
}
export function go(path: string) {
  location.hash = path
  window.scrollTo(0, 0)
}
export const money = (v: number) => 'RM' + Number(v.toFixed(2))
export const dateLabel = (n: number) =>
  new Date(n).toLocaleDateString('ms-MY', {
    timeZone: 'Asia/Kuala_Lumpur',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
export type Context = State & {
  message: string
  shop?: Shop
  route: string[]
  busy: boolean
  run: (action: string, p: unknown, msg?: string, done?: () => void) => Promise<void>
  toast: (msg: string) => void
  login: () => void
  logout: () => void
  refresh: () => void
}
export const AppContext = createContext<Context>(null!)
export const useApp = () => useContext(AppContext)
export function Modal({
  title,
  exiting,
  close,
  children,
}: {
  title: string
  exiting: boolean
  close: () => void
  children: ReactNode
}) {
  const ref = useRef<HTMLDialogElement>(null)
  const { message } = useApp()
  useEffect(() => {
    const dialog = ref.current!
    dialog.showModal()
    return () => dialog.close()
  }, [])
  return (
    <dialog
      ref={ref}
      data-exiting={exiting || undefined}
      onCancel={(event) => {
        event.preventDefault()
        close()
      }}
      onClick={(e) => {
        if (e.target === ref.current) close()
      }}
    >
      <div className="modalContent" inert={exiting}>
        <div className="row">
          <h2>{title}</h2>
          <button className="icon" onClick={close} aria-label="Tutup">
            <X />
          </button>
        </div>
        {children}
        {!exiting && message && (
          <div key={message} className="modalStatus" role="status">
            {message}
          </div>
        )}
      </div>
    </dialog>
  )
}
export function Consent() {
  return (
    <label className="consent">
      <input type="checkbox" name="consent" required />{' '}
      <span>
        Saya bersetuju dengan{' '}
        <a download href="/Terma-PDPA.pdf">
          Terma & Syarat dan Notis PDPA (PDF) <Download size={13} />
        </a>{' '}
        serta pemprosesan data peribadi saya.
      </span>
    </label>
  )
}
export function Heading({ title, back, aside }: { title: string; back?: string; aside?: ReactNode }) {
  return (
    <div className="heading row">
      <div className="flex">
        {back && (
          <button aria-label="Kembali" className="icon" onClick={() => go(back)}>
            <ArrowLeft />
          </button>
        )}
        <h1>{title}</h1>
      </div>
      {aside}
    </div>
  )
}
export function Empty({ children }: { children: ReactNode }) {
  return <div className="panel empty">{children}</div>
}
export function form(e: FormEvent<HTMLFormElement>) {
  e.preventDefault()
  return Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>
}
export function Submit({ children }: { children: ReactNode }) {
  const { busy } = useApp()
  return (
    <button disabled={busy} className="primary">
      {busy ? 'Sila tunggu…' : children}
    </button>
  )
}
export function FileField({
  label,
  value,
  onChange,
  small = false,
}: {
  label: string
  value: string
  onChange: (s: string) => void
  small?: boolean
}) {
  const { toast } = useApp()
  const [loading, set] = useState(false)
  return (
    <label>
      {label}
      <span className="upload flex">
        {value && <img src={value} />}
        <Upload size={18} />
        {loading ? 'Memproses…' : value ? 'Tukar imej' : 'Pilih imej'}
        <input
          type="file"
          accept="image/png,image/jpeg,image/webp"
          onChange={async (e) => {
            const file = e.target.files?.[0]
            if (!file) return
            set(true)
            try {
              const img = await createImageBitmap(file)
              const canvas = document.createElement('canvas'),
                scale = Math.min(1, (small ? 850 : 1550) / Math.max(img.width, img.height))
              canvas.width = img.width * scale
              canvas.height = img.height * scale
              const ctx = canvas.getContext('2d')!
              ctx.fillStyle = 'white'
              ctx.fillRect(0, 0, canvas.width, canvas.height)
              ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
              img.close()
              for (const q of [0.94, 0.8, 0.65, 0.5]) {
                const data = canvas.toDataURL('image/jpeg', q)
                if (data.length < (small ? 260000 : 650000)) {
                  onChange(data)
                  return
                }
              }
              throw Error()
            } catch {
              toast('Imej tidak sah atau terlalu besar.')
            } finally {
              set(false)
            }
          }}
        />
      </span>
    </label>
  )
}
let audio: AudioContext | undefined
window.addEventListener('pointerdown', () => {
  if (window.AudioContext) {
    audio ??= new AudioContext()
    void audio.resume()
  }
})
export function chime() {
  if (!audio || localStorage.sound === 'off') return
  for (const [i, f] of [660, 880].entries()) {
    const osc = audio.createOscillator(),
      gain = audio.createGain(),
      at = audio.currentTime + i * 0.13
    osc.frequency.value = f
    gain.gain.setValueAtTime(0.08, at)
    gain.gain.exponentialRampToValueAtTime(0.001, at + 0.45)
    osc.connect(gain).connect(audio.destination)
    osc.start(at)
    osc.stop(at + 0.5)
  }
}
async function sub() {
  return (await navigator.serviceWorker.getRegistration())?.pushManager.getSubscription()
}
export async function unpush() {
  if ('PushManager' in window)
    try {
      const s = await sub()
      if (s) {
        await api('push/remove', s).catch(() => {})
        await s.unsubscribe()
      }
    } catch {}
}
export function PushCard() {
  const { toast } = useApp()
  const [ready, set] = useState(false),
    [sound, setSound] = useState(localStorage.sound !== 'off')
  const supported =
    !!config.publicKey &&
    'PushManager' in window &&
    'Notification' in window &&
    'serviceWorker' in navigator
  useEffect(() => {
    if (supported)
      sub()
        .then(async (s) => {
          if (s && Notification.permission === 'granted') set(await api('push/check', s))
        })
        .catch(() => set(false))
  }, [])
  async function toggle() {
    try {
      if (ready) {
        await unpush()
        set(false)
        return
      }
      if ((await Notification.requestPermission()) !== 'granted')
        throw Error('Benarkan notifikasi dalam tetapan pelayar.')
      const reg = await navigator.serviceWorker.ready
      const s =
        (await reg.pushManager.getSubscription()) ||
        (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: config.publicKey }))
      set(await api('push/register', s))
    } catch (e) {
      toast((e as Error).message)
    }
  }
  return (
    <section className="panel stack">
      <h3 className="flex">
        <BellRing /> Push Notifications
      </h3>
      <div className="row">
        <span className="flex">
          <Volume2 size={18} /> Bunyi notifikasi
        </span>
        <input
          aria-label="Bunyi notifikasi"
          type="checkbox"
          checked={sound}
          onChange={() => {
            localStorage.sound = sound ? 'off' : 'on'
            setSound(!sound)
            chime()
          }}
        />
      </div>
      <span className={ready ? 'good flex' : 'muted'}>
        {ready ? (
          <>
            <Check size={16} /> Background Push Ready
          </>
        ) : supported ? (
          'Push latar belakang belum aktif'
        ) : (
          'Push tidak tersedia pada pelayar atau pelayan ini.'
        )}
      </span>
      <div className="flex">
        <button className="secondary" disabled={!supported} onClick={toggle}>
          {ready ? 'Nyahaktifkan' : 'Aktifkan Push'}
        </button>
        <button
          className="secondary"
          disabled={!ready}
          onClick={async () => {
            try {
              await api('push/test', await sub())
              toast('Ujian dihantar.')
            } catch (e) {
              set(false)
              toast((e as Error).message)
            }
          }}
        >
          Test Push
        </button>
      </div>
    </section>
  )
}
