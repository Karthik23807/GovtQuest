import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";
import Icon from "./Icon";

export default function SearchBar() {
  const [query, setQuery] = useState("");
  const navigate = useNavigate();
  const { t } = useTranslation();

  const handleSubmit = (event) => {
    event.preventDefault();
    const trimmedQuery = query.trim();
    if (!trimmedQuery) return;
    navigate(`/dashboard/search?q=${encodeURIComponent(trimmedQuery)}`);
  };

  return (
    <form role="search" onSubmit={handleSubmit} className="relative w-full">
      <Icon name="search" className="pointer-events-none absolute left-space-md top-1/2 -translate-y-1/2 text-on-surface-variant" />
      <input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder={t("dashboard.search.placeholder")} aria-label={t("dashboard.search.label")} className="min-h-12 w-full rounded-lg bg-surface-container-lowest py-3 pl-12 pr-space-md text-body-md text-on-surface placeholder:text-on-surface-variant focus:outline-none focus:ring-2 focus:ring-primary-container" />
    </form>
  );
}
