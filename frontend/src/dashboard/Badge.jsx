import "../styles/badge.css";

const toneClasses = {
  new: "badge--new",
  soon: "badge--soon",
  info: "badge--info",
};

export default function Badge({ tone = "info", children }) {
  return <span className={`badge ${toneClasses[tone] || toneClasses.info}`}>{children}</span>;
}
