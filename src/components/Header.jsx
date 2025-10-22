import React from "react";

export default function Header({ theme, onToggleTheme }) {
    return (
        <header className="app-header">
            <div className="brand">
                <span className="brand-logo" aria-hidden="true">📡</span>
                <h1 className="brand-title">Bridge Dashboard</h1>
            </div>

            <nav className="top-nav">
                {/* Ajoute ici des liens globaux si besoin */}
            </nav>

            <button
                className="theme-toggle"
                type="button"
                onClick={onToggleTheme}
                aria-label={`Passer en thème ${theme === "light" ? "sombre" : "clair"}`}
                title={`Passer en thème ${theme === "light" ? "sombre" : "clair"}`}
            >
        <span className="theme-icon" aria-hidden="true">
          {theme === "light" ? "🌙" : "☀️"}
        </span>
                <span className="theme-text">
          {theme === "light" ? "Sombre" : "Clair"}
        </span>
            </button>
        </header>
    );
}
