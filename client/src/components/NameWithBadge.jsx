export default function NameWithBadge({
  name = 'User',
  plan,
  className = '',
  badgeClassName = 'w-10 h-10',
  offsetClassName = '-top-5 -right-9',
  truncate = true,
}) {
  const badgeSrc =
    plan === 'premium'
      ? '/premium.svg'
      : plan === 'plus'
        ? '/plus.svg'
        : null;

  return (
    <span className={`relative inline-block max-w-full ${className}`}>
      <span className={`block ${truncate ? 'truncate' : ''}`}>{name}</span>
      {badgeSrc && (
        <img
          src={badgeSrc}
          alt={plan === 'premium' ? 'Nexora Premium' : 'Nexora Plus'}
          title={plan === 'premium' ? 'Nexora Premium' : 'Nexora Plus'}
          className={`absolute ${offsetClassName} ${badgeClassName} pointer-events-none select-none`}
          aria-hidden="true"
        />
      )}
    </span>
  );
}
