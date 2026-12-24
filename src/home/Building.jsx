import { useEffect, useRef, useState } from 'react';
import Doorway from '../ui/Doorway';
import { TLink } from '../ui/Threshold';
import { getProjectsByCategory, projects } from '../data/projects';
import useReveal from '../lib/useReveal';

/* The portfolio as a building after dark. Every lit window is a finished project. */
const FLOORS = [
  { id: 'top', arch: 1, slugs: ['hiya-horizon', 'vriund-residences', 'auro-vivanta'] },
  { id: 'second', arch: 0.42, slugs: ['samriddhi-60-onyx', 'aaranya-99', 'ankleshwar'] },
  {
    id: 'first',
    arch: 1,
    slugs: ['janmahal-sayajigunj-office', 'manjalpur-office', 'racecourse-office', 'ahmedabad-office'],
  },
  { id: 'ground', arch: 0.42, slugs: ['studio', 'krishnapark-waghodia', 'jayant-packing', null] },
];
const LABEL = { top: 'Top floor', second: 'Second floor', first: 'First floor', ground: 'Ground floor' };
const FILTERS = [
  ['all', 'All'],
  ['residential', 'Homes'],
  ['commercial', 'Offices'],
  ['hospitality', 'Restaurant'],
  ['industrial', 'Industrial'],
];
const bySlug = Object.fromEntries(projects.map((p) => [p.slug, p]));
const line = (p) => [p.type, p.location].filter(Boolean).join(', ');

function Window({ project, arch, lit, delay }) {
  const ref = useRef(null);
  const door = useRef(null);
  const [on, setOn] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setOn(lit), lit ? delay : 0);
    return () => clearTimeout(t);
  }, [lit, delay]);
  useEffect(() => {
    door.current?.view?.light(on ? 1 : 0.1, on ? 5 : 8);
  }, [on]);
  const cover = project.images[0];
  return (
    <TLink
      ref={ref}
      to={`/projects/${project.category}/${project.slug}`}
      className={`win${on ? ' is-lit' : ''}`}
      door={() => ({ node: ref.current.querySelector('.doorway'), view: door.current?.view })}
      onPointerEnter={(e) => {
        if (e.pointerType === 'mouse') {
          door.current?.view?.zoom(0.16, 3);
          if (!lit) door.current?.view?.light(0.75, 6);
        }
      }}
      onPointerLeave={() => {
        door.current?.view?.zoom(0, 3);
        door.current?.view?.light(on ? 1 : 0.1, 6);
      }}
    >
      <span className="win-frame">
        <Doorway
          handle={door}
          src={project.cover}
          alt={`${cover.caption}, ${project.title}`}
          arch={arch}
          thick={0.12}
          paint="#8b5170"
          amp={0.055}
          light={0.1}
          sizes="(max-width: 700px) 84vw, (max-width: 1200px) 52vw, 700px"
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

function Floor({ floor, filter }) {
  const ref = useRef(null);
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          setSeen(true);
          io.disconnect();
        }
      },
      { rootMargin: '0px 0px -18% 0px' },
    );
    io.observe(ref.current);
    return () => io.disconnect();
  }, []);
  return (
    <div ref={ref} className={`floor floor--${floor.id}`}>
      <p className="floor-label" aria-hidden="true">
        {LABEL[floor.id]}
      </p>
      <ul>
        {floor.slugs.map((slug, i) => (
          <li key={slug ?? 'yours'}>
            {slug ? (
              <Window
                project={bySlug[slug]}
                arch={floor.arch}
                lit={seen && (filter === 'all' || filter === bySlug[slug].category)}
                delay={[140, 620, 320, 840][i]}
              />
            ) : (
              <TLink to="/consultation" className={`win win--yours${filter === 'all' ? '' : ' is-quiet'}`}>
                <span className="win-frame" aria-hidden="true">
                  <span className="yours">
                    <i />
                  </span>
                  <span className="win-sill" />
                </span>
                <span className="win-text">
                  <strong>This one is empty</strong>
                  <span>Yours next?</span>
                </span>
              </TLink>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function Building() {
  const ref = useRef(null);
  const [filter, setFilter] = useState('all');
  useReveal(ref);
  const count = (k) => (k === 'all' ? projects.length : getProjectsByCategory(k).length);
  return (
    <section id="work" ref={ref} className="bld" data-tone="dark" data-ground="#2a0f26" aria-labelledby="work-title">
      <div className="wrap bld-head">
        <h2 id="work-title" className="h-xl" data-rv>
          The lights are on
        </h2>
        <div data-rv style={{ '--d': '.1s' }}>
          <p className="lead">
            Every lit window is one of our finished projects. Look in, and walk through the one you like.
          </p>
          <div className="bld-filter" role="group" aria-label="Light up one kind of project">
            {FILTERS.map(([k, label]) => (
              <button key={k} type="button" aria-pressed={filter === k} onClick={() => setFilter(k)}>
                {label}
                <span>{count(k)}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
      <div className="bld-block">
        <div className="bld-roof" aria-hidden="true" />
        {FLOORS.map((f) => (
          <Floor key={f.id} floor={f} filter={filter} />
        ))}
        <div className="bld-street" aria-hidden="true" />
      </div>
    </section>
  );
}
