"use client";

import React from "react";
import { ChartData, VisualScene } from "@/types/exam";

export function TestDafChart({ chart }: { chart: ChartData }) {
  const allValues = chart.series.flatMap((s) => s.values);
  const rawMax = Math.max(...allValues, 10);
  const maxVal = Math.ceil(rawMax / 10) * 10 || 100;

  const width = 620;
  const height = 270;
  const padLeft = 52;
  const padRight = 24;
  const padTop = 26;
  const padBottom = 48;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const colors = ["#2563eb", "#f59e0b", "#10b981"];
  const gridSteps = 5;

  return (
    <div className="bg-white border rounded-xl p-4 space-y-3">
      <div>
        <h4 className="font-bold text-slate-900 text-sm sm:text-base">{chart.titleDe}</h4>
        <p className="text-xs text-slate-500">
          {chart.subtitleDe} (Birlik: {chart.unit})
        </p>
      </div>

      {chart.series.length > 1 && (
        <div className="flex flex-wrap gap-4 text-xs">
          {chart.series.map((s, idx) => (
            <div key={idx} className="flex items-center gap-1.5">
              <span
                className="w-3 h-3 rounded-sm inline-block"
                style={{ backgroundColor: s.color || colors[idx % colors.length] }}
              />
              <span className="text-slate-700 font-medium">{s.name}</span>
            </div>
          ))}
        </div>
      )}

      <div className="w-full overflow-x-auto">
        <svg viewBox={`0 0 ${width} ${height}`} className="w-full max-w-[620px] h-auto mx-auto">
          {Array.from({ length: gridSteps + 1 }).map((_, i) => {
            const val = Math.round((maxVal / gridSteps) * i);
            const y = padTop + plotH - (val / maxVal) * plotH;
            return (
              <g key={i}>
                <line x1={padLeft} y1={y} x2={width - padRight} y2={y} stroke="#e2e8f0" strokeDasharray="3,3" />
                <text x={padLeft - 8} y={y + 4} textAnchor="end" fontSize="11" fill="#64748b">
                  {val}
                </text>
              </g>
            );
          })}

          <line x1={padLeft} y1={padTop} x2={padLeft} y2={padTop + plotH} stroke="#94a3b8" strokeWidth="1.5" />
          <line x1={padLeft} y1={padTop + plotH} x2={width - padRight} y2={padTop + plotH} stroke="#94a3b8" strokeWidth="1.5" />

          {chart.type === "bar" &&
            chart.labels.map((label, lIdx) => {
              const groupW = plotW / chart.labels.length;
              const barW = Math.min(34, (groupW * 0.7) / chart.series.length);
              const groupStart = padLeft + lIdx * groupW + (groupW - barW * chart.series.length) / 2;

              return (
                <g key={lIdx}>
                  {chart.series.map((s, sIdx) => {
                    const val = s.values[lIdx] ?? 0;
                    const barH = (val / maxVal) * plotH;
                    const x = groupStart + sIdx * barW;
                    const y = padTop + plotH - barH;
                    const color = s.color || colors[sIdx % colors.length];
                    return (
                      <g key={sIdx}>
                        <rect x={x} y={y} width={barW - 2} height={barH} rx="3" fill={color} />
                        <text x={x + (barW - 2) / 2} y={y - 5} textAnchor="middle" fontSize="10" fontWeight="bold" fill="#1e293b">
                          {val}
                        </text>
                      </g>
                    );
                  })}
                  <text x={padLeft + lIdx * groupW + groupW / 2} y={padTop + plotH + 18} textAnchor="middle" fontSize="11" fill="#334155" fontWeight="500">
                    {label}
                  </text>
                </g>
              );
            })}

          {chart.type === "line" && (
            <>
              {chart.series.map((s, sIdx) => {
                const color = s.color || colors[sIdx % colors.length];
                const stepX = chart.labels.length > 1 ? plotW / (chart.labels.length - 1) : plotW / 2;
                const pts = s.values.map((val, idx) => {
                  const x = chart.labels.length > 1 ? padLeft + idx * stepX : padLeft + plotW / 2;
                  const y = padTop + plotH - (val / maxVal) * plotH;
                  return { x, y, val };
                });
                const polylinePoints = pts.map((p) => `${p.x},${p.y}`).join(" ");

                return (
                  <g key={sIdx}>
                    <polyline fill="none" stroke={color} strokeWidth="3" points={polylinePoints} />
                    {pts.map((p, idx) => (
                      <g key={idx}>
                        <circle cx={p.x} cy={p.y} r="5" fill="#ffffff" stroke={color} strokeWidth="2.5" />
                        <text x={p.x} y={p.y - 10} textAnchor="middle" fontSize="10" fontWeight="bold" fill="#1e293b">
                          {p.val}
                        </text>
                      </g>
                    ))}
                  </g>
                );
              })}
              {chart.labels.map((label, idx) => {
                const stepX = chart.labels.length > 1 ? plotW / (chart.labels.length - 1) : plotW / 2;
                const x = chart.labels.length > 1 ? padLeft + idx * stepX : padLeft + plotW / 2;
                return (
                  <text key={idx} x={x} y={padTop + plotH + 18} textAnchor="middle" fontSize="11" fill="#334155" fontWeight="500">
                    {label}
                  </text>
                );
              })}
            </>
          )}
        </svg>
      </div>

      <p className="text-[11px] text-slate-400 text-right">{chart.sourceDe}</p>
    </div>
  );
}

