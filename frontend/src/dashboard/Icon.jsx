export default function Icon({ name, className = "", label }) {
  return (
    <span
      aria-hidden={label ? undefined : true}
      aria-label={label}
      className={`material-symbols-outlined inline-flex select-none leading-none ${className}`}
    >
      {name}
    </span>
  );
}
