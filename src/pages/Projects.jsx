import { useRef } from 'react';
import { useParams } from 'react-router-dom';
import Doorway from '../ui/Doorway';
import { TLink } from '../ui/Threshold';
import { ArrowRight } from '../ui/icons';
import { categories, getProjectsByCategory, projects } from '../data/projects';
import { serviceForCategory } from '../data/services';
import useReveal from '../lib/useReveal';
import NotFound from './NotFound';

/* Each project has its own wall: [wall, inside of the opening]. */
const WALLS = [
  ['#ebe1d1', '#d9cab3'],
  ['#e2ded5', '#cbc5b8'],
  ['#e1d3bd', '#cbb99d'],
  ['#efe8dc', '#dbcfbc'],
  ['#d9d4c8', '#c0b9aa'],
  ['#e8dbc8', '#d3c2a8'],
];
const ARCH = [1, 0.4, 1, 0.4, 1];

const HEAD = {
  all: {
    title: 'Interior design projects',
    text: 'Homes, offices, a restaurant, a recording studio and an industrial office.',
  },
  residential: {
    title: 'Home interiors',
    text: 'Six homes, each planned around the people who live there, from open living rooms to the last wardrobe.',
  },
  commercial: {
    title: 'Office interiors',
    text: 'Receptions, workspaces, classrooms and a recording studio, in Sayajigunj, Manjalpur, Race Course and Ahmedabad.',
  },
  hospitality: { title: 'Restaurant interiors', text: 'Dining rooms made for long evenings and full tables.' },
  industrial: {
    title: 'Industrial office interiors',
    text: 'Offices for people who make things: practical plans with a proper welcome at the front.',
  },
};
const line = (p) => [p.type, p.location].filter(Boolean).join(', ');

function Wall({ project, i, lead }) {
  const ref = useRef(null),
    door = useRef(null);
  const [wall, reveal] = WALLS[i % WALLS.length],
    arch = ARCH[i % ARCH.length];
  return (
    <TLink
      ref={ref}
      to={`/projects/${project.category}/${project.slug}`}
      className={`wall${lead ? ' wall--lead' : ''}`}
      style={{ '--wall': wall }}
      door={() => ({ node: ref.current.querySelector('.doorway'), view: door.current?.view })}
      onPointerEnter={(e) => {
        if (e.pointerType === 'mouse') door.current?.view?.zoom(0.18, 3);
      }}
      onPointerLeave={() => door.current?.view?.zoom(0, 3)}
    >
      <Doorway
        handle={door}
        src={project.cover}
        alt={`${project.images[0].caption}, ${project.title}`}
        arch={arch}
        thick={0.13}
        paint={reveal}
        amp={lead ? 0.042 : 0.052}
        priority={i === 0}
        sizes={lead ? '(max-width: 800px) 130vw, 64vw' : '(max-width: 800px) 130vw, 56vw'}
        className={arch === 1 ? 'is-round' : 'is-low'}
      />
      <span className="wall-text">
        <strong>{project.title}</strong>
        <span>{line(project)}</span>
      </span>
      <span className="wall-count">{project.images.length} photographs</span>
    </TLink>
  );
}

export default function Projects() {
  const { category } = useParams();
  const ref = useRef(null);
  useReveal(ref, [category]);
  if (category && !categories[category]) return <NotFound />;
  const list = category ? getProjectsByCategory(category) : projects;
  const head = HEAD[category ?? 'all'];
  const service = category ? serviceForCategory(category) : null;
  return (
    <div ref={ref}>
      <section className="ph" data-tone="light" data-ground="#f9f6f0">
        <div className="wrap">
          <nav className="crumbs" aria-label="Breadcrumb">
            <ol>
              <li>
                <TLink to="/">Home</TLink>
              </li>
              {category && (
                <li>
                  <TLink to="/projects">Projects</TLink>
                </li>
              )}
              <li aria-current="page">{category ? categories[category].title : 'Projects'}</li>
            </ol>
          </nav>
          <h1 className="h-xl">{head.title}</h1>
          <p className="lead">{head.text}</p>
          <nav className="tabs" aria-label="Kinds of project">
            <TLink to="/projects" aria-current={category ? undefined : 'page'}>
              All <span>{projects.length}</span>
            </TLink>
            {Object.values(categories).map((c) => (
              <TLink key={c.key} to={`/projects/${c.key}`} aria-current={c.key === category ? 'page' : undefined}>
                {c.title} <span>{getProjectsByCategory(c.key).length}</span>
              </TLink>
            ))}
          </nav>
        </div>
      </section>
      <section className="walls" data-tone="light" data-ground="#f9f6f0" aria-label="Projects">
        <ul className={list.length === 1 ? 'is-single' : ''}>
          {list.map((p, i) => (
            <li key={p.slug} className={i % 5 === 0 && list.length > 2 ? 'is-lead' : ''} data-rv="fade">
              <Wall project={p} i={i} lead={i % 5 === 0 && list.length > 2} />
            </li>
          ))}
        </ul>
      </section>
      {service && (
        <section className="also" data-tone="light" data-ground="#f1eade">
          <div className="wrap also-row">
            <p className="h-md">Planning something like this?</p>
            <TLink className="link" to={`/services/${service.slug}`}>
              {service.title} <ArrowRight size={18} />
            </TLink>
          </div>
        </section>
      )}
    </div>
  );
}
