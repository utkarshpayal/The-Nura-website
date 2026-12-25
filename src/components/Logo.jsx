import mark from '../assets/images/logo-mark.svg';
import horizontal from '../assets/images/logo-horizontal.svg';

/** The Nura mark in a `size` square box, or with `full` the mark + "The Nura Care" wordmark, `size` high. */
export default function Logo({ size = 32, full = false }) {
  return (
    <img
      src={full ? horizontal : mark}
      alt={full ? 'The Nura Care' : 'Nura'}
      width={full ? Math.round((size * 1631) / 446) : size}
      height={size}
      style={{ display: 'block', objectFit: 'contain', flexShrink: 0 }}
    />
  );
}
