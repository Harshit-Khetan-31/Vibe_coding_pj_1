import { useEffect, useState } from 'react'
import type { DemoId } from '../../content/projects'
import './Demo.css'

/**
 * A working miniature of each project: the one idea at its centre, small enough
 * to understand by touching it. Loaded only when a project is first opened.
 */
export default function Demo({ id }: { id: DemoId }) {
  switch (id) {
    case 'attendance':
      return <Attendance />
    case 'scrap':
      return <Scrap />
    case 'queue':
      return <Queue />
    case 'hash':
      return <Hash />
    case 'cipher':
      return <Cipher />
  }
}

/* ---- CampusMate: can I skip tomorrow? -------------------------------------- */

const REQUIRED = 0.75

function Attendance() {
  const [held, setHeld] = useState(40)
  const [missed, setMissed] = useState(7)
  const attended = held - missed
  const share = attended / held
  const safe = share >= REQUIRED
  const spare = Math.floor(attended / REQUIRED - held + 1e-9)
  const needed = Math.ceil((REQUIRED * held - attended) / (1 - REQUIRED) - 1e-9)
  const classes = (n: number) => `${n} more ${n === 1 ? 'class' : 'classes'}`

  return (
    <div className="demo">
      <p className="demo__figure" data-tone={safe ? 'good' : 'bad'}>
        {Math.round(share * 100)}%
      </p>
      <p className="demo__verdict" role="status">
        {!safe
          ? `Attend the next ${needed} in a row to get back to 75%.`
          : spare > 0
            ? `You can miss ${classes(spare)} and still have 75%.`
            : 'Right on the line. Do not miss the next one.'}
      </p>
      <label className="demo__slider">
        <span>Classes held</span>
        <output>{held}</output>
        <input
          type="range"
          min={10}
          max={80}
          value={held}
          onChange={(e) => {
            const n = Number(e.target.value)
            setHeld(n)
            setMissed((m) => Math.min(m, n))
          }}
        />
      </label>
      <label className="demo__slider">
        <span>Classes missed</span>
        <output>{missed}</output>
        <input
          type="range"
          min={0}
          max={Math.min(held, 40)}
          value={missed}
          onChange={(e) => setMissed(Number(e.target.value))}
        />
      </label>
    </div>
  )
}

/* ---- Scrappy: one's scrap, another's raw material --------------------------- */

const MATCHES = [
  { scrap: 'Steel offcuts', from: 'Car parts factory', to: 'Steel mill', becomes: 'New steel sheet' },
  { scrap: 'Cardboard', from: 'Packaging plant', to: 'Paper mill', becomes: 'Recycled paper' },
  { scrap: 'PET bottles', from: 'Drinks company', to: 'Textile maker', becomes: 'Polyester yarn' },
]

function Scrap() {
  const [pick, setPick] = useState(0)
  const m = MATCHES[pick]
  return (
    <div className="demo">
      <div className="demo__choices" role="group" aria-label="Choose a material">
        {MATCHES.map((x, i) => (
          <button key={x.scrap} type="button" aria-pressed={i === pick} onClick={() => setPick(i)}>
            {x.scrap}
          </button>
        ))}
      </div>
      <div className="match" key={m.scrap} role="status">
        <div>
          <span>Scrap for</span>
          <strong>{m.from}</strong>
        </div>
        <div className="match__line" aria-hidden="true">
          <i />
        </div>
        <div>
          <span>Raw material for</span>
          <strong>{m.to}</strong>
        </div>
      </div>
      <p className="demo__verdict">{m.scrap} become{m.scrap === 'Cardboard' ? 's' : ''} {m.becomes.toLowerCase()}.</p>
    </div>
  )
}

/* ---- OPDesk: next patient, please ------------------------------------------- */

const FEE = 300

function Queue() {
  const [now, setNow] = useState(4)
  const [last, setLast] = useState(8)
  const waiting = Array.from({ length: last - now }, (_, i) => now + 1 + i)
  return (
    <div className="demo">
      <div className="queue">
        <div className="queue__now" role="status">
          <span>Now seeing</span>
          <strong key={now}>{now}</strong>
        </div>
        <ol className="queue__line" aria-label="Waiting">
          {waiting.slice(0, 7).map((n) => (
            <li key={n}>{n}</li>
          ))}
          {waiting.length > 7 && <li className="queue__more">+{waiting.length - 7}</li>}
          {waiting.length === 0 && <li className="queue__empty">Nobody waiting</li>}
        </ol>
      </div>
      <p className="demo__verdict">
        {now} seen today, ₹{(now * FEE).toLocaleString('en-IN')} collected.
      </p>
      <div className="demo__choices">
        <button type="button" disabled={now >= last} onClick={() => setNow(now + 1)}>
          Call next
        </button>
        <button type="button" disabled={last - now >= 20} onClick={() => setLast(last + 1)}>
          Add a patient
        </button>
      </div>
    </div>
  )
}

