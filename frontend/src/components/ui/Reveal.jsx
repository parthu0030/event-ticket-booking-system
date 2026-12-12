import useReveal from '../../hooks/useReveal.js';

// Rises into place the first time it scrolls into view (see hooks/useReveal.js).
export default function Reveal({ as: Tag = 'div', children, ...props }) {
  const ref = useReveal();
  return (
    <Tag ref={ref} data-reveal="" {...props}>
      {children}
    </Tag>
  );
}
