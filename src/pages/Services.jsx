import { useRef } from 'react';
import Doorway from '../ui/Doorway';
import { TLink } from '../ui/Threshold';
import { DoorLink } from '../ui/Button';
import { services } from '../data/services';
import { localities } from '../data/site';
import { photoSrc } from '../lib/images';
import useReveal from '../lib/useReveal';

const PAINT = [
  ['#ecccc0', '#d9ab9b', 0],
  ['#c3d1c4', '#a9bcab', 0],
  ['#7a2f50', '#93476a', 1],
  ['#2a0f26', '#6b3a58', 1],
  ['#f0a63c', '#d78c28', 0],
  ['#aebfd0', '#8fa5bb', 0],
];

export default function Services() {
  const ref = useRef(null);
  useReveal(ref);
  return (
    <div ref={ref}>
      <section className="ph" data-tone="light" data-ground="#eef1ea">
        <div className="wrap">
          <nav className="crumbs" aria-label="Breadcrumb">
            <ol>
              <li>
                <TLink to="/">Home</TLink>
              </li>
              <li aria-current="page">Services</li>
            </ol>
          </nav>
          <h1 className="h-xl">Interior design services in Vadodara</h1>
          <p className="lead">
            From one room to a whole floor of offices, from the first drawing to handover. We work across the city, with
            projects in {localities.slice(0, -1).join(', ')} and {localities.at(-1)}.
          </p>
        </div>
      </section>
      <section className="sv-list" data-tone="light" data-ground="#eef1ea" aria-label="Services">
        {services.map((s, i) => {
          const [wall, reveal, dark] = PAINT[i];
          return (
            <TLink
              key={s.slug}
              to={`/services/${s.slug}`}
              className={`sv${dark ? ' is-dark' : ''}`}
              style={{ '--wall': wall }}
            >
              <span className="wrap sv-in">
                <span className="sv-text" data-rv>
                  <h2 className="h-lg">{s.name}</h2>
                  <span>{s.lead}</span>
                </span>
                <Doorway
                  src={photoSrc(...s.hero)}
                  alt={`${s.name} by Anvee Interiors`}
                  arch={i % 2 ? 0.4 : 1}
                  thick={0.13}
                  paint={reveal}
                  amp={0.06}
                  sizes="(max-width: 800px) 70vw, 380px"
                  priority={i === 0}
                />
              </span>
            </TLink>
          );
        })}
      </section>
      <section className="also" data-tone="light" data-ground="#eef1ea">
        <div className="wrap also-row">
          <p className="h-md">Not sure which one you need?</p>
          <DoorLink to="/consultation">Ask us</DoorLink>
        </div>
      </section>
    </div>
  );
}
