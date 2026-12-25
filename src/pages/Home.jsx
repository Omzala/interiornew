import { useRef } from 'react';
import Stage from '../home/Stage';
import Walk from '../home/Walk';
import Building from '../home/Building';
import Process from '../home/Process';
import { Studio, Words } from '../home/Studio';
import Contact from '../home/Contact';
import Questions from '../ui/Questions';
import { TLink } from '../ui/Threshold';
import { faqs } from '../data/site';
import { services } from '../data/services';
import useReveal from '../lib/useReveal';

function Services() {
  const ref = useRef(null);
  useReveal(ref);
  return (
    <section ref={ref} className="svl" data-tone="light" data-ground="#c3d1c4" aria-labelledby="services-title">
      <div className="wrap">
        <h2 id="services-title" className="h-lg" data-rv>
          What we can do for you in Vadodara
        </h2>
        <ul>
          {services.map((s, i) => (
            <li key={s.slug} data-rv style={{ '--d': `${(i % 3) * 0.07}s` }}>
              <TLink to={`/services/${s.slug}`}>
                <span className="svl-door" aria-hidden="true">
                  <i />
                </span>
                <span>
                  <h3>{s.name}</h3>
                  <span>{s.menu}</span>
                </span>
              </TLink>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

export default function Home() {
  return (
    <>
      <Stage />
      <Walk />
      <Building />
      <Process />
      <Studio />
      <Services />
      <Words />
      <section id="questions" className="faq" data-tone="light" data-ground="#eef1ea" aria-labelledby="faq-title">
        <div className="wrap faq-grid">
          <h2 id="faq-title" className="h-lg">
            Questions people ask first
          </h2>
          <Questions items={faqs} />
        </div>
      </section>
      <Contact />
    </>
  );
}
