import React, { useState } from "react";
import { useSelector } from "react-redux";
import {
  Area, AreaChart, Bar, BarChart, CartesianGrid,
  Cell, Pie, PieChart, ResponsiveContainer,
  Tooltip, XAxis, YAxis,
} from "recharts";
import { getUserDetails } from "../auth/authSelectors";
import { useGetStadiumReportsQuery } from "../stadium/stadiumApi";

// ─── tokens ───────────────────────────────────────────────────────────────────
const C = {
  page:    "#07080a",
  surface: "#0d0e12",
  raised:  "#111318",
  border:  "#1a1d26",
  muted:   "#2d3245",
  text:    "#f1f5f9",
  textSec: "#64748b",
  textTert:"#2d3245",
  blue:    "#3b82f6", blueDim: "rgba(59,130,246,0.12)",  blueBord: "rgba(59,130,246,0.22)",
  green:   "#22c55e", greenDim:"rgba(34,197,94,0.12)",   greenBord:"rgba(34,197,94,0.22)",
  amber:   "#f59e0b", amberDim:"rgba(245,158,11,0.12)",  amberBord:"rgba(245,158,11,0.22)",
  purple:  "#a78bfa", purpleDim:"rgba(167,139,250,0.12)",purpleBord:"rgba(167,139,250,0.22)",
  red:     "#ef4444", redDim:  "rgba(239,68,68,0.12)",   redBord:  "rgba(239,68,68,0.22)",
  cyan:    "#22d3ee", cyanDim: "rgba(34,211,238,0.12)",  cyanBord: "rgba(34,211,238,0.22)",
};

// ─── chart color palette ──────────────────────────────────────────────────────
const STATUS_COLORS = { completed: C.green, pending: C.amber, cancelled: C.red };
const METHOD_COLORS = { card: C.purple, whish: C.cyan };
const PIE_FALLBACK  = [C.blue, C.green, C.amber, C.purple, C.red, C.cyan];

// ─── custom tooltip ───────────────────────────────────────────────────────────
function DarkTooltip({ active, payload, label, prefix = "", suffix = "" }) {
  if (!active || !payload?.length) return null;
  return (
    <div style={{ background: C.raised, border: `1px solid ${C.border}`, borderRadius: 8, padding: "8px 12px", fontSize: 11 }}>
      {label && <div style={{ color: C.textSec, marginBottom: 4, fontWeight: 600 }}>{label}</div>}
      {payload.map((p, i) => (
        <div key={i} style={{ display: "flex", alignItems: "center", gap: 6 }}>
          <span style={{ width: 6, height: 6, borderRadius: "50%", background: p.color || p.fill, display: "inline-block" }} />
          <span style={{ color: C.textSec, textTransform: "capitalize" }}>{p.name}:</span>
          <span style={{ color: C.text, fontWeight: 700 }}>{prefix}{p.value}{suffix}</span>
        </div>
      ))}
    </div>
  );
}

// ─── KpiCard ──────────────────────────────────────────────────────────────────
function KpiCard({ label, value, sub, color, dim, bord, icon }) {
  const [hov, setHov] = useState(false);
  return (
    <div
      onMouseEnter={() => setHov(true)}
      onMouseLeave={() => setHov(false)}
      style={{
        background: C.surface, border: `1px solid ${hov ? bord : C.border}`,
        borderRadius: 14, padding: "16px", position: "relative", overflow: "hidden",
        transition: "border-color 0.18s, transform 0.18s",
        transform: hov ? "translateY(-1px)" : "none",
      }}
    >
      {/* bottom accent */}
      <div style={{ position: "absolute", bottom: 0, left: 0, right: 0, height: 2, background: `linear-gradient(90deg,transparent,${color},transparent)` }} />
      {/* icon */}
      <div style={{ position: "absolute", right: 14, top: 14, width: 30, height: 30, borderRadius: 8, background: dim, border: `1px solid ${bord}`, display: "flex", alignItems: "center", justifyContent: "center", color }}>
        {icon}
      </div>
      <div style={{ fontSize: 9, textTransform: "uppercase", letterSpacing: "0.12em", color: C.textTert, fontWeight: 700, marginBottom: 8 }}>{label}</div>
      <div style={{ fontSize: 28, fontWeight: 800, lineHeight: 1, color, fontVariantNumeric: "tabular-nums", marginBottom: 4 }}>{value}</div>
      <div style={{ fontSize: 11, color: C.textSec }}>{sub}</div>
    </div>
  );
}

