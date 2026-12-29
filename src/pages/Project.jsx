import { useRef, useState } from 'react';
import { useParams } from 'react-router-dom';
import Doorway from '../ui/Doorway';
import Viewer from '../ui/Viewer';
import { TLink } from '../ui/Threshold';
import { DoorLink } from '../ui/Button';
import { categories, getNextProject, getProject } from '../data/projects';
import { serviceForCategory } from '../data/services';
import useReveal from '../lib/useReveal';
import NotFound from './NotFound';

/** Pairs photos into rows whose heights match, with a full-width photo to start each group. */
function rows(images) {
  const out = [];
  let i = 0,
    solo = images.length % 2 === 1;
  while (i < images.length) {
    if (solo && images[i].width >= images[i].height) {
      out.push([images[i]]);
      i += 1;
      solo = false;
    } else {
      out.push(images.slice(i, i + 2));
      i += 2;
      if (out.length % 2 === 0) solo = (images.length - i) % 2 === 1;
    }
  }
  return out;
}

export default function Project() {
  const { category, slug } = useParams();
  const project = getProject(category, slug);
  const ref = useRef(null),
    next = useRef(null),
    nextDoor = useRef(null);
  const [open, setOpen] = useState(null);
  useReveal(ref, [slug]);
  if (!project) return <NotFound />;

  const images = project.images;
  const after = getNextProject(project);
  const service = serviceForCategory(category);
  const meta = [
    ['Type', project.type],
    ['Location', project.location],
    ['Year', project.year],
    ['Area', project.area],
  ].filter(([, v]) => v);
  const cover = images.find((im) => im.src === project.cover) ?? images[0];
  const rest = images.filter((im) => im !== cover);
  const show = (im) => (e) => setOpen({ index: images.indexOf(im), from: e.currentTarget });

  return (
    <article ref={ref}>
      <header className="pj" data-tone="dark" data-ground="#2b2520">
        <button type="button" className="pj-photo" onClick={show(cover)} aria-label={`Open photo: ${cover.caption}`}>
          <Doorway
            src={project.cover}
            alt={`${cover.caption}, ${project.title}`}
            arch={0}
            thick={0}
            amp={0.045}
            over={1.05}
            priority
            sizes="100vw"
          />
        </button>
        <div className="pj-chip">
          <nav className="crumbs" aria-label="Breadcrumb">
            <ol>
              <li>
                <TLink to="/projects">Projects</TLink>
              </li>
              <li>
                <TLink to={`/projects/${category}`}>{categories[category].title}</TLink>
              </li>
            </ol>
          </nav>
          <h1>{project.title}</h1>
          <p>{[project.type, project.location].filter(Boolean).join(', ')}</p>
        </div>
      </header>

      <section className="pj-about" data-tone="light" data-ground="#f9f6f0" aria-label="About the project">
        <div className="wrap pj-about-grid">
          <p className="pj-desc" data-rv>
            {project.description}
          </p>
          <div data-rv style={{ '--d': '.1s' }}>
            <dl>
              {meta.map(([k, v]) => (
                <div key={k}>
                  <dt>{k}</dt>
                  <dd>{v}</dd>
                </div>
              ))}
              <div>
                <dt>Photographs</dt>
                <dd>{images.length}</dd>
              </div>
            </dl>
            <DoorLink to="/consultation">Plan a space like this</DoorLink>
          </div>
        </div>
      </section>

      <section className="pj-rooms" data-tone="light" data-ground="#f9f6f0" aria-label="Photographs">
        <div className="wrap">
          {rows(rest).map((row) => (
            <div key={row[0].src} className={`pj-row${row.length === 1 ? ' is-solo' : ''}`}>
              {row.map((im) => (
                <figure key={im.src} style={{ flexGrow: im.width / im.height, flexBasis: 0 }} data-rv="fade">
                  <button
                    type="button"
                    onClick={show(im)}
                    aria-label={`Open photo: ${im.caption}`}
                    style={{ aspectRatio: `${im.width} / ${im.height}` }}
                  >
                    <Doorway
                      src={im.src}
                      alt={`${im.caption}, ${project.title}`}
                      arch={0}
                      thick={0}
                      amp={0.034}
                      over={1.045}
                      sizes={row.length === 1 ? '92vw' : '(max-width: 700px) 92vw, 46vw'}
                    />
                  </button>
                  <figcaption>
                    <span>{im.tag}</span>
                    {im.caption}
                  </figcaption>
                </figure>
              ))}
            </div>
          ))}
        </div>
      </section>

      <section className="nx" data-tone="light" data-ground="#e7dccb" aria-labelledby="next-title">
        <TLink
          ref={next}
          to={`/projects/${after.category}/${after.slug}`}
          className="wrap nx-grid"
          door={() => ({ node: next.current.querySelector('.doorway'), view: nextDoor.current?.view })}
          onPointerEnter={() => nextDoor.current?.view?.zoom(0.18, 3)}
          onPointerLeave={() => nextDoor.current?.view?.zoom(0, 3)}
        >
          <span className="nx-text">
            <span>Next project</span>
            <strong id="next-title" className="h-xl">
              {after.title}
            </strong>
            <span>{[after.type, after.location].filter(Boolean).join(', ')}</span>
          </span>
          <Doorway
            handle={nextDoor}
            src={after.cover}
            alt={`${after.images[0].caption}, ${after.title}`}
            arch={1}
            thick={0.15}
            paint="#cfbea3"
            amp={0.06}
            sizes="(max-width: 800px) 86vw, 460px"
          />
        </TLink>
        <p className="wrap nx-more">
          Looking for help with a project of your own? See{' '}
          <TLink to={`/services/${service.slug}`}>{service.title.replace(/^./, (c) => c.toLowerCase())}</TLink>.
        </p>
      </section>

      {open && (
        <Viewer
          images={images}
          title={project.title}
          start={open.index}
          from={open.from}
          onClose={() => setOpen(null)}
        />
      )}
    </article>
  );
}
