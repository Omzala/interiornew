import { TLink } from './Threshold';
import { ArrowRight } from './icons';

/** Primary action. */
export function DoorLink({ to, href, children, tone = 'ink', className = '', ...rest }) {
  const cls = `btn btn--${tone} ${className}`;
  const inner = (
    <>
      <span>{children}</span>
      <ArrowRight size={19} w={1.7} />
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
