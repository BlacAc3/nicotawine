import { useEffect, useRef, useState } from 'react'
import { useArrivals } from './arrive.js'
import { shop } from './config.js'
import { bySlug, wines } from './data/wines.js'
import { producers } from './data/producers.js'
import { story } from './data/story.js'
import { Footer, Header } from './components/Frame.jsx'
import { Heading, Icon } from './components/ui.jsx'

const copy = story.contact
const title = (w) => (w.name.includes(producers[w.producer].name) ? w.name : `${producers[w.producer].name} ${w.name}`)
const blank = { name: '', email: '', where: '', message: '' }

const Field = ({ label, hint, error, id, as: As = 'input', ...p }) => (
  <div>
    <label htmlFor={id} className="mb-1.5 block font-semibold">{label}{hint && <span className="font-normal text-soft"> ({hint})</span>}</label>
    <As id={id} name={id} aria-invalid={!!error} aria-describedby={error ? `${id}-error` : undefined} className="field" {...p} />
    {error && <p id={`${id}-error`} className="mt-1.5 font-semibold text-claret">{error}</p>}
  </div>
)

export default function Contact() {
  useArrivals()
  const [topic, setTopic] = useState('order'), [picked, setPicked] = useState([]), [form, setForm] = useState(blank)
  const [errors, setErrors] = useState({}), [state, setState] = useState('idle'), [copied, setCopied] = useState(false), done = useRef(null)
  // Arriving from a wine's page brings that wine along.
  useEffect(() => { const w = bySlug(new URLSearchParams(location.search).get('wine')); if (w) setPicked([w.slug]) }, [])
  useEffect(() => { if (state === 'done') done.current?.focus() }, [state])

  const set = (e) => { const { name, value } = e.target; setForm((f) => ({ ...f, [name]: value })); setErrors((x) => ({ ...x, [name]: undefined })) }
  const list = picked.map(bySlug), subject = `${copy.topics[topic]}${list.length ? `: ${list.map(title).join(', ')}` : ''}`
  const body = [form.message.trim(), list.length && `Wines:\n${list.map((w) => `- ${title(w)}`).join('\n')}`, form.where && `Going to: ${form.where}`, `${form.name}\n${form.email}`].filter(Boolean).join('\n\n')

  const send = async (e) => {
    e.preventDefault()
    const wrong = {}
    if (!form.name.trim()) wrong.name = 'Tell us your name.'
    if (!/^\S+@\S+\.\S+$/.test(form.email.trim())) wrong.email = 'Enter an email address we can reply to.'
    if (!form.message.trim() && !picked.length) wrong.message = 'Choose a wine above or write us a line.'
    setErrors(wrong)
    const first = Object.keys(wrong)[0]
    if (first) return document.getElementById(first).focus()
    if (!shop.formUrl) { location.href = `mailto:${shop.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`; return setState('done') }
    setState('sending')
    try {
      const r = await fetch(shop.formUrl, { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify({ topic: copy.topics[topic], wines: list.map(title), ...form }) })
      if (!r.ok) throw new Error(r.status)
      setState('done')
    } catch { setState('failed') }
  }
  const copyText = () => navigator.clipboard?.writeText(`${subject}\n\n${body}`).then(() => setCopied(true), () => {})
  const ways = [['Email', shop.email, `mailto:${shop.email}`], ['Phone', shop.phone, `tel:${shop.phone.replace(/[^+\d]/g, '')}`], ['Address', shop.address], ['Hours', shop.hours]].filter((w) => w[1])

  return (
    <>
      <Header home="/" page="/contact/" />
      <main data-solid className="blush grain relative min-h-svh px-5 pt-28 pb-24 wide:px-[6.5vw] wide:pt-40 wide:pb-36">
        <div className="grid gap-12 lg:grid-cols-[5fr_7fr] lg:gap-[7vw]">
          <div>
            <Heading as="h1" {...copy} className="text-[clamp(2.6rem,5.4vw,5rem)]" />
            <p className="mt-5 max-w-[44ch]">{copy.text}</p>
            <dl className="mt-8 max-w-md">
              {ways.map(([k, v, href]) => <div key={k} className="grid grid-cols-[5.5rem_1fr] items-center gap-3 border-t border-line py-2"><dt className="text-soft">{k}</dt><dd className="font-semibold">{href ? <a className="link inline-flex min-h-11 items-center break-all" href={href}>{v}</a> : v}</dd></div>)}
            </dl>
            <div aria-hidden="true" className="relative mt-10 hidden h-[34vh] opacity-30 lg:block"><div className="sketch inset-0" style={{ '--img': 'url(/sketches/decanter.webp)' }} /></div>
          </div>

          {state === 'done' ? (
            <div ref={done} tabIndex={-1} className="self-start border-t border-line pt-8 outline-none">
              <h2 className="display text-3xl">{shop.formUrl ? copy.sent : copy.opened}</h2>
              <p className="mt-3 max-w-[46ch]">{shop.formUrl ? copy.sentText : `${copy.openedText} ${shop.email}.`}</p>
              <div className="mt-6 flex flex-wrap gap-3">
                {!shop.formUrl && <button type="button" className="btn" onClick={copyText}>{copied ? 'Copied' : 'Copy the message'}</button>}
                <button type="button" className="btn btn-line" onClick={() => { setState('idle'); setCopied(false) }}>{shop.formUrl ? 'Write another' : 'Back to the form'}</button>
              </div>
            </div>
          ) : (
            <form onSubmit={send} noValidate className="grid max-w-2xl gap-6">
              <fieldset>
                <legend className="mb-2 font-semibold">What is it about?</legend>
                <div className="flex flex-wrap gap-2">
                  {Object.entries(copy.topics).map(([k, t]) => <label key={k} className="chip cursor-pointer"><input type="radio" name="topic" className="sr-only" checked={topic === k} onChange={() => setTopic(k)} />{t}</label>)}
                </div>
              </fieldset>

              <div>
                <label htmlFor="wine" className="mb-1.5 block font-semibold">Which wines?{topic !== 'order' && <span className="font-normal text-soft"> (optional)</span>}</label>
                <select id="wine" value="" className="field" onChange={(e) => { const v = e.target.value; setPicked((p) => [...p, v]); setErrors((x) => ({ ...x, message: undefined })) }}>
                  <option value="" disabled>{picked.length ? 'Add another wine' : 'Choose a wine'}</option>
                  {wines.filter((w) => !picked.includes(w.slug)).map((w) => <option key={w.slug} value={w.slug}>{title(w)}</option>)}
                </select>
                {!!list.length && (
                  <ul className="mt-3 flex flex-wrap gap-x-3 gap-y-2" aria-label="Wines you chose">
                    {list.map((w) => (
                      <li key={w.slug} className="flex items-center gap-2 border-b-[1.5px] border-ink pl-1">
                        <img src={`/bottles/${w.slug}.webp`} alt="" width="22" height="61" className="h-15 w-auto" />
                        <span className="font-label text-xl leading-none">{title(w)}</span>
                        <button type="button" aria-label={`Remove ${title(w)}`} className="grid size-11 place-items-center active:scale-95" onClick={() => setPicked((p) => p.filter((s) => s !== w.slug))}><Icon name="close" /></button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <Field id="message" as="textarea" rows="4" label="Your message" hint={picked.length ? 'optional' : ''} placeholder={copy.hints[topic]} value={form.message} onChange={set} error={errors.message} />
              <div className="grid gap-6 sm:grid-cols-2">
                <Field id="name" label="Your name" autoComplete="name" value={form.name} onChange={set} error={errors.name} />
                <Field id="email" type="email" inputMode="email" label="Email" autoComplete="email" autoCapitalize="none" value={form.email} onChange={set} error={errors.email} />
              </div>
              {topic === 'order' && <Field id="where" label="Town and postcode" hint="so we can price delivery" autoComplete="postal-code" value={form.where} onChange={set} />}
              <div>
                <button type="submit" className="btn w-full sm:w-auto" disabled={state === 'sending'}>{state === 'sending' ? 'Sending' : shop.formUrl ? copy.send : copy.write}</button>
                <p role="status" className="mt-3 text-[1.15rem] text-soft">{state === 'failed' ? `That didn’t go through. Check your connection and try again, or email ${shop.email}.` : shop.formUrl ? copy.note : copy.noteEmail}</p>
              </div>
            </form>
          )}
        </div>
      </main>
      <Footer home="/" />
    </>
  )
}
