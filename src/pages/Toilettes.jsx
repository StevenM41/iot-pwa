import React, { useEffect, useMemo, useState } from "react";
import { fetchToilettes } from "../api/toilettes";

/**
 * @param {Array} records
 * @param {number} nowMs
 * @return {Array} Liste des résuméspar apareil
 */
function computePerDeviceSummary(records, nowMs) {
    const byDev = new Map();
    for (const r of records) {
        const k = r.device_id || "unknown";
        if (!byDev.has(k)) byDev.set(k, []);
        byDev.get(k).push(r);
    }

    const summaries = [];

    for (const [device_id, list] of byDev.entries()) {
        // trier ASC pour raisonner sur les transitions
        const sorted = [...list].sort(
            (a, b) => new Date(a.received_at) - new Date(b.received_at)
        );

        const latest = sorted[sorted.length - 1];
        const current = latest?.occupancy || "unknown"; // "occupied" | "vacant" | ...
        const lastReceivedAt = latest?.received_at || null;

        // Trouver la dernière transition vers "occupied"
        let lastOccupiedStart = null;
        for (let i = sorted.length - 1; i >= 0; i--) {
            const cur = sorted[i];
            const prev = sorted[i - 1];
            const becameOccupied =
                cur?.occupancy === "occupied" &&
                (i === 0 || (prev && prev.occupancy !== "occupied"));
            if (becameOccupied) {
                lastOccupiedStart = cur.received_at;
                break;
            }
        }

        let sessionStart = null;
        let sessionEnd = null;

        if (current === "occupied") {
            // session en cours: start = dernière transition vers occupied, end = maintenant
            sessionStart = lastOccupiedStart;
            sessionEnd = new Date(nowMs).toISOString();
        } else if (current === "vacant") {
            // dernière session terminée: trouver le pair (occupied -> vacant)
            // On cherche le vacant le plus récent et remontons pour le occupied précédent
            let lastVacantIdx = -1;
            for (let i = sorted.length - 1; i >= 0; i--) {
                if (sorted[i].occupancy === "vacant") {
                    lastVacantIdx = i;
                    break;
                }
            }
            if (lastVacantIdx > 0) {
                // chercher en arrière le premier occupied avant ce vacant
                for (let j = lastVacantIdx - 1; j >= 0; j--) {
                    if (sorted[j].occupancy === "occupied") {
                        sessionStart = sorted[j].received_at;
                        sessionEnd = sorted[lastVacantIdx].received_at;
                        break;
                    }
                    // si on trouve un autre "vacant" avant, stop: session non trouvée
                    if (sorted[j].occupancy === "vacant") break;
                }
            }
        }

        // Durée
        let durationMs = null;
        if (sessionStart && sessionEnd) {
            durationMs = new Date(sessionEnd).getTime() - new Date(sessionStart).getTime();
            if (durationMs < 0) durationMs = 0;
        }

        summaries.push({
            device_id,
            current,
            lastReceivedAt,
            last: latest,
            sessionStart,
            sessionEnd,
            durationMs,
            // infos utiles
            battery: latest?.battery ?? null,
            distance: latest?.distance ?? null,
            calibration_status: latest?.calibration_status ?? null,
            lastId: latest?._id ?? "",
            inserted_at: latest?.inserted_at ?? null,
        });
    }

    // ordre: devices avec événements les plus récents en premier
    summaries.sort((a, b) => new Date(b.lastReceivedAt) - new Date(a.lastReceivedAt));
    return summaries;
}

/**
 * @param iso
 * @return {*|string}
 */
function fmtDate(iso) {
    if (!iso) return "—";
    try {
        return new Date(iso).toLocaleString("fr-FR", {
            dateStyle: "short",
            timeStyle: "medium",
        });
    } catch {
        return iso;
    }
}

/**
 * @param ms
 * @return {string}
 */
function fmtDuration(ms) {
    if (ms == null) return "—";
    const s = Math.floor(ms / 1000);
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    const sec = s % 60;
    const pad = (n) => String(n).padStart(2, "0");
    return h > 0 ? `${h}h ${pad(m)}m ${pad(sec)}s` : `${m}m ${pad(sec)}s`;
}


