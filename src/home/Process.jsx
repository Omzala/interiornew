import { useEffect, useState } from 'react';
import { TLink } from '../ui/Threshold';
import { ArrowRight } from '../ui/icons';
import { process as steps } from '../data/site';
import { ROOM_FABRICS, ROOM_HOURS, ROOM_PAINTS, look } from './look';

const HOUR_ICON = {
  morning: 'M3 18h18M6 18a6 6 0 0 1 12 0M12 6v3M5.6 9.6l1.8 1.8M18.4 9.6l-1.8 1.8',
  noon: 'M12 8a4 4 0 1 0 0 8a4 4 0 1 0 0-8zM12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4',
  evening: 'M3 17h18M7 17a5 5 0 0 1 10 0M12 4v5M9.5 6.5L12 9l2.5-2.5M6 21h12',
  night: 'M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z',
};

/** Repaint the finished room, then take the choice along to the consultation form. */
function Restyle() {
  const [pick, setPick] = useState({ paint: 'gulabi', fabric: 'kesar', hour: 'evening', touched: false });
  useEffect(() => {
    if (pick.touched) look.save(pick);
  }, [pick]);
  const choose = (k, v) => {
    setPick((p) => ({ ...p, [k]: v, touched: true }));
    if (k === 'paint') look.paint(ROOM_PAINTS.find((x) => x.id === v).hex);
    if (k === 'fabric') look.fabric(ROOM_FABRICS.find((x) => x.id === v).hex);
    if (k === 'hour') look.hour(ROOM_HOURS.findIndex((x) => x.id === v));
  };
  const dots = (k, title, list) => (
    <fieldset>
      <legend>{title}</legend>
      <div className="rs-row">
        {list.map((o) => (
          <label key={o.id} className="rs-dot" style={{ '--c': o.chip ?? o.hex }}>
            <input type="radio" name={`rs-${k}`} checked={pick[k] === o.id} onChange={() => choose(k, o.id)} />
            <i />
            <span>{o.label.split(' ')[0]}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
  return (
    <div className="restyle" inert role="group" aria-label="Restyle the room">
      <p className="rs-title">Now try it your way</p>
      {dots('paint', 'Walls', ROOM_PAINTS)}
      {dots('fabric', 'Chairs', ROOM_FABRICS)}
      <fieldset>
        <legend>Hour</legend>
        <div className="rs-row rs-hours">
          {ROOM_HOURS.map((o) => (
            <label key={o.id} className="rs-hour">
              <input type="radio" name="rs-hour" checked={pick.hour === o.id} onChange={() => choose('hour', o.id)} />
              <i>
                <svg
                  viewBox="0 0 24 24"
                  width="20"
                  height="20"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d={HOUR_ICON[o.id]} />
                </svg>
              </i>
              <span>{o.label}</span>
            </label>
          ))}
        </div>
      </fieldset>
      <TLink to="/consultation" className="link">
        Send this look with your enquiry <ArrowRight size={18} />
      </TLink>
    </div>
  );
}

export default function Process() {
  return (
    <section id="process" className="proc" data-tone="light" data-ground="#eef1ea" aria-labelledby="process-title">
      <div className="proc-pin">
        <div className="proc-panel">
          <h2 id="process-title" className="h-lg">
            From a line to a room
          </h2>
          <ol className="proc-steps">
            {steps.map((s, i) => (
              <li key={s.title} data-step className={i === 0 ? 'is-on' : ''}>
                <span className="proc-bar" aria-hidden="true" />
                <h3>{s.title}</h3>
                <div className="proc-more">
                  <div>
                    <p className="proc-line">{s.line}.</p>
                    <p>{s.text}</p>
                  </div>
                </div>
              </li>
            ))}
          </ol>
          <Restyle />
        </div>
        <picture className="proc-still">
          <source type="image/avif" srcSet="/stills/model.avif" />
          <img
            src="/stills/model.jpg"
            alt="Cutaway 3D model of a living room, half drawn plan and half finished room"
            width="1200"
            height="900"
            loading="lazy"
            decoding="async"
          />
        </picture>
        <span className="dim" aria-hidden="true">
          8.0 m
        </span>
        <span className="dim dim--v" aria-hidden="true">
          6.4 m
        </span>
      </div>
    </section>
  );
}
