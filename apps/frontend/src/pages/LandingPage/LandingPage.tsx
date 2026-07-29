import { Button } from "@mantine/core";
import "./LandingPage.css";

type LandingPageProps = {
  onEnter: () => void;
};

export function LandingPage({ onEnter }: LandingPageProps) {
  return (
    <div className="landing">
      <div className="landing__aurora" aria-hidden="true" />

      <svg
        className="landing__court"
        viewBox="0 0 1000 1000"
        preserveAspectRatio="xMaxYMid slice"
        aria-hidden="true"
        focusable="false"
      >
        <g className="landing__court-scene">
          {/* Tier 1 — court base structure */}
          <line className="landing__base" pathLength="1" x1="905" y1="230" x2="905" y2="770" />
          <rect className="landing__base" pathLength="1" x="660" y="410" width="245" height="180" />
          <circle className="landing__base" pathLength="1" cx="660" cy="500" r="80" />
          <path className="landing__base" pathLength="1" d="M 690 205 A 330 330 0 0 1 690 795" />
          <line className="landing__base" pathLength="1" x1="690" y1="205" x2="905" y2="205" />
          <line className="landing__base" pathLength="1" x1="690" y1="795" x2="905" y2="795" />
          <circle className="landing__base" pathLength="1" cx="30" cy="500" r="120" />
          <line className="landing__base" pathLength="1" x1="30" y1="150" x2="30" y2="850" />

          {/* Tier 1.5 — hoop */}
          <line className="landing__hoop" pathLength="1" x1="890" y1="465" x2="890" y2="535" />
          <circle className="landing__hoop" pathLength="1" cx="874" cy="500" r="13" />

          {/* Tier 2 — coordinate axis + ticks */}
          <line className="landing__detail" pathLength="1" x1="120" y1="915" x2="780" y2="915" />
          <line className="landing__detail" pathLength="1" x1="180" y1="915" x2="180" y2="896" />
          <line className="landing__detail" pathLength="1" x1="300" y1="915" x2="300" y2="896" />
          <line className="landing__detail" pathLength="1" x1="420" y1="915" x2="420" y2="896" />
          <line className="landing__detail" pathLength="1" x1="540" y1="915" x2="540" y2="896" />
          <line className="landing__detail" pathLength="1" x1="660" y1="915" x2="660" y2="896" />

          {/* Tier 3 — telemetry trajectories */}
          <path className="landing__path landing__path--aux" pathLength="1" d="M 360 300 Q 620 380 874 500" />
          <path className="landing__path landing__path--active" pathLength="1" d="M 300 640 Q 560 580 874 500" />
          <path className="landing__pulse" pathLength="1" d="M 300 640 Q 560 580 874 500" />

          {/* Tier 4 — shot-chart nodes (primary = circle / Mint, secondary = diamond / Cyan) */}
          <circle className="landing__node landing__node--primary" pathLength="1" cx="300" cy="640" r="10" />
          <circle className="landing__node landing__node--primary" cx="500" cy="430" r="7" />
          <circle className="landing__node landing__node--primary" cx="235" cy="560" r="6" />
          <polygon className="landing__node landing__node--secondary" points="360,289 371,300 360,311 349,300" />
          <polygon className="landing__node landing__node--secondary" points="430,680 440,690 430,700 420,690" />
          <polygon className="landing__node landing__node--secondary" points="560,351 569,360 560,369 551,360" />
          <circle className="landing__node landing__node--target" cx="874" cy="500" r="20" />
          <circle className="landing__pulse-ring" cx="874" cy="500" r="20" />

          {/* Tier 5 — small telemetry labels */}
          <text className="landing__label" x="265" y="615">PTS</text>
          <text className="landing__label" x="590" y="150">FG%</text>
          <text className="landing__label" x="120" y="948">x · y telemetry</text>
        </g>
      </svg>

      <div className="landing__scan" aria-hidden="true" />
      <div className="landing__fade" aria-hidden="true" />

      <header className="landing__brand">
        <img className="landing__brand-logo" src="/brand/bsl-sidebar.png" alt="BoxScore Lab" />
      </header>

      <main className="landing__content">
        <h1 className="landing__title">
          <span className="landing__title-line">EVERY GAME</span>
          <span className="landing__title-line">EVERY NUMBER</span>
        </h1>
        <p className="landing__description">
          Record box scores, compute statistics, and track your league.
        </p>
        <Button
          className="landing__cta app-action-button app-action-button--primary"
          onClick={onEnter}
        >
          ENTER THE LAB
        </Button>
      </main>
    </div>
  );
}
