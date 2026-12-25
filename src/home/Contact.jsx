import { useEffect, useRef, useState } from 'react';
import { prettyPhone, studio, telHref, waHref } from '../data/site';
import useReveal from '../lib/useReveal';
import { look } from './look';

const kinds = ['Home', 'Office', 'Restaurant', 'Turnkey'];

/** The front of the house in the evening. The doors open a little more with every answer. */
export default function Contact() {
  const ref = useRef(null);
  const [form, setForm] = useState({ kind: '', name: '', place: '', note: '' });
  useReveal(ref);
  const filled = [form.kind, form.name.trim(), form.place.trim(), form.note.trim()].filter(Boolean).length;
  useEffect(() => {
    look.knock = 0.12 + filled * 0.22;
    return () => {
      look.knock = 0.12;
    };
  }, [filled]);
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));
  const text = [
    `Hello ${studio.owner.split(' ')[0]}, I would like to talk about ${form.kind ? `${/^[AO]/.test(form.kind) ? 'an' : 'a'} ${form.kind.toLowerCase()} project` : 'a project'}.`,
    form.name.trim() && `Name: ${form.name.trim()}`,
    form.place.trim() && `Place: ${form.place.trim()}`,
    form.note.trim(),
  ]
    .filter(Boolean)
    .join('\n');

  return (
    <section
      id="contact"
      ref={ref}
      className="knk"
      data-tone="dark"
      data-ground="#2a0f26"
      aria-labelledby="contact-title"
    >
      <picture className="knk-still">
        <source type="image/avif" srcSet="/stills/evening.avif" />
        <img src="/stills/evening.jpg" alt="" width="1200" height="900" loading="lazy" decoding="async" />
      </picture>
      <div className="wrap knk-grid">
        <form
          className="knk-card"
          onSubmit={(e) => {
            e.preventDefault();
            window.open(waHref(text), '_blank', 'noopener,noreferrer');
          }}
        >
          <h2 id="contact-title" className="h-lg">
            Knock any time
          </h2>
          <p>
            Tell us a little and it arrives on {studio.owner.split(' ')[0]}’s WhatsApp, ready for a first conversation
            and a site visit.
          </p>
          <fieldset className="pick">
            <legend>What is it?</legend>
            {kinds.map((k) => (
              <label key={k}>
                <input type="radio" name="kind" value={k} checked={form.kind === k} onChange={set('kind')} />
                <span>{k}</span>
              </label>
            ))}
          </fieldset>
          <div className="two">
            <label className="field">
              <span>Your name</span>
              <input type="text" name="name" autoComplete="name" required value={form.name} onChange={set('name')} />
            </label>
            <label className="field">
              <span>Area and size</span>
              <input type="text" name="place" placeholder="Gotri, 3 BHK" value={form.place} onChange={set('place')} />
            </label>
          </div>
          <label className="field">
            <span>What would you like to change?</span>
            <textarea name="note" rows={2} value={form.note} onChange={set('note')} />
          </label>
          <div className="knk-send">
            <button type="submit" className="btn btn--ink">
              <span>Send on WhatsApp</span>
              <span className="btn-door" aria-hidden="true">
                <i />
              </span>
            </button>
            <a
              className="link"
              href={`mailto:${studio.email}?subject=${encodeURIComponent('Interior design enquiry')}&body=${encodeURIComponent(text)}`}
            >
              or send it by email
            </a>
          </div>
          <div className="knk-call">
            <span>Prefer to talk?</span>
            <a href={telHref(studio.phone)}>{prettyPhone(studio.phone)}</a>
            {studio.secondaryPhone && <a href={telHref(studio.secondaryPhone)}>{prettyPhone(studio.secondaryPhone)}</a>}
          </div>
        </form>
      </div>
    </section>
  );
}
