import { Plus } from './icons';

/** Native <details>, so answers are in the page for everyone and open without JavaScript. */
export default function Questions({ items, name = 'faq' }) {
  return (
    <div className="qs">
      {items.map((f, i) => (
        <details key={f.q} name={name} open={i === 0}>
          <summary>
            <h3>{f.q}</h3>
            <span aria-hidden="true">
              <Plus size={22} />
            </span>
          </summary>
          <p>{f.a}</p>
        </details>
      ))}
    </div>
  );
}
