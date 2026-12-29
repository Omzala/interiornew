import { useRef } from 'react';
import Stage from '../home/Stage';
import Walk from '../home/Walk';
import Work from '../home/Work';
import Process from '../home/Process';
import { Studio, Words } from '../home/Studio';
import Contact from '../home/Contact';
import Photo from '../ui/Photo';
import Questions from '../ui/Questions';
import { TLink } from '../ui/Threshold';
import { ArrowRight } from '../ui/icons';
import { faqs } from '../data/site';
import { services } from '../data/services';
import { photoSrc } from '../lib/images';
import useReveal from '../lib/useReveal';

function Services() {
  const ref = useRef(null);
  useReveal(ref);
  return (
    <section ref={ref} className="svl" data-tone="light" data-ground="#f9f6f0" aria-labelledby="services-title">
      <div className="wrap">
        <h2 id="services-title" className="h-lg" data-rv>
          Interior design services in Vadodara
        </h2>
        <ul>
          {services.map((s, i) => (
            <li key={s.slug} data-rv style={{ '--d': `${(i % 3) * 0.07}s` }}>
              <TLink to={`/services/${s.slug}`}>
                <Photo src={photoSrc(...s.hero)} alt="" sizes="96px" />
                <span className="svl-text">
                  <h3>{s.name}</h3>
                  <span>{s.menu}</span>
                </span>
                <ArrowRight size={20} />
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
      <Work />
      <Process />
      <Studio />
      <Services />
      <Words />
      <section id="questions" className="faq" data-tone="light" data-ground="#f9f6f0" aria-labelledby="faq-title">
        <div className="wrap faq-grid">
          <h2 id="faq-title" className="h-lg">
            Common questions
          </h2>
          <Questions items={faqs} />
        </div>
      </section>
      <Contact />
    </>
  );
}
