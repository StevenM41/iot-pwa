import React, { useEffect, useMemo, useState } from "react";
import Header from "./components/Header.jsx";
import Sidebar from "./components/Sidebar.jsx";
import Footer from "./components/Footer.jsx";
import Sondes from "./pages/Sondes.jsx";
import Toilettes from "./pages/Toilettes.jsx";

/**
 * Page principal.
 * @component
 * @return {React.JSX.Element}
 */
export default function App() {
    const [activeSection, setActiveSection] = useState("sondes"); // 'sondes' | 'toilettes'
    const [theme, setTheme] = useState(() => {
        const saved = localStorage.getItem("theme");
        if (saved === "light" || saved === "dark") return saved;
        const prefersDark = window.matchMedia?.("(prefers-color-scheme: dark)")?.matches;
        return prefersDark ? "dark" : "light";
    });

    useEffect(() => {
        document.documentElement.setAttribute("data-theme", theme);
        localStorage.setItem("theme", theme);
    }, [theme]);

    const toggleTheme = () => setTheme(t => (t === "light" ? "dark" : "light"));

    const content = useMemo(() => {
        switch (activeSection) {
            case "sondes":
                return <Sondes />;
            case "toilettes":
                return <Toilettes />;
            default:
                return null;
        }
    }, [activeSection]);

    return (
        <div className="app-shell">
            <Header theme={theme} onToggleTheme={toggleTheme} />
            <div className="app-body">
                <Sidebar active={activeSection} onNavigate={setActiveSection} />
                <main className="app-content">{content}</main>
            </div>
            <Footer />
        </div>
    );
}
