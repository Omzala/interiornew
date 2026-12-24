import { useRef } from 'react';
import { useParams } from 'react-router-dom';
import Doorway from '../ui/Doorway';
import Questions from '../ui/Questions';
import { TLink } from '../ui/Threshold';
import { DoorLink } from '../ui/Button';
import { Check } from '../ui/icons';
import { getProjectsByCategory, projects } from '../data/projects';
import { getService, services } from '../data/services';
import { process as steps, prettyPhone, studio, telHref } from '../data/site';
import { photoSrc } from '../lib/images';
import useReveal from '../lib/useReveal';
import NotFound from './NotFound';

const PAINT = {
  'home-interior-design-vadodara': ['#ecccc0', '#d9ab9b', 0],
  'kitchen-design-vadodara': ['#c3d1c4', '#a9bcab', 0],
  'office-interior-design-vadodara': ['#7a2f50', '#93476a', 1],
  'restaurant-interior-design-vadodara': ['#2a0f26', '#6b3a58', 1],
  'turnkey-interiors-vadodara': ['#f0a63c', '#d78c28', 0],
  'custom-furniture-vadodara': ['#aebfd0', '#8fa5bb', 0],
};
const findPhoto = ([slug, id]) => {
  const p = projects.find((x) => x.slug === slug);
  const im = p.images.find((x) => x.src === photoSrc(slug, id));
  return { p, im };
};

export default function Service() {
  const { slug } = useParams();
  const s = getService(slug);
  const ref = useRef(null);
  useReveal(ref, [slug]);
  if (!s) return <NotFound />;
  const [wall, reveal, dark] = PAINT[s.slug];
  const hero = findPhoto(s.hero);
  const related = s.category
    ? getProjectsByCategory(s.category)
    : [...new Set([s.hero[0], ...s.photos.map((x) => x[0])])].map((k) => projects.find((p) => p.slug === k));
  const others = services.filter((x) => x !== s);
  return (
    <article ref={ref}>
      <header
        className={`sh${dark ? ' is-dark' : ''}`}
        style={{ '--wall': wall }}
        data-tone={dark ? 'dark' : 'light'}
        data-ground={wall}
      >
        <div className="wrap sh-grid">
          <div>
            <nav className="crumbs" aria-label="Breadcrumb">
              <ol>
                <li>
                  <TLink to="/">Home</TLink>
                </li>
                <li>
                  <TLink to="/services">Services</TLink>
                </li>
                <li aria-current="page">{s.name}</li>
              </ol>
            </nav>
            <h1 className="h-xl">{s.title}</h1>
            <p className="lead">{s.lead}</p>
            <div className="sh-cta">
              <DoorLink to="/consultation" tone={dark ? 'kesar' : 'ink'}>
                Book a consultation
              </DoorLink>
              <a className="link" href={telHref(studio.phone)}>
                or call {prettyPhone(studio.phone)}
              </a>
            </div>
          </div>
          <figure>
            <Doorway
              src={hero.im.src}
              alt={`${hero.im.caption}, ${hero.p.title}`}
              arch={1}
              thick={0.14}
              paint={reveal}
              amp={0.065}
              priority
              sizes="(max-width: 900px) 80vw, 520px"
            />
            <figcaption>
              {hero.im.caption}, <TLink to={`/projects/${hero.p.category}/${hero.p.slug}`}>{hero.p.title}</TLink>
            </figcaption>
          </figure>
        </div>
      </header>

      <section className="sb" data-tone="light" data-ground="#eef1ea">
        <div className="wrap sb-grid">
          <div className="sb-text">
            {s.sections.map((x) => (
              <div key={x.h} data-rv>
                <h2 className="h-md">{x.h}</h2>
                <p>{x.p}</p>
              </div>
            ))}
          </div>
          <aside data-rv>
            <h2 className="h-md">What it covers</h2>
            <ul>
              {s.list.map((x) => (
                <li key={x}>
                  <Check size={20} />
                  {x}
                </li>
              ))}
            </ul>
          </aside>
        </div>
      </section>

      <section className="sp" data-tone="light" data-ground="#eef1ea" aria-label="From our projects">
        <div className={`wrap sp-row sp-row--${s.photos.length}`}>
          {s.photos.map((ref_) => {
            const { p, im } = findPhoto(ref_);
            return (
              <figure key={im.src} data-rv="fade">
                <TLink to={`/projects/${p.category}/${p.slug}`} aria-label={`${im.caption}, ${p.title}`}>
                  <Doorway
                    src={im.src}
                    alt={`${im.caption}, ${p.title}`}
                    arch={0.4}
                    thick={0.12}
                    paint="#cfd8cd"
                    amp={0.05}
                    sizes="(max-width: 800px) 90vw, 32vw"
                  />
                </TLink>
                <figcaption>
                  {im.caption}. <span>{p.title}</span>
                </figcaption>
              </figure>
            );
          })}
        </div>
      </section>

      <section className="sj" data-tone="light" data-ground="#ecccc0" aria-labelledby="how-title">
        <div className="wrap">
          <h2 id="how-title" className="h-lg" data-rv>
            How it goes
          </h2>
          <ol>
            {steps.map((x, i) => (
              <li key={x.title} data-rv style={{ '--d': `${i * 0.08}s` }}>
                <svg viewBox="0 0 40 46" width="40" height="46" aria-hidden="true">
                  {[20, 14, 8].slice(0, Math.min(3, i + 1)).map((r) => (
                    <path
                      key={r}
                      d={`M${20 - r} 45V21a${r} ${r} 0 0 1 ${r * 2} 0v24`}
                      fill={i === 3 && r === 8 ? '#f0a63c' : 'none'}
                      stroke="currentColor"
                      strokeWidth="1.6"
                    />
                  ))}
                  <path d="M0 45h40" stroke="currentColor" strokeWidth="1.6" />
                </svg>
                <h3 className="h-md">{x.title}</h3>
                <p>{x.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="faq" data-tone="light" data-ground="#eef1ea">
        <div className="wrap faq-grid">
          <div>
            <h2 className="h-lg">Good to know</h2>
          </div>
          <Questions items={s.faqs} name="service-faq" />
        </div>
      </section>

      <section className="so" data-tone="light" data-ground="#c3d1c4">
        <div className="wrap so-grid">
          <nav aria-label="Related projects">
            <h2 className="h-md">Projects to look at</h2>
            <ul>
              {related.map((p) => (
                <li key={p.slug}>
                  <TLink to={`/projects/${p.category}/${p.slug}`}>
                    {p.title}
                    <span>{[p.type, p.location].filter(Boolean).join(', ')}</span>
                  </TLink>
                </li>
              ))}
            </ul>
          </nav>
          <nav aria-label="Other services">
            <h2 className="h-md">Other services in Vadodara</h2>
            <ul>
              {others.map((x) => (
                <li key={x.slug}>
                  <TLink to={`/services/${x.slug}`}>
                    {x.name}
                    <span>{x.menu}</span>
                  </TLink>
                </li>
              ))}
            </ul>
          </nav>
        </div>
      </section>
    </article>
  );
}
