import { useEffect, useRef } from 'react';
import Doorway from '../ui/Doorway';
import { Mark } from '../ui/icons';
import { stats, studio, testimonials } from '../data/site';
import { photoSrc } from '../lib/images';
import { calm } from '../lib/ticker';
import useReveal from '../lib/useReveal';

function Count({ value, suffix }) {
  const ref = useRef(null);
  useEffect(() => {
    if (calm()) return undefined;
    const el = ref.current;
    let raf = 0;
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        io.disconnect();
        const t0 = performance.now();
        const step = (now) => {
          const t = Math.min(1, (now - t0) / 1500);
          el.textContent = `${Math.round(value * (1 - (1 - t) ** 4))}${suffix}`;
          if (t < 1) raf = requestAnimationFrame(step);
        };
        raf = requestAnimationFrame(step);
      },
      { threshold: 0.6 },
    );
    io.observe(el);
    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
    };
  }, [value, suffix]);
  return (
    <span ref={ref}>
      {value}
      {suffix}
    </span>
  );
}

export function Studio() {
  const ref = useRef(null);
  useReveal(ref);
  return (
    <section
      id="studio"
      ref={ref}
      className="std"
      data-tone="light"
      data-ground="#ecccc0"
      aria-labelledby="studio-title"
    >
      <div className="wrap std-grid">
        <div className="std-door" data-rv="fade">
          <Doorway
            src={photoSrc('vriund-residences', 1759)}
            alt="Bedroom with a lit, arched headboard wall and marble floor, Vriund Residences"
            arch={1}
            thick={0.15}
            paint="#e0b3a4"
            amp={0.06}
            sizes="(max-width: 900px) 88vw, 560px"
          />
        </div>
        <div className="std-copy">
          <h2 id="studio-title" className="h-xl" data-rv>
            Design begins with listening
          </h2>
          <p className="lead" data-rv style={{ '--d': '.08s' }}>
            Before we sketch, we learn how you live, how your team works and what you want to feel when you walk through
            the door.
          </p>
          <p data-rv style={{ '--d': '.14s' }}>
            {studio.name} is owned and run by {studio.owner}. Our in-house team handles concept, detailing, procurement
            and site execution, so every decision stays true to the original idea, from the first drawing to the final
            styling.
          </p>
          <p className="std-sign" data-rv style={{ '--d': '.2s' }}>
            <Mark size={30} />
            <span>
              <strong>{studio.owner}</strong>Owner, {studio.name}
            </span>
          </p>
        </div>
        <dl className="std-stats" data-rv>
          {stats.map((s) => (
            <div key={s.label}>
              <dd>
                <Count value={s.value} suffix={s.suffix} />
              </dd>
              <dt>{s.label}</dt>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}

const PAINTS = [
  ['#c3d1c4', '#ecccc0', '#7a2f50', '#f0a63c'],
  ['#f0a63c', '#c3d1c4', '#ecccc0', '#2a0f26'],
  ['#ecccc0', '#f0a63c', '#c3d1c4', '#7a2f50'],
];
const Arches = ({ colours }) => (
  <svg className="arches" viewBox="0 0 120 132" aria-hidden="true">
    {colours.map((c, i) => {
      const r = 60 - i * 14.5;
      return <path key={c} fill={c} d={`M${60 - r} 132V60a${r} ${r} 0 0 1 ${r * 2} 0v72Z`} />;
    })}
  </svg>
);

export function Words() {
  const ref = useRef(null);
  useReveal(ref);
  return (
    <section ref={ref} className="wrd" data-tone="dark" data-ground="#7a2f50" aria-labelledby="words-title">
      <div className="wrap">
        <h2 id="words-title" className="h-lg" data-rv>
          What clients said once they had the keys
        </h2>
        <ul>
          {testimonials.map((t, i) => (
            <li key={t.author} data-rv style={{ '--d': `${i * 0.12}s` }}>
              <figure>
                <Arches colours={PAINTS[i % 3]} />
                <blockquote>
                  <p>{t.quote}</p>
                </blockquote>
                <figcaption>
                  <strong>{t.author}</strong>
                  {t.role}
                </figcaption>
              </figure>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
