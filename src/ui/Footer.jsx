import { TLink } from './Threshold';
import { DoorLink } from './Button';
import { Mark } from './icons';
import { categories } from '../data/projects';
import { services } from '../data/services';
import { localities, otherCities, prettyPhone, studio, telHref } from '../data/site';

export default function Footer() {
  return (
    <footer className="ft" data-tone="light" data-ground="#e7dccb">
      <div className="wrap ft-grid">
        <div className="ft-lead">
          <p className="ft-name">
            <Mark size={38} /> {studio.name}
          </p>
          <p className="ft-text">
            Interior design for homes, offices and restaurants, from the first drawing to handover.
          </p>
          <DoorLink to="/consultation">Book a consultation</DoorLink>
        </div>
        <div className="ft-col">
          <h2>Services in Vadodara</h2>
          {services.map((s) => (
            <TLink key={s.slug} to={`/services/${s.slug}`}>
              {s.name}
            </TLink>
          ))}
        </div>
        <div className="ft-col">
          <h2>Work</h2>
          <TLink to="/projects">All projects</TLink>
          {Object.values(categories).map((c) => (
            <TLink key={c.key} to={`/projects/${c.key}`}>
              {c.title}
            </TLink>
          ))}
        </div>
        <address className="ft-col">
          <h2>Studio</h2>
          <span>
            {studio.owner}, {studio.name}
          </span>
          <span>
            {studio.street ? `${studio.street}, ` : ''}
            {studio.city} ({studio.cityAlt}), {studio.region}
            {studio.postcode ? ` ${studio.postcode}` : ''}
          </span>
          <a href={telHref(studio.phone)}>{prettyPhone(studio.phone)}</a>
          {studio.secondaryPhone && <a href={telHref(studio.secondaryPhone)}>{prettyPhone(studio.secondaryPhone)}</a>}
          <a href={`mailto:${studio.email}`}>{studio.email}</a>
          <a href={studio.whatsapp} target="_blank" rel="noopener noreferrer">
            WhatsApp
          </a>
          {studio.mapsUrl && (
            <a href={studio.mapsUrl} target="_blank" rel="noopener noreferrer">
              Find us on Google Maps
            </a>
          )}
          {studio.socials.map((s) => (
            <a key={s.label} href={s.href} target="_blank" rel="noopener noreferrer">
              {s.label}
            </a>
          ))}
        </address>
      </div>
      <div className="wrap ft-end">
        <p>
          Interior designers working across {studio.city}, including {localities.slice(0, -1).join(', ')} and{' '}
          {localities.at(-1)}, and in {otherCities.join(' and ')}.
        </p>
      </div>
    </footer>
  );
}
