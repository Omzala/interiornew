import { TLink } from '../ui/Threshold';
import { DoorLink } from '../ui/Button';
import { ArrowRight } from '../ui/icons';
import { useScroller } from '../lib/scroll';

const stops = [
  {
    id: 'living',
    paint: 'Gulabi',
    title: 'Homes',
    still: 'living',
    alt: '3D living room with a cream sofa, saffron chairs, nested plaster arches and morning sun, modelled on the Hiya Horizon project',
    text: 'Morning light, a table everyone ends up around, a corner for the newspaper. We design flats and houses room by room, down to the last cushion.',
    link: ['Home interiors', '/services/home-interior-design-vadodara'],
    from: ['Hiya Horizon', '/projects/residential/hiya-horizon'],
  },
  {
    id: 'office',
    paint: 'Jamun',
    title: 'Offices',
    still: 'office',
    alt: '3D office reception with a fluted curved desk and timber wall, modelled on Anvee offices in Manjalpur and Race Course',
    text: 'The reception desk makes the first introduction. We plan the welcome, then the desks, meeting rooms and classrooms behind it.',
    link: ['Office interiors', '/services/office-interior-design-vadodara'],
    from: ['our Manjalpur and Race Course offices', '/projects/commercial'],
  },
  {
    id: 'cafe',
    paint: 'Raat',
    title: 'Restaurants',
    still: 'cafe',
    alt: '3D restaurant at night with turquoise seating and woven lamps, modelled on Krishnapark in Waghodia',
    text: 'Lamps that throw patterns on the walls, seats nobody is in a hurry to leave. We design dining rooms for the evening as well as the menu.',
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

/** The opening: a doorstep, then three rooms and a terrace, walked through by scrolling. */
export default function Walk() {
  const scroller = useScroller();
  return (
    <section id="walk" className="walk" data-tone="light" data-ground="transparent" aria-label="Welcome">
      <div className="walk-pin">
        <div className="hero-wall">
          <p className="hero-gu" lang="gu">
            પધારો
          </p>
          <h1>
            <span className="hero-big">Come in.</span>{' '}
            <span className="hero-sub">Interior designers in Vadodara for homes, offices and restaurants</span>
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
        <Still
          name="open"
          alt="An arched doorway in a pale green wall, open to a pink living room and a swing beyond"
        />

        {stops.map((s) => (
          <article key={s.id} className={`chip chip--${s.id}`} data-stop={s.id}>
            <Still name={s.still} alt={s.alt} />
            <div className="chip-card">
              <div className="chip-paint">
                <h2>{s.title}</h2>
                <p>{s.text}</p>
                <TLink className="link" to={s.link[1]}>
                  {s.link[0]} <ArrowRight size={18} />
                </TLink>
              </div>
              <p className="chip-foot">
                <span>{s.paint}</span> This room is modelled on <TLink to={s.from[1]}>{s.from[0]}</TLink>.
              </p>
            </div>
          </article>
        ))}

        <article className="chip chip--terrace" data-stop="terrace">
          <Still
            name="terrace"
            alt="3D terrace at night with a wooden hichko, the traditional swing, under string lights"
          />
          <div className="chip-card">
            <div className="chip-paint">
              <h2>Sit for a minute</h2>
              <p>
                Most homes here keep a place for the hichko, the family swing. Tell us about yours and we will find the
                right spot for it.
              </p>
              <DoorLink to="/consultation" tone="ink">
                Book a consultation
              </DoorLink>
            </div>
          </div>
        </article>

        <div className="dial" aria-hidden="true">
          <svg viewBox="0 0 76 46" width="76" height="46" fill="none">
            <path d="M4 42a34 34 0 0 1 68 0" stroke="currentColor" strokeWidth="1.4" opacity=".45" />
            <path d="M0 42h76" stroke="currentColor" strokeWidth="1.4" />
          </svg>
          <span className="dial-sun" />
          <span className="dial-text">7:00 am</span>
        </div>
        <a
          className="walk-skip"
          href="#work"
          onClick={(e) => {
            e.preventDefault();
            scroller.to('work', { duration: 1.8 });
          }}
        >
          Skip to the work
        </a>
        <p className="walk-cue" aria-hidden="true">
          <i /> Scroll to walk in
        </p>
      </div>
    </section>
  );
}
