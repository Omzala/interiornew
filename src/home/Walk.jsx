import { TLink } from '../ui/Threshold';
import { DoorLink } from '../ui/Button';
import { ArrowRight } from '../ui/icons';
import { useScroller } from '../lib/scroll';

/* `at` is where along the walk (0 to 1) each room is best seen. */
const stops = [
  {
    id: 'living',
    at: 0.3,
    tab: 'Homes',
    title: 'Homes',
    still: 'living',
    alt: '3D living room in warm beige with a linen sofa, tan chairs and morning sun, modelled on the Hiya Horizon project',
    text: 'Flats and houses planned room by room: layout, storage, lighting, furniture and finishes.',
    link: ['Home interiors', '/services/home-interior-design-vadodara'],
    from: ['Hiya Horizon', '/projects/residential/hiya-horizon'],
  },
  {
    id: 'office',
    at: 0.531,
    tab: 'Offices',
    title: 'Offices',
    still: 'office',
    alt: '3D office reception with a pale fluted desk and oak wall, modelled on Anvee offices in Manjalpur and Race Course',
    text: 'Receptions, workspaces, meeting rooms and classrooms that make a clear first impression.',
    link: ['Office interiors', '/services/office-interior-design-vadodara'],
    from: ['our Manjalpur and Race Course offices', '/projects/commercial'],
  },
  {
    id: 'cafe',
    at: 0.734,
    tab: 'Restaurants',
    title: 'Restaurants',
    still: 'cafe',
    alt: '3D restaurant in sand and oak with sage seating and woven lamps, modelled on Krishnapark in Waghodia',
    text: 'Dining rooms planned around service, then lit and furnished so guests want to stay.',
    link: ['Restaurant interiors', '/services/restaurant-interior-design-vadodara'],
    from: ['Krishnapark, Waghodia', '/projects/hospitality/krishnapark-waghodia'],
  },
];

const Still = ({ name, alt }) => (
  <picture className="stop-still">
    <source type="image/avif" srcSet={`/stills/${name}.avif`} />
    <img src={`/stills/${name}.jpg`} alt={alt} width="1200" height="900" loading="lazy" decoding="async" />
  </picture>
);

/** The opening: the front door, then three rooms and a terrace, walked through by scrolling. */
export default function Walk() {
  const scroller = useScroller();
  const walkTo = (at) => {
    const r = document.getElementById('walk').getBoundingClientRect();
    scroller.toY(r.top + window.scrollY + (r.height - window.innerHeight) * at, { duration: 2 });
  };
  return (
    <section id="walk" className="walk" data-tone="light" data-ground="transparent" aria-label="Welcome">
      <div className="walk-pin">
        <div className="hero-wall">
          <h1>
            <span className="hero-big">Interiors, designed and built in Vadodara</span>{' '}
            <span className="hero-sub">Interior designers for homes, offices and restaurants</span>
          </h1>
          <p className="hero-lead">
            Anvee Interiors is Anjali Zala’s design studio. We plan the rooms, draw every detail and stay on site until
            the day you move in.
          </p>
          <div className="hero-cta">
            <DoorLink to="/consultation">Book a consultation</DoorLink>
            <TLink to="/projects" className="btn-line">
              See the work
            </TLink>
          </div>
        </div>
        <picture className="stop-still">
          <source media="(max-aspect-ratio: 1/1)" type="image/avif" srcSet="/stills/open-tall.avif" />
          <source type="image/avif" srcSet="/stills/open.avif" />
          <img
            src="/stills/open.jpg"
            alt="An oak door in a beige arched entrance, open to a light living room"
            width="1600"
            height="900"
            loading="lazy"
            decoding="async"
          />
        </picture>

        {stops.map((s) => (
          <article key={s.id} className={`chip chip--${s.id}`} data-stop={s.id}>
            <Still name={s.still} alt={s.alt} />
            <div className="chip-card">
              <h2>{s.title}</h2>
              <p>{s.text}</p>
              <TLink className="link" to={s.link[1]}>
                {s.link[0]} <ArrowRight size={18} />
              </TLink>
              <p className="chip-foot">
                Modelled on <TLink to={s.from[1]}>{s.from[0]}</TLink>
              </p>
            </div>
          </article>
        ))}

        <article className="chip chip--terrace" data-stop="terrace">
          <Still name="terrace" alt="3D terrace at sunset with a wooden swing, planters and an open view" />
          <div className="chip-card">
            <h2>Tell us about your space</h2>
            <p>
              Share the plan or a few photos. A first conversation and a site visit set the brief, the budget and the
              timeline.
            </p>
            <DoorLink to="/consultation">Book a consultation</DoorLink>
          </div>
        </article>

        <p className="look-hint" aria-hidden="true">
          <svg width="30" height="16" viewBox="0 0 30 16" fill="none" stroke="currentColor" strokeWidth="1.6">
            <path d="M6 3 1.500 8 6 13M24 3l4.500 5L24 13M2 8h26" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          Drag to look around
        </p>
        <nav className="rooms" aria-label="Rooms">
          {stops.map((s) => (
            <button key={s.id} type="button" data-room={s.id} onClick={() => walkTo(s.at)}>
              {s.tab}
            </button>
          ))}
          <button type="button" onClick={() => scroller.to('work', { duration: 1.8 })}>
            Projects
          </button>
        </nav>
        <p className="walk-cue" aria-hidden="true">
          Scroll to walk in
          <svg width="14" height="20" viewBox="0 0 14 20" fill="none" stroke="currentColor" strokeWidth="1.6">
            <path d="M7 1v17M1.500 12.500 7 18l5.500-5.500" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </p>
      </div>
    </section>
  );
}
