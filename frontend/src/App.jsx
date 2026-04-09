import { useEffect, useState } from "react";

const apiBaseUrl = import.meta.env.VITE_API_BASE_URL || "/api";
const appName = import.meta.env.VITE_APP_NAME || "Experiment 9";

export default function App() {
  const [health, setHealth] = useState({
    loading: true,
    data: null,
    error: null,
  });

  useEffect(() => {
    async function fetchHealth() {
      try {
        const response = await fetch(`${apiBaseUrl}/health`);
        if (!response.ok) {
          throw new Error("Failed to fetch backend health");
        }

        const data = await response.json();
        setHealth({ loading: false, data, error: null });
      } catch (error) {
        setHealth({ loading: false, data: null, error: error.message });
      }
    }

    fetchHealth();
  }, []);

  return (
    <main className="app-shell">
      <section className="hero-card">
        <p className="eyebrow">Production-ready MERN deployment starter</p>
        <h1>{appName}</h1>
        <p className="lead">
          React, Express, MongoDB, Docker, GitHub Actions, EC2, and ALB are
          wired together so you can deploy from this repository with minimal
          follow-up work.
        </p>

        <div className="status-panel">
          <span className="status-label">Backend status</span>
          {health.loading && <strong>Checking connectivity...</strong>}
          {health.data && <strong>{health.data.status}</strong>}
          {health.error && <strong className="error">{health.error}</strong>}
        </div>

        <div className="detail-grid">
          <article>
            <h2>Frontend</h2>
            <p>Vite + React build served from Nginx using a multi-stage image.</p>
          </article>
          <article>
            <h2>Backend</h2>
            <p>Express API with security middleware and MongoDB connectivity.</p>
          </article>
          <article>
            <h2>Delivery</h2>
            <p>GitHub Actions builds and deploys containers to Docker Hub and EC2.</p>
          </article>
        </div>
      </section>
    </main>
  );
}

