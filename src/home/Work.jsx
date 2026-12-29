import { useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import Doorway from '../ui/Doorway';
import { TLink } from '../ui/Threshold';
import { ArrowRight } from '../ui/icons';
import { getProjectsByCategory, projects } from '../data/projects';
import { calm } from '../lib/ticker';
import useReveal from '../lib/useReveal';

/* The portfolio as the front of a building on wide screens, and as windows to swipe through on phones.
   Each row: how the tops are shaped, then project and width in twelfths. */
const ROWS = [
  {
    round: true,
    items: [
      ['hiya-horizon', 4],
      ['vrund-palace', 4],
      ['auro-vivanta', 4],
    ],
  },
  {
    round: false,
    items: [
      ['samriddhi-60-onyx', 4],
      ['aaranya-99', 4],
      ['ankleshwar', 4],
    ],
  },
  {
    round: true,
    items: [
      ['janmahal-sayajigunj-office', 3],
      ['manjalpur-office', 3],
      ['racecourse-office', 3],
      ['ahmedabad-office', 3],
    ],
  },
  {
    round: false,
    items: [
      ['studio', 3],
      ['krishnapark-waghodia', 4],
      ['jayant-packing', 3],
      ['yours', 2],
    ],
  },
];
const PLACE = Object.fromEntries(
  ROWS.flatMap((r, row) => r.items.map(([slug, span]) => [slug, { row, span, round: r.round }])),
);
const FILTERS = [
  ['all', 'All'],
  ['residential', 'Homes'],
  ['commercial', 'Offices'],
  ['hospitality', 'Restaurant'],
  ['industrial', 'Industrial'],
];
const bySlug = Object.fromEntries(projects.map((p) => [p.slug, p]));
const ordered = ROWS.flatMap((r) => r.items.map(([slug]) => slug)).filter((s) => bySlug[s]);
const line = (p) => [p.type, p.location].filter(Boolean).join(', ');

function Window({ project, round, wide }) {
  const ref = useRef(null);
  const door = useRef(null);
  return (
    <TLink
      ref={ref}
      to={`/projects/${project.category}/${project.slug}`}
      className="win"
      door={() => ({ node: ref.current.querySelector('.doorway'), view: door.current?.view })}
      onPointerEnter={(e) => {
        if (e.pointerType === 'mouse') door.current?.view?.zoom(0.16, 3);
      }}
      onPointerLeave={() => door.current?.view?.zoom(0, 3)}
    >
      <span className="win-frame">
        <Doorway
          handle={door}
          src={project.cover}
          alt={`${project.images[0].caption}, ${project.title}`}
          arch={round ? 1 : 0.42}
          thick={0.13}
          paint="#dccdb6"
          amp={0.058}
          sizes={wide ? '92vw' : '(max-width: 640px) 110vw, (max-width: 1200px) 46vw, 620px'}
          className={round ? 'is-round' : 'is-low'}
        />
        <span className="win-sill" aria-hidden="true" />
      </span>
      <span className="win-text">
        <strong>{project.title}</strong>
        <span>{line(project)}</span>
      </span>
    </TLink>
  );
}

export default function Work() {
  const ref = useRef(null),
    strip = useRef(null);
  const [filter, setFilter] = useState('all');
  const [at, setAt] = useState(0);
  useReveal(ref);
  const all = filter === 'all';
  const shown = all ? ordered : ordered.filter((s) => bySlug[s].category === filter);
  const count = (k) => (k === 'all' ? projects.length : getProjectsByCategory(k).length);

  const choose = (k) => {
    const apply = () => {
      flushSync(() => setFilter(k));
      strip.current.scrollLeft = 0;
    };
    if (document.startViewTransition && !calm()) document.startViewTransition(apply);
    else apply();
  };

  // which window the visitor has swiped to
  useEffect(() => {
    const el = strip.current;
    let raf = 0;
    const read = () => {
      raf = 0;
      const step = el.firstElementChild.getBoundingClientRect().width + parseFloat(getComputedStyle(el).columnGap || 0);
      setAt(Math.round(el.scrollLeft / step));
    };
    const on = () => {
      raf ||= requestAnimationFrame(read);
    };
    el.addEventListener('scroll', on, { passive: true });
    return () => {
      el.removeEventListener('scroll', on);
      cancelAnimationFrame(raf);
    };
  }, []);

  const total = shown.length + (all ? 1 : 0);
  return (
    <section id="work" ref={ref} className="wk" data-tone="light" data-ground="#f9f6f0" aria-labelledby="work-title">
      <div className="wrap wk-head">
        <h2 id="work-title" className="h-xl" data-rv>
          Selected work
        </h2>
        <div data-rv style={{ '--d': '.08s' }}>
          <p className="lead">
            Homes, offices, a restaurant and a recording studio by Anvee Interiors. Open any one to look inside.
          </p>
          <div className="wk-filter" role="group" aria-label="Show one kind of project">
            {FILTERS.map(([k, label]) => (
              <button key={k} type="button" aria-pressed={filter === k} onClick={() => choose(k)}>
                {label} <span>{count(k)}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
      <div className="wk-wall">
        <ul ref={strip} className={`wk-grid${all ? '' : ` is-some is-some--${Math.min(3, shown.length)}`}`}>
          {shown.map((slug) => {
            const { row, span, round } = PLACE[slug];
            return (
              <li key={slug} style={{ '--span': span, '--row': row + 1, viewTransitionName: `win-${slug}` }}>
                <Window project={bySlug[slug]} round={round} wide={shown.length === 1} />
              </li>
            );
          })}
          {all && (
            <li key="yours" style={{ '--span': PLACE.yours.span, '--row': PLACE.yours.row + 1 }}>
              <TLink to="/consultation" className="win win--yours">
                <span className="win-frame" aria-hidden="true">
                  <span className="yours">
                    <i />
                    <i />
                  </span>
                  <span className="win-sill" />
                </span>
                <span className="win-text">
                  <strong>Your project</strong>
                  <span>Start with a conversation</span>
                </span>
              </TLink>
            </li>
          )}
        </ul>
        <div className="wrap wk-foot">
          <p className="wk-count" aria-hidden="true">
            <span style={{ '--p': total > 1 ? Math.min(1, at / (total - 1)) : 1 }} />
            {Math.min(at + 1, total)} / {total}
          </p>
          <TLink className="link" to="/projects">
            All projects <ArrowRight size={18} />
          </TLink>
        </div>
      </div>
    </section>
  );
}
