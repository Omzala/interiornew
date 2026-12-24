import { DoorLink } from '../ui/Button';
import { TLink } from '../ui/Threshold';

export default function NotFound() {
  return (
    <section className="nf" data-tone="light" data-ground="#ecccc0">
      <div className="nf-door" aria-hidden="true">
        <i />
        <i />
      </div>
      <h1 className="h-xl">This door doesn’t open</h1>
      <p className="lead">The page may have moved, or the address has a typo. These ones do open:</p>
      <div className="nf-links">
        <DoorLink to="/">Go to the front door</DoorLink>
        <TLink className="link" to="/projects">
          See our projects
        </TLink>
      </div>
    </section>
  );
}
