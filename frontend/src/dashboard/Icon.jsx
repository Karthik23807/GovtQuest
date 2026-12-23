import "../styles/icon.css";

export default function Icon({ name, className = "", label }) {
  return (
    <span
      aria-hidden={label ? undefined : true}
      aria-label={label}
      className={`dashboard-icon ${className}`}
    >
      {name}
    </span>
  );
}
