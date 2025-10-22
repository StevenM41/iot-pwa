import React, { useMemo, useRef, useState } from "react";

/**
 * Graphique de hauteur pour un bridge.
 * @component
 * @param {{points: Array<{t: Date|string, y: number}>, height?: number}} props
 * @return {JSX.Element}
 * @example
 * <HeightChart points={[{t:new Date(), y:1.23}]} height={260}>
 */
export default function HeightChart({ points, height = 260 }) {
    const [hover, setHover] = useState(null); // {x,y, raw:{t,y}}
    const svgRef = useRef(null);

    const data = useMemo(() => {
        const arr = (points || [])
            .filter(p => Number.isFinite(p.y))
            .sort((a, b) => new Date(a.t) - new Date(b.t));
        if (arr.length === 0) return null;

        // downsample simple si trop de points
        const MAX = 600;
        const step = Math.ceil(arr.length / MAX);
        const ds = step > 1 ? arr.filter((_, i) => i % step === 0) : arr;

        const tMin = +new Date(ds[0].t);
        const tMax = +new Date(ds[ds.length - 1].t);
        const yVals = ds.map(d => d.y);
        const yMin = Math.min(...yVals);
        const yMax = Math.max(...yVals);

        return { ds, tMin, tMax, yMin, yMax };
    }, [points]);

    if (!data) {
        return (
            <div className="empty-state">
                <p>Aucune donnée de hauteur à tracer pour ce bridge.</p>
            </div>
        );
    }

    const padding = { top: 12, right: 16, bottom: 28, left: 46 };
    const width = 800; // rendu via viewBox (responsive)
    const innerW = width - padding.left - padding.right;
    const innerH = height - padding.top - padding.bottom;

    const xScale = (t) => {
        const n = +new Date(t);
        if (data.tMax === data.tMin) return padding.left + innerW / 2;
        return padding.left + ((n - data.tMin) / (data.tMax - data.tMin)) * innerW;
    };
    const yScale = (y) => {
        if (data.yMax === data.yMin) return padding.top + innerH / 2;
        // y croissant vers le haut : inverser
        return padding.top + (1 - (y - data.yMin) / (data.yMax - data.yMin)) * innerH;
    };

    const path = data.ds.map((d, i) => `${i === 0 ? "M" : "L"} ${xScale(d.t)} ${yScale(d.y)}`).join(" ");

    // Axes graduations (x en 4 ticks, y en 5 ticks)
    const xTicks = 4;
    const yTicks = 5;
    const xTickVals = Array.from({ length: xTicks + 1 }, (_, i) =>
        new Date(data.tMin + (i * (data.tMax - data.tMin)) / xTicks)
    );
    const yTickVals = Array.from({ length: yTicks + 1 }, (_, i) =>
        data.yMin + (i * (data.yMax - data.yMin)) / yTicks
    );

    // Interaction: retrouver le point le plus proche en x
    const onMove = (e) => {
        const svg = svgRef.current;
        if (!svg) return;
        const pt = svg.createSVGPoint();
        pt.x = e.clientX;
        pt.y = e.clientY;
        const ctm = svg.getScreenCTM();
        const p = pt.matrixTransform(ctm.inverse());
        // Cherche l'index le plus proche
        let best = null;
        let bestDist = Infinity;
        for (const d of data.ds) {
            const dx = xScale(d.t) - p.x;
            const dist = Math.abs(dx);
            if (dist < bestDist) {
                bestDist = dist;
                best = d;
            }
        }
        if (best) {
            setHover({
                x: xScale(best.t),
                y: yScale(best.y),
                raw: best,
            });
        }
    };

    const onLeave = () => setHover(null);

    return (
        <div className="chart-card">
            <svg
                ref={svgRef}
                viewBox={`0 0 ${width} ${height}`}
                className="height-chart"
                onMouseMove={onMove}
                onMouseLeave={onLeave}
            >
                {/* fond */}
                <rect x="0" y="0" width={width} height={height} fill="var(--card)" rx="14" />
                {/* cadre intérieur */}
                <rect
                    x={padding.left}
                    y={padding.top}
                    width={innerW}
                    height={innerH}
                    fill="transparent"
                    stroke="var(--border)"
                    rx="8"
                />

                {/* lignes horizontales */}
                {yTickVals.map((yv, i) => (
                    <line
                        key={`ygrid-${i}`}
                        x1={padding.left}
                        x2={padding.left + innerW}
                        y1={yScale(yv)}
                        y2={yScale(yv)}
                        stroke="var(--border)"
                        strokeDasharray="3 4"
                    />
                ))}

                {/* axe Y + labels */}
                {yTickVals.map((yv, i) => (
                    <text
                        key={`ylabel-${i}`}
                        x={padding.left - 8}
                        y={yScale(yv)}
                        alignmentBaseline="middle"
                        textAnchor="end"
                        fill="var(--muted)"
                        fontSize="10"
                    >
                        {Number.isFinite(yv) ? yv.toFixed(2) : yv} m
                    </text>
                ))}

                {/* ticks X + labels */}
                {xTickVals.map((tv, i) => (
                    <g key={`xtick-${i}`}>
                        <line
                            x1={xScale(tv)}
                            x2={xScale(tv)}
                            y1={padding.top + innerH}
                            y2={padding.top + innerH + 4}
                            stroke="var(--border)"
                        />
                        <text
                            x={xScale(tv)}
                            y={padding.top + innerH + 16}
                            alignmentBaseline="hanging"
                            textAnchor="middle"
                            fill="var(--muted)"
                            fontSize="10"
                        >
                            {tv.toLocaleString("fr-FR", { hour: "2-digit", minute: "2-digit", day: "2-digit", month: "2-digit" })}
                        </text>
                    </g>
                ))}

                {/* courbe */}
                <path d={path} fill="none" stroke="var(--primary)" strokeWidth="2" />

                {/* points discrets (échantillonnés) */}
                {data.ds.map((d, i) => (
                    <circle key={`pt-${i}`} cx={xScale(d.t)} cy={yScale(d.y)} r="2" fill="var(--primary)" />
                ))}

                {/* survol */}
                {hover && (
                    <>
                        <line
                            x1={hover.x}
                            x2={hover.x}
                            y1={padding.top}
                            y2={padding.top + innerH}
                            stroke="var(--muted)"
                            strokeDasharray="3 4"
                        />
                        <circle cx={hover.x} cy={hover.y} r="4" fill="var(--primary)" />
                    </>
                )}
            </svg>

            {/* Tooltip simple */}
            {hover && (
                <div className="chart-tooltip" style={{ left: 12 }}>
                    <div><strong>{new Date(hover.raw.t).toLocaleString("fr-FR", { dateStyle: "short", timeStyle: "medium" })}</strong></div>
                    <div>Hauteur : <strong>{hover.raw.y.toFixed(2)} m</strong></div>
                </div>
            )}
        </div>
    );
}
