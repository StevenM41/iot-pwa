import React from "react";

export default function Sidebar({ active, onNavigate }) {
    return (
        <aside className="app-sidebar" aria-label="Navigation latérale">
            <div className="side-section">
                <h2 className="side-title">Capteurs</h2>
                <ul className="side-list">
                    <li>
                        <button
                            className={`side-link ${active === "sondes" ? "active" : ""}`}
                            onClick={() => onNavigate("sondes")}
                        >
                            Sondes
                        </button>
                    </li>
                    <li>
                        <button
                            className={`side-link ${active === "toilettes" ? "active" : ""}`}
                            onClick={() => onNavigate("toilettes")}
                            title="Bientôt disponible"
                        >
                            Toilettes (à venir)
                        </button>
                    </li>
                </ul>
            </div>
        </aside>
    );
}
