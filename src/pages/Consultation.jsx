import { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import Doorway from '../ui/Doorway';
import { ArrowLeft, ArrowRight, Check, Glyph, Plus } from '../ui/icons';
import { ROOM_FABRICS, ROOM_HOURS, ROOM_PAINTS, look } from '../home/look';
import { photoSrc } from '../lib/images';
import { useScroller } from '../lib/scroll';
import { studio, waHref } from '../data/site';

/* Three questions, three doorways. Answering one walks you through to the next room. */
const kinds = [
  {
    id: 'Home',
    sub: 'Flats, houses, one room',
    icon: 'M3 11l9-7 9 7M5 10v10h14V10M10 20v-6h4v6',
    photo: ['hiya-horizon', 1469],
  },
  {
    id: 'Office',
    sub: 'Workplaces and classrooms',
    icon: 'M4 21V5l8-3v19M12 9h8v12M7 8h2M7 12h2M7 16h2M15 13h2M15 17h2M2 21h20',
    photo: ['ahmedabad-office', 2182],
  },
  {
    id: 'Restaurant',
    sub: 'Cafés, restaurants, hotels',
    icon: 'M4 18h16M5 18a7 7 0 0 1 14 0M12 8V6M10 6h4',
    photo: ['krishnapark-waghodia', 2169],
  },
  {
    id: 'Turnkey',
    sub: 'Design to handover',
    icon: 'M15 5a4 4 0 1 1 0 8a4 4 0 0 1 0-8zM12.2 11.8L4 20M7 17l2 2M5 19l2 2',
    photo: ['vriund-residences', 1759],
  },
];
const SPACES = {
  Home: ['Whole home', 'Living', 'Kitchen', 'Bedrooms', 'Dining', 'Study', 'Balcony or terrace'],
  Office: ['Whole office', 'Reception', 'Workstations', 'Meeting rooms', 'Cabins', 'Classrooms'],
  Restaurant: ['Whole place', 'Dining area', 'Counter', 'Entrance', 'Outdoor seating'],
  Turnkey: ['Whole home', 'Whole office', 'Restaurant', 'Shop or showroom'],
};
const areas = ['Under 1,000', '1,000 to 2,000', 'Over 2,000'];
const labels = ['What are we designing?', 'Which spaces?', 'How do we reach you?'];
const GROUND = ['#c3d1c4', '#ecccc0', '#7a2f50'];
const LAST = 2;

export default function Consultation() {
  const [f, setF] = useState({ kind: '', spaces: [], area: '', name: '', phone: '', place: '', pref: 'WhatsApp' });
  const [style, setStyle] = useState(null);
  const heading = useRef(null);
  const moved = useRef(false);
  const scroller = useScroller();
  const navigate = useNavigate();
  // Steps live in the browser history, so a phone's back gesture returns to the previous question.
  const { state } = useLocation();
  const step = f.kind ? Math.min(LAST, state?.step ?? 0) : 0;
  const set = (k, v) => setF((s) => ({ ...s, [k]: v }));

  // A look chosen in the 3D room on the home page travels along.
  useEffect(() => {
    const v = look.read();
    if (!v) return;
    const name = (list, id) => list.find((x) => x.id === id)?.label;
    setStyle({
      text: `${name(ROOM_PAINTS, v.paint)} walls, ${name(ROOM_FABRICS, v.fabric)?.toLowerCase()} and ${name(ROOM_HOURS, v.hour)?.toLowerCase()} light`,
      chips: [ROOM_PAINTS.find((x) => x.id === v.paint)?.hex, ROOM_FABRICS.find((x) => x.id === v.fabric)?.hex],
    });
  }, []);
  useEffect(() => {
    if (!moved.current) return;
    heading.current?.focus({ preventScroll: true });
    if (window.scrollY > 0) scroller.to(0, { duration: 0.8 });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- scroller is a stable set of helpers
  }, [step]);

  const go = (n) => {
    moved.current = true;
    if (n < step) navigate(-1);
    else navigate('/consultation', { state: { step: Math.min(LAST, n) } });
  };
  const pickKind = (id) => {
    setF((s) => ({ ...s, kind: id, spaces: s.kind === id ? s.spaces : [] }));
    setTimeout(() => go(1), 260);
  };
  const toggle = (x) => set('spaces', f.spaces.includes(x) ? f.spaces.filter((y) => y !== x) : [...f.spaces, x]);
  const spaces = SPACES[f.kind] ?? SPACES.Home;
  const article = /^[AO]/.test(f.kind) ? 'an' : 'a';
  const text = [
    `Hello ${studio.owner.split(' ')[0]}, I would like to book a consultation${f.kind ? ` for ${article} ${f.kind.toLowerCase()} project` : ''}.`,
    f.spaces.length && `Spaces: ${f.spaces.join(', ')}`,
    f.area && `Area: ${f.area} sq ft`,
    f.place.trim() && `Location: ${f.place.trim()}`,
    style && `A look I liked: ${style.text}`,
    f.name.trim() && `Name: ${f.name.trim()}`,
    f.phone.trim() && `Phone: ${f.phone.trim()}`,
    `Please reply by ${f.pref === 'WhatsApp' ? 'WhatsApp' : 'phone call'}.`,
  ]
    .filter(Boolean)
    .join('\n');
  const photo = kinds.find((k) => k.id === f.kind)?.photo ?? ['samriddhi-60-onyx', 2225];

  return (
    <section
      className="cs"
      data-step={step}
      style={{ '--s': step }}
      data-tone={step === 2 ? 'dark' : 'light'}
      data-ground={GROUND[step]}
    >
      <div className="cs-arches" aria-hidden="true">
        <i />
        <i />
        <i />
      </div>
      <div className="wrap cs-grid">
        <div className="cs-main">
          <div className="cs-top">
            <ol aria-label="Progress">
              {labels.map((l, i) => (
                <li key={l} className={i < step ? 'is-done' : i === step ? 'is-now' : ''}>
                  <span className="sr">{`Step ${i + 1}, ${l} ${i < step ? 'done' : i === step ? 'current' : ''}`}</span>
                </li>
              ))}
            </ol>
            <p>{step + 1} of 3</p>
          </div>
          <h1 ref={heading} tabIndex={-1} className="h-xl" key={step}>
            {labels[step]}
          </h1>

          <div className="cs-body" key={`b${step}`}>
            {step === 0 && (
              <div className="cs-kinds">
                {kinds.map((k) => (
                  <button key={k.id} type="button" aria-pressed={f.kind === k.id} onClick={() => pickKind(k.id)}>
                    <Glyph d={k.icon} size={34} w={1.3} />
                    <span>
                      <strong>{k.id}</strong>
                      {k.sub}
                    </span>
                  </button>
                ))}
              </div>
            )}
            {step === 1 && (
              <>
                <div className="cs-spaces" role="group" aria-label="Spaces, choose all that apply">
                  {spaces.map((x) => {
                    const on = f.spaces.includes(x);
                    return (
                      <button key={x} type="button" aria-pressed={on} onClick={() => toggle(x)}>
                        {on ? <Check size={17} w={2} /> : <Plus size={17} w={2} />}
                        {x}
                      </button>
                    );
                  })}
                </div>
                <fieldset className="cs-area">
                  <legend>Area in sq ft, roughly</legend>
                  {areas.map((a) => (
                    <label key={a}>
                      <input type="radio" name="area" checked={f.area === a} onChange={() => set('area', a)} />
                      <span>{a}</span>
                    </label>
                  ))}
                </fieldset>
              </>
            )}
            {step === 2 && (
              <form
                id="cs-form"
                onSubmit={(e) => {
                  e.preventDefault();
                  window.open(waHref(text), '_blank', 'noopener,noreferrer');
                }}
              >
                <div className="two">
                  <label className="field">
                    <span>Your name</span>
                    <input
                      type="text"
                      autoComplete="name"
                      required
                      value={f.name}
                      onChange={(e) => set('name', e.target.value)}
                    />
                  </label>
                  <label className="field">
                    <span>Phone</span>
                    <input
                      type="tel"
                      inputMode="tel"
                      autoComplete="tel"
                      placeholder="+91"
                      value={f.phone}
                      onChange={(e) => set('phone', e.target.value)}
                    />
                  </label>
                </div>
                <label className="field">
                  <span>Where is it?</span>
                  <input
                    type="text"
                    placeholder="Alkapuri, Gotri, Manjalpur…"
                    value={f.place}
                    onChange={(e) => set('place', e.target.value)}
                  />
                </label>
                <fieldset className="cs-area">
                  <legend>Reply by</legend>
                  {['WhatsApp', 'Phone call'].map((a) => (
                    <label key={a}>
                      <input type="radio" name="pref" checked={f.pref === a} onChange={() => set('pref', a)} />
                      <span>{a}</span>
                    </label>
                  ))}
                </fieldset>
              </form>
            )}
          </div>

          {(f.kind || style) && (
            <p className="cs-brief">
              <strong>{f.kind ? `${f.kind} project` : 'Your brief'}</strong>
              {f.spaces.length > 0 && `, ${f.spaces.join(', ').toLowerCase()}`}
              {f.area && `, ${f.area.toLowerCase()} sq ft`}.
              {style && (
                <span className="cs-look">
                  {style.chips.map((c) => (
                    <i key={c} style={{ background: c }} />
                  ))}
                  {style.text}
                  <button
                    type="button"
                    onClick={() => {
                      look.clear();
                      setStyle(null);
                    }}
                  >
                    Remove
                  </button>
                </span>
              )}
            </p>
          )}

          <div className="cs-nav">
            {step > 0 && (
              <button type="button" className="cs-back" onClick={() => go(step - 1)}>
                <ArrowLeft size={20} /> Back
              </button>
            )}
            {step === 1 && (
              <button type="button" className="btn btn--ink" onClick={() => go(2)}>
                <span>{f.spaces.length ? 'Continue' : 'Not sure yet, continue'}</span>
                <span className="btn-door" aria-hidden="true">
                  <i />
                </span>
              </button>
            )}
            {step === 0 && f.kind && (
              <button type="button" className="link" onClick={() => go(1)}>
                Continue <ArrowRight size={18} />
              </button>
            )}
            {step === 2 && (
              <button type="submit" form="cs-form" className="btn btn--kesar">
                <span>Send on WhatsApp</span>
                <span className="btn-door" aria-hidden="true">
                  <i />
                </span>
              </button>
            )}
          </div>
        </div>
        <div className="cs-door">
          <Doorway
            key={photo.join()}
            src={photoSrc(...photo)}
            alt=""
            arch={1}
            thick={0.14}
            paint="#8b5170"
            amp={0.06}
            sizes="(max-width: 900px) 10px, 480px"
          />
        </div>
      </div>
    </section>
  );
}