// ─── ChartCard ────────────────────────────────────────────────────────────────
function ChartCard({ title, sub, badge, children, style }) {
  return (
    <div style={{ background: C.surface, border: `1px solid ${C.border}`, borderRadius: 14, overflow: "hidden", ...style }}>
      <div style={{ padding: "14px 16px 0", display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 6 }}>
        <div>
          <div style={{ fontSize: 13, fontWeight: 700, color: C.text }}>{title}</div>
          {sub && <div style={{ fontSize: 10, color: C.textTert, marginTop: 2 }}>{sub}</div>}
        </div>
        {badge && (
          <span style={{ fontSize: 9, fontWeight: 800, padding: "3px 7px", borderRadius: 5, background: badge.bg, border: `1px solid ${badge.bord}`, color: badge.color, textTransform: "uppercase", letterSpacing: "0.07em" }}>
            {badge.label}
          </span>
        )}
      </div>
      <div style={{ padding: "6px 16px 16px" }}>{children}</div>
    </div>
  );
}

// ─── Custom Pie Label ──────────────────────────────────────────────────────────
function PieCenterLabel({ cx, cy, total }) {
  return (
    <text x={cx} y={cy} textAnchor="middle" dominantBaseline="middle">
      <tspan x={cx} dy="-6" style={{ fontSize: 16, fontWeight: 800, fill: C.text }}>{total}</tspan>
      <tspan x={cx} dy="16" style={{ fontSize: 9, fill: C.textSec }}>total</tspan>
    </text>
  );
}

// ─── StatusBars ───────────────────────────────────────────────────────────────
function StatusBars({ data }) {
  const total = data.reduce((s, d) => s + Number(d.count), 0) || 1;
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 10, paddingTop: 8 }}>
      {data.map(d => {
        const pct = Math.round((Number(d.count) / total) * 100);
        const color = STATUS_COLORS[d.status] ?? C.blue;
        return (
          <div key={d.status}>
            <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 5 }}>
              <span style={{ width: 6, height: 6, borderRadius: "50%", background: color, flexShrink: 0 }} />
              <span style={{ fontSize: 11, fontWeight: 600, color: C.textSec, textTransform: "capitalize", flex: 1 }}>{d.status}</span>
              <span style={{ fontSize: 11, fontWeight: 800, color, fontVariantNumeric: "tabular-nums" }}>{d.count}</span>
              <span style={{ fontSize: 10, color: C.textTert, width: 32, textAlign: "right" }}>{pct}%</span>
            </div>
            <div style={{ height: 5, background: C.border, borderRadius: 3, overflow: "hidden" }}>
              <div style={{ height: "100%", width: `${pct}%`, background: color, borderRadius: 3, transition: "width 0.6s ease" }} />
            </div>
          </div>
        );
      })}
    </div>
  );
}

// ─── PieLegend ────────────────────────────────────────────────────────────────
function PieLegend({ data, colorMap }) {
  const total = data.reduce((s, d) => s + Number(d.count ?? d.value ?? 0), 0) || 1;
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 8, flex: 1, justifyContent: "center" }}>
      {data.map((d, i) => {
        const key = d.status ?? d.method ?? d.name ?? i;
        const color = colorMap?.[key] ?? PIE_FALLBACK[i % PIE_FALLBACK.length];
        const pct = Math.round((Number(d.count ?? d.value ?? 0) / total) * 100);
        return (
          <div key={key} style={{ display: "flex", alignItems: "center", gap: 7 }}>
            <span style={{ width: 8, height: 8, borderRadius: "50%", background: color, flexShrink: 0 }} />
            <span style={{ fontSize: 11, color: C.textSec, flex: 1, textTransform: "capitalize" }}>{key}</span>
            <span style={{ fontSize: 11, fontWeight: 800, color, fontVariantNumeric: "tabular-nums" }}>{d.count ?? d.value ?? 0}</span>
            <span style={{ fontSize: 10, color: C.textTert, width: 28, textAlign: "right" }}>{pct}%</span>
          </div>
        );
      })}
    </div>
  );
}

