export function Logo({ size = 24 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 28 28"
      fill="none"
      aria-hidden="true"
      className="shrink-0"
    >
      <rect x="3" y="17" width="5.5" height="8" rx="1.5" fill="var(--fg)" fillOpacity="0.32" />
      <rect x="11.25" y="11" width="5.5" height="14" rx="1.5" fill="var(--fg)" fillOpacity="0.68" />
      <rect x="19.5" y="3" width="5.5" height="22" rx="1.5" fill="var(--accent)" />
    </svg>
  );
}
