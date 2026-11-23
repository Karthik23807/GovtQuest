const toneClasses = {
  new: "bg-primary/10 text-primary",
  soon: "bg-surface-container-highest text-on-surface-variant",
  info: "bg-surface-container-highest text-on-surface-variant",
};

export default function Badge({ tone = "info", children }) {
  return <span className={`shrink-0 rounded px-2 py-1 text-label-sm ${toneClasses[tone] || toneClasses.info}`}>{children}</span>;
}
