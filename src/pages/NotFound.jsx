import { DoorLink } from '../ui/Button';
import { TLink } from '../ui/Threshold';

export default function NotFound() {
  return (
    <section className="nf" data-tone="light" data-ground="#f1eade">
      <div className="nf-door" aria-hidden="true">
        <i />
        <i />
      </div>
      <h1 className="h-xl">Page not found</h1>
      <p className="lead">The page may have moved, or the address has a typo.</p>
      <div className="nf-links">
        <DoorLink to="/">Go to the home page</DoorLink>
        <TLink className="link" to="/projects">
          See our projects
        </TLink>
      </div>
    </section>
  );
}
