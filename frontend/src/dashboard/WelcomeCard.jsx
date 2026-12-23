import { useTranslation } from "react-i18next";
import Icon from "./Icon";
import SearchBar from "./SearchBar";
import "../styles/welcome-card.css";

export default function WelcomeCard({ name }) {
  const { t } = useTranslation();

  return (
    <section
      className="welcome-card"
      aria-labelledby="dashboard-welcome-heading"
    >
      <div className="welcome-card__header">
        <div className="welcome-card__copy">
          <p className="welcome-card__caption">
            {t("dashboard.welcome.caption")}
          </p>
          <h1 id="dashboard-welcome-heading" className="welcome-card__title">
            {t("dashboard.welcome.heading", {
              name: name || t("dashboard.welcome.fallbackName"),
            })}
          </h1>
        </div>
        <span className="welcome-card__icon" aria-hidden="true">
          <Icon name="verified" className="dashboard-icon--2xl" />
        </span>
      </div>
      <SearchBar />
    </section>
  );
}
