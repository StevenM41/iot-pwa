import React from "react";

export default function Footer() {
    const year = new Date().getFullYear();
    return (
        <footer className="app-footer">
            <span>© {year} Bridge Dashboard</span>
            <span className="footer-sep">•</span>
            <span>Statut: en ligne</span>
        </footer>
    );
}
