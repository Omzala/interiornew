import { TLink } from './Threshold';

/** Primary action: a pill with a small arched door that swings open on hover. */
export function DoorLink({ to, href, children, tone = 'ink', className = '', ...rest }) {
  const cls = `btn btn--${tone} ${className}`;
  const inner = (
    <>
      <span>{children}</span>
      <span className="btn-door" aria-hidden="true">
        <i />
      </span>
    </>
  );
  if (href)
    return (
      <a className={cls} href={href} target="_blank" rel="noopener noreferrer" {...rest}>
        {inner}
      </a>
    );
  return (
    <TLink className={cls} to={to} {...rest}>
      {inner}
    </TLink>
  );
}
