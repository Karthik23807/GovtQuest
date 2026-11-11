// src/pages/FeaturePage.jsx
import { useNavigate } from "react-router-dom";
import { features } from "../data/features";

export default function FeaturePage({ featureId }) {
  const feature = features.find((f) => f.id === featureId);
  const navigate = useNavigate();
  const Icon = feature.icon;

  return (
    <main className="min-h-screen bg-bg px-4 pb-20 pt-32 md:px-8">
      <div className="mx-auto max-w-4xl">
        <button onClick={() => navigate("/")} className="text-sm font-semibold text-royal hover:underline">
          ← Back to Home
        </button>
        <div className="mt-6 rounded-3xl bg-white p-8 shadow-sm ring-1 ring-ink/5">
          <span className="grid h-14 w-14 place-items-center rounded-2xl bg-gradient-to-br from-royal to-electric text-white">
            <Icon size={26} />
          </span>
          <h1 className="mt-5 font-display text-3xl font-extrabold text-ink">{feature.title}</h1>
          <p className="mt-3 text-ink/70">{feature.description}</p>
          <p className="mt-6 rounded-2xl bg-lightblue p-4 text-sm text-ink/70">
            This is a protected area. Content for this module will be added in the next phase.
          </p>
        </div>
      </div>
    </main>
  );
}