// ─── Loading skeleton ─────────────────────────────────────────────────────────
function Skeleton({ h = 20, w = "100%", br = 6 }) {
  return <div style={{ height: h, width: w, background: C.raised, borderRadius: br, animation: "pulse 1.5s infinite" }} />;
}

// ─── Main ─────────────────────────────────────────────────────────────────────
function Reports() {
  const user = useSelector(getUserDetails);
  const { data: reportData, isLoading, error } = useGetStadiumReportsQuery(user?.userid, { skip: !user?.userid });

  const summary     = reportData?.data?.summary?.[0] ?? {};
  const revenueByMonth  = reportData?.data?.revenue_by_month?.map(d => ({ ...d, revenue: parseFloat(d.revenue) })) ?? [];
  const bookingsByStatus = reportData?.data?.bookings_by_status?.map(d => ({ ...d, count: Number(d.count) })) ?? [];
  const bookingsByDay   = reportData?.data?.bookings_by_day ?? [];
  const paymentMethods  = reportData?.data?.payment_methods?.map(d => ({ ...d, count: Number(d.count) })) ?? [];

  const completionRate = summary.total_bookings
    ? Math.round((Number(summary.confirmed_bookings) / Number(summary.total_bookings)) * 100)
    : 0;

  const revenueGrowth = revenueByMonth.length >= 2
    ? Math.round(((revenueByMonth[revenueByMonth.length - 1].revenue - revenueByMonth[0].revenue) / revenueByMonth[0].revenue) * 100)
    : null;

  if (isLoading) {
    return (
      <div style={{ minHeight: "100vh", background: C.page, padding: 20, display: "flex", flexDirection: "column", gap: 12 }}>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: 10 }}>
          {[...Array(4)].map((_, i) => <Skeleton key={i} h={90} br={14} />)}
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
          {[...Array(4)].map((_, i) => <Skeleton key={i} h={220} br={14} />)}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div style={{ minHeight: "100vh", background: C.page, display: "flex", alignItems: "center", justifyContent: "center", flexDirection: "column", gap: 10 }}>
        <div style={{ width: 44, height: 44, borderRadius: 12, background: C.raised, border: `1px solid ${C.border}`, display: "flex", alignItems: "center", justifyContent: "center" }}>
          <svg width="20" height="20" fill="none" stroke={C.red} strokeWidth="1.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"/></svg>
        </div>
        <span style={{ fontSize: 13, color: C.textSec }}>Failed to load report data</span>
      </div>
    );
  }

  return (
    <div style={{ minHeight: "100vh", background: C.page, color: C.text, fontFamily: "-apple-system,BlinkMacSystemFont,'SF Pro Display','Segoe UI',sans-serif" }}>
      <style>{`@keyframes pulse{0%,100%{opacity:1}50%{opacity:.4}}`}</style>

      {/* ── topbar ── */}
      <div style={{ background: C.surface, borderBottom: `1px solid ${C.border}`, position: "sticky", top: 0, zIndex: 20, padding: "13px 22px", display: "flex", alignItems: "center", gap: 10 }}>
        <div style={{ width: 30, height: 30, borderRadius: 8, background: C.raised, border: `1px solid ${C.border}`, display: "flex", alignItems: "center", justifyContent: "center" }}>
          <svg width="14" height="14" fill="none" stroke={C.blue} strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"/></svg>
        </div>
        <div>
          <div style={{ fontSize: 14, fontWeight: 800, color: C.text, lineHeight: 1.1 }}>Reports</div>
          <div style={{ fontSize: 10, color: C.textTert, marginTop: 1 }}>Stadium analytics overview</div>
        </div>
        <div style={{ marginLeft: "auto", display: "flex", alignItems: "center", gap: 6, background: C.raised, border: `1px solid ${C.border}`, borderRadius: 7, padding: "5px 11px" }}>
          <svg width="11" height="11" fill="none" stroke={C.textSec} strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"/></svg>
          <span style={{ fontSize: 11, color: C.textSec }}>
            {revenueByMonth.map(d => d.month).join(" – ")} 2026
          </span>
        </div>
      </div>

      <div style={{ maxWidth: 1400, margin: "0 auto", padding: "18px 20px", display: "flex", flexDirection: "column", gap: 12 }}>

        {/* ── KPI row ── */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: 10 }}>
          <KpiCard
            label="Total Revenue" value={`$${parseFloat(summary.total_revenue ?? 0).toFixed(2)}`}
            sub={`avg $${parseFloat(summary.average_booking_value ?? 0).toFixed(2)} / booking`}
            color={C.blue} dim={C.blueDim} bord={C.blueBord}
            icon={<svg width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>}
          />
          <KpiCard
            label="Total Bookings" value={summary.total_bookings ?? 0}
            sub={`${summary.confirmed_bookings ?? 0} confirmed · ${summary.pending_bookings ?? 0} pending`}
            color={C.green} dim={C.greenDim} bord={C.greenBord}
            icon={<svg width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"/></svg>}
          />
          <KpiCard
            label="Pending" value={summary.pending_bookings ?? 0}
            sub="awaiting confirmation"
            color={C.amber} dim={C.amberDim} bord={C.amberBord}
            icon={<svg width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>}
          />
          <KpiCard
            label="Completion Rate" value={`${completionRate}%`}
            sub={`${summary.confirmed_bookings ?? 0} of ${summary.total_bookings ?? 0} completed`}
            color={C.purple} dim={C.purpleDim} bord={C.purpleBord}
            icon={<svg width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6"/></svg>}
          />
        </div>

        {/* ── charts row 1 ── */}
        <div style={{ display: "grid", gridTemplateColumns: "1.6fr 1fr", gap: 12 }}>
          {/* Revenue Area Chart */}
          <ChartCard
            title="Revenue by Month"
            sub="Monthly revenue trend"
            badge={revenueGrowth !== null ? { label: `+${revenueGrowth}%`, color: C.green, bg: C.greenDim, bord: C.greenBord } : undefined}
          >
            <ResponsiveContainer width="100%" height={200}>
              <AreaChart data={revenueByMonth} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
                <defs>
                  <linearGradient id="revGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={C.blue} stopOpacity={0.25} />
                    <stop offset="100%" stopColor={C.blue} stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke={C.border} vertical={false} />
                <XAxis dataKey="month" tick={{ fill: C.textTert, fontSize: 10 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: C.textTert, fontSize: 10 }} axisLine={false} tickLine={false} tickFormatter={v => `$${v}`} />
                <Tooltip content={<DarkTooltip prefix="$" />} />
                <Area type="monotone" dataKey="revenue" stroke={C.blue} strokeWidth={2.5} fill="url(#revGrad)" dot={{ fill: C.blue, stroke: C.page, strokeWidth: 2, r: 4 }} activeDot={{ r: 5, fill: C.blue }} />
              </AreaChart>
            </ResponsiveContainer>
          </ChartCard>

          {/* Bookings by Day Bar */}
          <ChartCard title="Bookings by Day" sub="Weekly distribution">
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={bookingsByDay} margin={{ top: 10, right: 10, left: -20, bottom: 0 }} barSize={36}>
                <CartesianGrid strokeDasharray="3 3" stroke={C.border} horizontal vertical={false} />
                <XAxis dataKey="day" tick={{ fill: C.textTert, fontSize: 10 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: C.textTert, fontSize: 10 }} axisLine={false} tickLine={false} allowDecimals={false} />
                <Tooltip content={<DarkTooltip />} cursor={{ fill: "rgba(255,255,255,0.03)" }} />
                <Bar dataKey="count" radius={[5, 5, 0, 0]}>
                  {bookingsByDay.map((_, i) => (
                    <Cell key={i} fill={i === bookingsByDay.length - 1 ? C.blue : "#1a4a7a"} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </ChartCard>
        </div>

        {/* ── charts row 2 ── */}
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1.2fr", gap: 12 }}>
          {/* Booking Status Pie */}
          <ChartCard title="Booking Status" sub="By count">
            <div style={{ display: "flex", alignItems: "center", gap: 16, paddingTop: 8 }}>
              <div style={{ flexShrink: 0 }}>
                <ResponsiveContainer width={120} height={120}>
                  <PieChart>
                    <Pie data={bookingsByStatus} dataKey="count" nameKey="status" cx="50%" cy="50%" innerRadius={34} outerRadius={54} paddingAngle={3} stroke="none">
                      {bookingsByStatus.map((d, i) => (
                        <Cell key={i} fill={STATUS_COLORS[d.status] ?? PIE_FALLBACK[i]} />
                      ))}
                    </Pie>
                    <Tooltip content={<DarkTooltip />} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <PieLegend data={bookingsByStatus} colorMap={STATUS_COLORS} />
            </div>
          </ChartCard>

          {/* Payment Methods Pie */}
          <ChartCard title="Payment Methods" sub="By transaction count">
            <div style={{ display: "flex", alignItems: "center", gap: 16, paddingTop: 8 }}>
              <div style={{ flexShrink: 0 }}>
                <ResponsiveContainer width={120} height={120}>
                  <PieChart>
                    <Pie data={paymentMethods} dataKey="count" nameKey="method" cx="50%" cy="50%" innerRadius={34} outerRadius={54} paddingAngle={3} stroke="none">
                      {paymentMethods.map((d, i) => (
                        <Cell key={i} fill={METHOD_COLORS[d.method] ?? PIE_FALLBACK[i]} />
                      ))}
                    </Pie>
                    <Tooltip content={<DarkTooltip />} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <PieLegend data={paymentMethods} colorMap={METHOD_COLORS} />
            </div>
          </ChartCard>

          {/* Status breakdown bars */}
          <ChartCard title="Status Breakdown" sub="Progress overview">
            <StatusBars data={bookingsByStatus} />
          </ChartCard>
        </div>

        {/* ── summary row ── */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 10 }}>
          {[
            { label: "Expired Bookings",  value: summary.expired_bookings ?? 0,  color: C.red,    dim: C.redDim,    bord: C.redBord },
            { label: "Rejected Bookings", value: summary.rejected_bookings ?? 0, color: C.amber,  dim: C.amberDim,  bord: C.amberBord },
            { label: "Confirmed",         value: summary.confirmed_bookings ?? 0,color: C.green,  dim: C.greenDim,  bord: C.greenBord },
          ].map(s => (
            <div key={s.label} style={{ background: C.surface, border: `1px solid ${C.border}`, borderRadius: 12, padding: "14px 16px", display: "flex", alignItems: "center", gap: 12 }}>
              <div style={{ width: 36, height: 36, borderRadius: 9, background: s.dim, border: `1px solid ${s.bord}`, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                <span style={{ fontSize: 16, fontWeight: 800, color: s.color, fontVariantNumeric: "tabular-nums" }}>{s.value}</span>
              </div>
              <div>
                <div style={{ fontSize: 12, fontWeight: 600, color: C.textSec }}>{s.label}</div>
                <div style={{ fontSize: 10, color: C.textTert, marginTop: 2 }}>
                  {summary.total_bookings ? `${Math.round((Number(s.value) / Number(summary.total_bookings)) * 100)}% of total` : "—"}
                </div>
              </div>
            </div>
          ))}
        </div>

      </div>
    </div>
  );
}

export default Reports;