export function OsdPictureScene({ scene }: { scene: VisualScene }) {
  const renderArtwork = () => {
    switch (scene.sceneId) {
      case "homeoffice_family":
        return (
          <svg viewBox="0 0 560 280" className="w-full h-auto rounded-lg border bg-sky-50">
            <rect x="0" y="0" width="560" height="210" fill="#f1f5f9" />
            <rect x="0" y="210" width="560" height="70" fill="#cbd5e1" />
            <rect x="380" y="25" width="140" height="95" fill="#bae6fd" stroke="#64748b" strokeWidth="4" />
            <line x1="450" y1="25" x2="450" y2="120" stroke="#64748b" strokeWidth="3" />
            <line x1="380" y1="72" x2="520" y2="72" stroke="#64748b" strokeWidth="3" />
            <circle cx="80" cy="60" r="24" fill="#ffffff" stroke="#334155" strokeWidth="3" />
            <line x1="80" y1="60" x2="80" y2="44" stroke="#0f172a" strokeWidth="2.5" />
            <line x1="80" y1="60" x2="94" y2="66" stroke="#ef4444" strokeWidth="2" />
            <rect x="120" y="165" width="250" height="14" rx="3" fill="#92400e" />
            <rect x="135" y="179" width="14" height="65" fill="#78350f" />
            <rect x="340" y="179" width="14" height="65" fill="#78350f" />
            <polygon points="210,165 280,165 292,120 222,120" fill="#334155" />
            <rect x="200" y="162" width="85" height="6" fill="#475569" />
            <circle cx="255" cy="142" r="9" fill="#60a5fa" />
            <rect x="315" y="146" width="18" height="19" rx="2" fill="#dc2626" />
            <rect x="145" y="155" width="38" height="10" fill="#ffffff" stroke="#94a3b8" />
            <circle cx="195" cy="100" r="20" fill="#fed7aa" />
            <path d="M175 96 Q195 72 215 96" fill="#451a03" />
            <path d="M168 165 Q195 122 222 165" fill="#2563eb" />
            <circle cx="430" cy="195" r="15" fill="#fed7aa" />
            <path d="M415 190 Q430 174 445 190" fill="#92400e" />
            <path d="M410 245 Q430 212 450 245" fill="#16a34a" />
            <rect x="468" y="228" width="18" height="18" fill="#eab308" />
            <rect x="488" y="228" width="18" height="18" fill="#ef4444" />
            <rect x="478" y="210" width="18" height="18" fill="#3b82f6" />
            <text x="370" y="175" fontSize="14" fontWeight="bold" fill="#ef4444">Mama / Papa!</text>
          </svg>
        );
      case "city_traffic_bikes":
        return (
          <svg viewBox="0 0 560 280" className="w-full h-auto rounded-lg border">
            <rect x="0" y="0" width="560" height="175" fill="#dbeafe" />
            <rect x="0" y="175" width="560" height="105" fill="#475569" />
            <rect x="20" y="65" width="70" height="110" fill="#94a3b8" />
            <rect x="105" y="40" width="85" height="135" fill="#64748b" />
            <rect x="370" y="55" width="90" height="120" fill="#94a3b8" />
            <rect x="470" y="80" width="75" height="95" fill="#cbd5e1" />
            <circle cx="240" cy="135" r="24" fill="#22c55e" />
            <rect x="236" y="155" width="8" height="20" fill="#78350f" />
            <circle cx="315" cy="130" r="28" fill="#16a34a" />
            <rect x="311" y="155" width="8" height="20" fill="#78350f" />
            <rect x="0" y="230" width="560" height="40" fill="#15803d" opacity="0.85" />
            <rect x="30" y="182" width="110" height="32" rx="8" fill="#dc2626" />
            <circle cx="55" cy="216" r="10" fill="#0f172a" />
            <circle cx="115" cy="216" r="10" fill="#0f172a" />
            <rect x="160" y="182" width="110" height="32" rx="8" fill="#64748b" />
            <circle cx="185" cy="216" r="10" fill="#0f172a" />
            <circle cx="245" cy="216" r="10" fill="#0f172a" />
            <circle cx="385" cy="252" r="14" fill="none" stroke="#ffffff" strokeWidth="3" />
            <circle cx="435" cy="252" r="14" fill="none" stroke="#ffffff" strokeWidth="3" />
            <line x1="385" y1="252" x2="412" y2="232" stroke="#facc15" strokeWidth="3" />
            <line x1="412" y1="232" x2="435" y2="252" stroke="#facc15" strokeWidth="3" />
            <circle cx="410" cy="205" r="11" fill="#fed7aa" />
            <path d="M398 202 Q410 189 422 202" fill="#2563eb" />
            <circle cx="15" cy="195" r="9" fill="#cbd5e1" />
            <circle cx="6" cy="186" r="7" fill="#e2e8f0" />
          </svg>
        );
      case "multigeneration_house":
        return (
          <svg viewBox="0 0 560 280" className="w-full h-auto rounded-lg border">
            <rect x="0" y="0" width="560" height="205" fill="#fef3c7" />
            <rect x="0" y="205" width="560" height="75" fill="#86efac" />
            <polygon points="70,100 220,25 370,100" fill="#b91c1c" />
            <rect x="90" y="100" width="260" height="105" fill="#fffbeb" stroke="#d97706" strokeWidth="2" />
            <rect x="195" y="145" width="45" height="60" fill="#92400e" />
            <rect x="115" y="120" width="55" height="45" fill="#bae6fd" stroke="#78350f" strokeWidth="2" />
            <rect x="270" y="120" width="55" height="45" fill="#bae6fd" stroke="#78350f" strokeWidth="2" />
            <circle cx="425" cy="150" r="16" fill="#fed7aa" />
            <path d="M409 146 Q425 130 441 146" fill="#e2e8f0" />
            <rect x="410" y="168" width="30" height="48" rx="6" fill="#7c3aed" />
            <circle cx="490" cy="152" r="16" fill="#fed7aa" />
            <path d="M474 148 Q490 132 506 148" fill="#1e293b" />
            <rect x="475" y="170" width="30" height="46" rx="6" fill="#0284c7" />
            <rect x="452" y="190" width="22" height="26" fill="#ca8a04" />
            <rect x="25" y="192" width="55" height="10" fill="#78350f" />
            <rect x="30" y="202" width="6" height="16" fill="#451a03" />
            <rect x="70" y="202" width="6" height="16" fill="#451a03" />
          </svg>
        );
      case "university_digital":
        return (
          <svg viewBox="0 0 560 280" className="w-full h-auto rounded-lg border">
            <rect x="0" y="0" width="560" height="220" fill="#f8fafc" />
            <rect x="0" y="220" width="560" height="60" fill="#e2e8f0" />
            <rect x="30" y="40" width="120" height="160" fill="#78350f" />
            <rect x="40" y="55" width="18" height="35" fill="#dc2626" />
            <rect x="62" y="55" width="18" height="35" fill="#2563eb" />
            <rect x="84" y="55" width="18" height="35" fill="#16a34a" />
            <rect x="40" y="110" width="100" height="8" fill="#451a03" />
            <rect x="40" y="160" width="100" height="8" fill="#451a03" />
            <rect x="190" y="168" width="330" height="12" fill="#94a3b8" />
            <rect x="210" y="180" width="12" height="55" fill="#64748b" />
            <rect x="485" y="180" width="12" height="55" fill="#64748b" />
            <circle cx="265" cy="112" r="18" fill="#fed7aa" />
            <path d="M247 108 Q265 90 283 108" fill="#0f172a" />
            <path d="M240 168 Q265 130 290 168" fill="#0f766e" />
            <polygon points="285,168 335,168 345,134 295,134" fill="#1e293b" />
            <circle cx="430" cy="112" r="18" fill="#fed7aa" />
            <path d="M412 108 Q430 90 448 108" fill="#92400e" />
            <path d="M410 112 Q430 85 450 112" fill="none" stroke="#2563eb" strokeWidth="4" />
            <path d="M405 168 Q430 130 455 168" fill="#4f46e5" />
            <rect x="375" y="156" width="42" height="12" rx="2" fill="#334155" />
          </svg>
        );
      case "consumer_packaging":
      default:
        return (
          <svg viewBox="0 0 560 280" className="w-full h-auto rounded-lg border">
            <rect x="0" y="0" width="560" height="215" fill="#fef2f2" />
            <rect x="0" y="215" width="560" height="65" fill="#d1d5db" />
            <rect x="45" y="45" width="110" height="170" fill="#78350f" />
            <circle cx="138" cy="135" r="5" fill="#facc15" />
            <rect x="180" y="155" width="70" height="60" fill="#d97706" stroke="#92400e" strokeWidth="2" />
            <rect x="195" y="105" width="55" height="50" fill="#f59e0b" stroke="#92400e" strokeWidth="2" />
            <rect x="260" y="165" width="60" height="50" fill="#b45309" stroke="#78350f" strokeWidth="2" />
            <rect x="395" y="135" width="85" height="80" rx="4" fill="#2563eb" />
            <text x="412" y="180" fontSize="14" fontWeight="bold" fill="#ffffff">PAPIER</text>
            <polygon points="400,135 430,105 465,120 475,135" fill="#f59e0b" />
            <circle cx="340" cy="115" r="17" fill="#fed7aa" />
            <rect x="325" y="134" width="30" height="52" rx="6" fill="#be185d" />
            <rect x="305" y="145" width="14" height="22" rx="2" fill="#0f172a" />
          </svg>
        );
    }
  };

  return (
    <div className="bg-white border rounded-xl p-4 space-y-2.5">
      <div className="flex items-center justify-between">
        <h4 className="font-bold text-slate-900 text-sm sm:text-base">{scene.titleDe}</h4>
        <span className="text-[11px] font-semibold px-2 py-0.5 bg-purple-100 text-purple-800 rounded">
          Bildbeschreibung
        </span>
      </div>
      {renderArtwork()}
      <p className="text-xs text-slate-600 italic">{scene.captionDe}</p>
    </div>
  );
}