/* ---- Pakka Saboot: touch the video and see ---------------------------------- */

const PARTS = 8

async function fingerprint(text: string): Promise<string> {
  if (!crypto.subtle) return 'needs https'
  const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text))
  return [...new Uint8Array(bytes)].slice(0, 8).map((b) => b.toString(16).padStart(2, '0')).join('')
}

function Hash() {
  const [edited, setEdited] = useState<boolean[]>(() => Array(PARTS).fill(false))
  const [focus, setFocus] = useState(2)
  const [prints, setPrints] = useState({ sealed: '', current: '' })
  const touched = edited.flatMap((e, i) => (e ? [i + 1] : []))

  useEffect(() => {
    let live = true
    const part = `video part ${focus + 1}`
    Promise.all([fingerprint(part), fingerprint(edited[focus] ? `${part}, edited` : part)])
      .then(([sealed, current]) => live && setPrints({ sealed, current }))
    return () => {
      live = false
    }
  }, [edited, focus])

  return (
    <div className="demo">
      <div className="film" role="group" aria-label="Video parts. Press one to edit it.">
        {edited.map((e, i) => (
          <button
            key={i}
            type="button"
            aria-pressed={e}
            aria-label={`Part ${i + 1}`}
            onClick={() => {
              setFocus(i)
              setEdited(edited.map((v, k) => (k === i ? !v : v)))
            }}
          >
            {i + 1}
          </button>
        ))}
      </div>
      <p className="demo__verdict" role="status" data-tone={touched.length ? 'bad' : 'good'}>
        {touched.length
          ? `Edited in part ${touched.join(', ')}. This is not the original.`
          : 'Untouched since it was recorded. Press any part to edit it.'}
      </p>
      <dl className="prints">
        <dt>Part {focus + 1}, recorded</dt>
        <dd>{prints.sealed}</dd>
        <dt>Part {focus + 1}, now</dt>
        <dd data-tone={edited[focus] ? 'bad' : 'good'}>{prints.current}</dd>
      </dl>
    </div>
  )
}

/* ---- Secure Messenger: be the server ---------------------------------------- */

const toBase64 = (bytes: Uint8Array) => btoa(String.fromCharCode(...bytes))

function Cipher() {
  const [text, setText] = useState('Meet at the library at six')
  const [changed, setChanged] = useState(false)
  const [key, setKey] = useState<CryptoKey | null>(null)
  const [seen, setSeen] = useState<{ server: string; bob: string | null }>({ server: '', bob: '' })

  // made in this page, and gone with it
  useEffect(() => {
    let live = true
    crypto.subtle
      ?.generateKey({ name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt'])
      .then((k) => live && setKey(k))
    return () => {
      live = false
    }
  }, [])

  useEffect(() => {
    if (!key) return
    let live = true
    const send = async () => {
      const iv = crypto.getRandomValues(new Uint8Array(12))
      const sealed = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, new TextEncoder().encode(text)))
      if (changed) sealed[0] ^= 1
      const bob = await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, key, sealed).then(
        (b) => new TextDecoder().decode(b),
        () => null,
      )
      if (live) setSeen({ server: toBase64(sealed), bob })
    }
    void send()
    return () => {
      live = false
    }
  }, [key, text, changed])

  const refused = seen.bob === null
  return (
    <div className="demo">
      <label className="cipher__write">
        <span>You write</span>
        <input type="text" value={text} maxLength={40} autoComplete="off" onChange={(e) => setText(e.target.value)} />
      </label>
      <dl className="prints cipher__seen">
        <dt>The server gets</dt>
        <dd>{key ? seen.server : 'needs https'}</dd>
        <dt>Your friend reads</dt>
        <dd className="cipher__read" data-tone={refused ? 'bad' : 'good'} role="status">
          {refused ? 'Refused. Someone changed this on the way.' : seen.bob}
        </dd>
      </dl>
      <div className="demo__choices">
        <button type="button" aria-pressed={changed} onClick={() => setChanged(!changed)}>
          Change it on the way
        </button>
      </div>
    </div>
  )
}
