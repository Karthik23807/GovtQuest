import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";
import Icon from "./Icon";
import "../styles/search-bar.css";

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
    <form role="search" onSubmit={handleSubmit} className="search-bar">
      <Icon name="search" className="search-bar__icon" />
      <input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder={t("dashboard.search.placeholder")} aria-label={t("dashboard.search.label")} className="search-bar__input" />
    </form>
  );
}
