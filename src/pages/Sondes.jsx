import React, { useEffect, useMemo, useState } from "react";
import { fetchSondes } from "../api/sondes";
import HeightChart from "../components/HeightChart";

export default function Sondes() {
    const [sondes, setSondes] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [bridge, setBridge] = useState(""); // device_id sélectionné

    const now = useMemo(() => Date.now(), []);
    const isRecent = (iso) => iso && now - new Date(iso).getTime() < 24 * 60 * 60 * 1000;

    const formatDate = (iso) => {
        if (!iso) return "—";
        try {
            return new Date(iso).toLocaleString("fr-FR", { dateStyle: "short", timeStyle: "medium" });
        } catch {
            return iso;
        }
    };

    const withUnit = (val, unit) => {
        if (val === null || val === undefined || val === "") return "—";
        if (typeof val === "string" && val.trim().toLowerCase().endsWith(unit.toLowerCase())) return val;
        return `${val} ${unit}`.trim();
    };

    const load = async () => {
        try {
            setLoading(true);
            setError("");
            const data = await fetchSondes();
            setSondes(data);
            // init bridge sélectionné à la première valeur rencontrée
            if (data.length && !bridge) setBridge(data[0].device_id || "");
        } catch (e) {
            console.error(e);
            setError("Impossible de charger les sondes. Réessaie plus tard.");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => { void load(); }, []);

    // Liste unique des bridges
    const bridges = useMemo(() => {
        const set = new Set(sondes.map(s => s.device_id).filter(Boolean));
        return Array.from(set).sort();
    }, [sondes]);

    // Données filtrées pour le graphe
    const chartPoints = useMemo(() => {
        if (!bridge) return [];
        return sondes
            .filter(s => s.device_id === bridge)
            .map(s => ({
                t: s.received_at || s.inserted_at,
                y: (typeof s.haut === "string" ? parseFloat(s.haut.replace(",", ".")) : Number(s.haut + 90)),
            }))
            .filter(p => Number.isFinite(p.y) && p.t);
    }, [sondes, bridge]);

    return (
        <section>
            <div className="page-header">
                <div>
                    <h2 className="page-title">Sondes</h2>
                    <p className="page-subtitle">Sélectionne un bridge pour voir l’évolution des hauteurs</p>
                </div>
                <div className="inline-filters" style={{ display: "flex", gap: 8, alignItems: "center" }}>
                    <label htmlFor="bridge" className="label" style={{ marginRight: 4 }}>Bridge</label>
                    <select
                        id="bridge"
                        className="select"
                        value={bridge}
                        onChange={(e) => setBridge(e.target.value)}
                    >
                        {bridges.length === 0 && <option value="">—</option>}
                        {bridges.map(b => (
                            <option key={b} value={b}>{b}</option>
                        ))}
                    </select>

                    <button className="btn" onClick={load}>Rafraîchir</button>
                </div>
            </div>

            {error && <div className="alert alert-error">{error}</div>}

            {/* Graphique */}
            <div className="card" style={{ overflow: "hidden" }}>
                <h3 style={{ margin: "0 0 8px 0" }}>Graphique des hauteurs — {bridge || "—"}</h3>
                <HeightChart points={chartPoints} />
            </div>

            {/* Liste des mesures (facultatif, garde ton affichage précédent) */}
            {loading ? (
                <div className="cards-grid" style={{ marginTop: 12 }}>
                    {Array.from({ length: 20 }).map((_, i) => (
                        <div key={i} className="card card-skeleton">
                            <div className="skeleton skeleton-title" />
                            <div className="skeleton skeleton-line" />
                            <div className="skeleton skeleton-line" />
                            <div className="skeleton skeleton-line short" />
                        </div>
                    ))}
                </div>
            ) : sondes.length === 0 ? (
                <div className="empty-state" style={{ marginTop: 12 }}>
                    <p>Aucune sonde trouvée.</p>
                </div>
            ) : (
                <div className="cards-grid" style={{ marginTop: 12 }}>
                    {sondes
                        .filter(s => !bridge || s.device_id === bridge)
                        .map((s) => (
                            <article className="card" key={s._id}>
                                <div className="card-head">
                                    <div className="device">
                                        <span className="device-name">{s.device_id || "Appareil inconnu"}</span>
                                        {isRecent(s.received_at) && <span className="badge">Nouveau</span>}
                                    </div>
                                    <time className="timestamp" dateTime={s.received_at || ""}>
                                        {formatDate(s.received_at)}
                                    </time>
                                </div>

                                <ul className="specs">
                                    <li>
                                        <span className="label">Hauteur</span>
                                        <span className="value">{withUnit(s.haut, "m")}</span>
                                    </li>
                                    <li>
                                        <span className="label">Type</span>
                                        <span className="value">{s.type || "—"}</span>
                                    </li>
                                    <li>
                                        <span className="label">Voltage</span>
                                        <span className="value">{withUnit(s.volt, "V")}</span>
                                    </li>
                                </ul>

                                <footer className="card-foot">
                                    <span className="meta">ID : <code>{s._id}</code></span>
                                    {s.inserted_at && <span className="meta">Inséré : {formatDate(s.inserted_at)}</span>}
                                </footer>
                            </article>
                        ))}
                </div>
            )}
        </section>
    );
}