/**
 * @composent
 * @remarks
 * Cherche la dernirer transmition occupied -> vacant pour estimer la durée.
 */
export default function Toilettes() {
    const [rows, setRows] = useState([]);
    const [loading, setLoading] = useState(true);
    const [err, setErr] = useState("");

    const nowMs = useMemo(() => Date.now(), []);

    async function load() {
        try {
            setLoading(true);
            setErr("");
            const data = await fetchToilettes();
            const summary = computePerDeviceSummary(data, nowMs);
            setRows(summary);
        } catch (e) {
            console.error(e);
            setErr("Impossible de charger les états des toilettes.");
        } finally {
            setLoading(false);
        }
    }

    useEffect(() => {
        void load();
    }, []);

    return (
        <section>
            <div className="page-header">
                <div>
                    <h2 className="page-title">Toilettes</h2>
                    <p className="page-subtitle">État en temps (quasi) réel et durées de sessions</p>
                </div>
                <button className="btn" onClick={load}>Rafraîchir</button>
            </div>

            {err && <div className="alert alert-error">{err}</div>}

            {loading ? (
                <div className="cards-grid">
                    {Array.from({ length: 4 }).map((_, i) => (
                        <div key={i} className="card card-skeleton">
                            <div className="skeleton skeleton-title" />
                            <div className="skeleton skeleton-line" />
                            <div className="skeleton skeleton-line" />
                            <div className="skeleton skeleton-line short" />
                        </div>
                    ))}
                </div>
            ) : rows.length === 0 ? (
                <div className="empty-state">
                    <p>Aucun capteur de toilettes détecté.</p>
                </div>
            ) : (
                <div className="cards-grid">
                    {rows.map((r) => {
                        const occupied = r.current === "occupied";
                        const statusText = occupied ? "Occupé" : r.current === "vacant" ? "Vacant" : r.current;
                        return (
                            <article className="card" key={r.device_id}>
                                <div className="card-head">
                                    <div className="device">
                                        <span className="device-name">{r.device_id}</span>
                                        <span className={`pill ${occupied ? "pill-busy" : "pill-free"}`}>
                      <span className={`status-dot ${occupied ? "dot-busy" : "dot-free"}`} />
                                            {statusText}
                    </span>
                                    </div>
                                    <time className="timestamp" dateTime={r.lastReceivedAt || ""}>
                                        {fmtDate(r.lastReceivedAt)}
                                    </time>
                                </div>

                                <ul className="specs">
                                    <li>
                                        <span className="label">Dernière session</span>
                                        <span className="value">
                      {r.sessionStart && r.sessionEnd ? `${fmtDuration(r.durationMs)}` : "—"}
                    </span>
                                    </li>
                                    <li>
                                        <span className="label">Début</span>
                                        <span className="value">{r.sessionStart ? fmtDate(r.sessionStart) : "—"}</span>
                                    </li>
                                    <li>
                                        <span className="label">Fin</span>
                                        <span className="value">{r.sessionEnd ? fmtDate(r.sessionEnd) : (r.current === "occupied" ? "En cours…" : "—")}</span>
                                    </li>
                                    <li>
                                        <span className="label">Batterie</span>
                                        <span className="value">{r.battery != null ? `${r.battery}%` : "—"}</span>
                                    </li>
                                    <li>
                                        <span className="label">Distance</span>
                                        <span className="value">{r.distance != null ? `${r.distance} cm` : "—"}</span>
                                    </li>
                                    {r.calibration_status && (
                                        <li>
                                            <span className="label">Calibration</span>
                                            <span className="value">{r.calibration_status}</span>
                                        </li>
                                    )}
                                </ul>

                                <footer className="card-foot">
                                    <span className="meta">Dernier ID : <code>{r.lastId}</code></span>
                                    {r.inserted_at && (
                                        <span className="meta">Inséré : {fmtDate(r.inserted_at)}</span>
                                    )}
                                </footer>
                            </article>
                        );
                    })}
                </div>
            )}
        </section>
    );
}
