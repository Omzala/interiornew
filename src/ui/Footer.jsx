import { TLink } from './Threshold';
import { Mark } from './icons';
import { categories } from '../data/projects';
import { services } from '../data/services';
import { localities, otherCities, prettyPhone, studio, telHref } from '../data/site';

export default function Footer() {
  return (
    <footer className="ft" data-tone="dark" data-ground="#2a0f26">
      <img
        className="ft-rangoli"
        src="/house/rangoli.avif"
        alt=""
        width="560"
        height="560"
        loading="lazy"
        decoding="async"
      />
      <div className="wrap ft-grid">
        <div className="ft-bye">
          <p className="ft-gu" lang="gu">
            આવજો
          </p>
          <p className="ft-bye-text">Goodbye, the Gujarati way. It means “come again”.</p>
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
        <span className="ft-mark">
          <Mark size={20} /> {studio.name}
        </span>
        <p>
          Interior designers working across {studio.city}, including {localities.slice(0, -1).join(', ')} and{' '}
          {localities.at(-1)}, and in {otherCities.join(' and ')}.
        </p>
      </div>
    </footer>
  );
}
