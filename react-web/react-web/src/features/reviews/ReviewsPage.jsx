import React, { useState, useMemo } from "react";
import { useSelector } from "react-redux";
import { getUserDetails } from "../auth/authSelectors";
import { useGetReviewsAdminQuery } from "../reservation-booking/reservationApi";

// ─── tokens (matches PaymentsPage) ───────────────────────────────────────────
const C = {
  page:     "#07080a",
  surface:  "#0d0e12",
  raised:   "#111318",
  card:     "#12141a",
  border:   "#1a1d26",
  bordHov:  "#252836",
  text:     "#f1f5f9",
  textSec:  "#64748b",
  textTert: "#2d3245",
  blue:     "#3b82f6", blueDim:  "rgba(59,130,246,0.10)",  blueBord:  "rgba(59,130,246,0.22)",
  green:    "#22c55e", greenDim: "rgba(34,197,94,0.10)",   greenBord: "rgba(34,197,94,0.22)",
  amber:    "#f59e0b", amberDim: "rgba(245,158,11,0.10)",  amberBord: "rgba(245,158,11,0.22)",
  red:      "#ef4444", redDim:   "rgba(239,68,68,0.10)",   redBord:   "rgba(239,68,68,0.22)",
  purple:   "#a78bfa", purpleDim:"rgba(167,139,250,0.10)", purpleBord:"rgba(167,139,250,0.22)",
  cyan:     "#22d3ee", cyanDim:  "rgba(34,211,238,0.10)",  cyanBord:  "rgba(34,211,238,0.22)",
  gray:     "#64748b", grayDim:  "rgba(100,116,139,0.10)", grayBord:  "rgba(100,116,139,0.22)",
};

// ─── config maps ──────────────────────────────────────────────────────────────
const RATING_CFG = {
  5: { color: C.green,  dim: C.greenDim,  bord: C.greenBord,  label: "Excellent" },
  4: { color: C.blue,   dim: C.blueDim,   bord: C.blueBord,   label: "Good"      },
  3: { color: C.amber,  dim: C.amberDim,  bord: C.amberBord,  label: "Average"   },
  2: { color: C.red,    dim: C.redDim,    bord: C.redBord,    label: "Poor"      },
  1: { color: C.red,    dim: C.redDim,    bord: C.redBord,    label: "Terrible"  },
};

const AVATAR_COLORS = [C.blue, C.purple, C.cyan, C.amber, C.green];

// ─── helpers ──────────────────────────────────────────────────────────────────
const initials = (name = "") =>
  name.split(" ").slice(0, 2).map(w => w[0]?.toUpperCase()).join("") || "?";

const fmtDate = (d) =>
  new Date(d).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });

const fmtTime = (d) =>
  new Date(d).toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" });

const avatarColor = (name = "") =>
  AVATAR_COLORS[(name.charCodeAt(0) || 0) % AVATAR_COLORS.length];

// ─── atoms ────────────────────────────────────────────────────────────────────
function Stars({ rating, size = 12 }) {
  const cfg = RATING_CFG[rating] ?? RATING_CFG[3];
  return (
    <span style={{ display: "inline-flex", gap: 2 }}>
      {[1, 2, 3, 4, 5].map(i => (
        <svg key={i} width={size} height={size} viewBox="0 0 24 24"
          fill={i <= rating ? cfg.color : "transparent"}
          stroke={i <= rating ? cfg.color : C.textTert}
          strokeWidth="1.5">
          <polygon points="12,2 15.09,8.26 22,9.27 17,14.14 18.18,21.02 12,17.77 5.82,21.02 7,14.14 2,9.27 8.91,8.26" strokeLinejoin="round" />
        </svg>
      ))}
    </span>
  );
}

function SentimentBadge({ rating }) {
  const cfg = RATING_CFG[rating] ?? { color: C.gray, dim: C.grayDim, bord: C.grayBord, label: String(rating) };
  return (
    <span style={{ display: "inline-flex", alignItems: "center", gap: 4, fontSize: 10, fontWeight: 700, padding: "3px 8px", borderRadius: 5, background: cfg.dim, border: `1px solid ${cfg.bord}`, color: cfg.color, letterSpacing: "0.04em", whiteSpace: "nowrap" }}>
      <span style={{ width: 5, height: 5, borderRadius: "50%", background: cfg.color, display: "inline-block" }} />
      {cfg.label}
    </span>
  );
}

function Avatar({ name, size = 34 }) {
  const color = avatarColor(name);
  const dim  = `${color}1a`;
  const bord = `${color}40`;
  return (
    <div style={{ width: size, height: size, borderRadius: "50%", background: dim, border: `1px solid ${bord}`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: size * 0.32, fontWeight: 800, color, flexShrink: 0 }}>
      {initials(name)}
    </div>
  );
}

function Sk({ h = 16, w = "100%", br = 6 }) {
  return <div style={{ height: h, width: w, background: C.raised, borderRadius: br, animation: "pulse 1.5s infinite" }} />;
}

// ─── KpiCard ──────────────────────────────────────────────────────────────────
function KpiCard({ label, value, sub, color, dim, bord, icon }) {
  return (
    <div style={{ background: C.surface, border: `1px solid ${C.border}`, borderRadius: 14, padding: "16px", position: "relative", overflow: "hidden", flex: 1, minWidth: 160 }}>
      <div style={{ position: "absolute", bottom: 0, left: 0, right: 0, height: 2, background: `linear-gradient(90deg,transparent,${color},transparent)` }} />
      <div style={{ position: "absolute", right: 14, top: 14, width: 32, height: 32, borderRadius: 9, background: dim, border: `1px solid ${bord}`, display: "flex", alignItems: "center", justifyContent: "center", color }}>
        {icon}
      </div>
      <div style={{ fontSize: 9, textTransform: "uppercase", letterSpacing: "0.12em", color: C.textTert, fontWeight: 700, marginBottom: 8 }}>{label}</div>
      <div style={{ fontSize: 26, fontWeight: 800, lineHeight: 1, color, fontVariantNumeric: "tabular-nums", marginBottom: 4 }}>{value}</div>
      {sub && <div style={{ fontSize: 11, color: C.textSec }}>{sub}</div>}
    </div>
  );
}

// ─── FilterChip ───────────────────────────────────────────────────────────────
function FilterChip({ label, active, color, dim, bord, onClick }) {
  return (
    <button
      onClick={onClick}
      style={{ padding: "5px 13px", borderRadius: 7, fontSize: 12, fontWeight: active ? 700 : 500, border: `1px solid ${active ? bord : "transparent"}`, background: active ? dim : "transparent", color: active ? color : C.textSec, cursor: "pointer", transition: "all .15s", whiteSpace: "nowrap" }}
    >
      {label}
    </button>
  );
}

// ─── Review Detail Modal ──────────────────────────────────────────────────────
function ReviewModal({ review, onClose }) {
  if (!review) return null;
  const cfg = RATING_CFG[review.rating] ?? RATING_CFG[3];
  return (
    <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.82)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 999, padding: 16 }}>
      <div style={{ width: "100%", maxWidth: 480, background: C.surface, border: `1px solid ${C.border}`, borderRadius: 16, overflow: "hidden", fontFamily: "-apple-system,BlinkMacSystemFont,'SF Pro Display',sans-serif" }}>
        {/* header */}
        <div style={{ padding: "14px 18px", borderBottom: `1px solid ${C.border}`, display: "flex", alignItems: "center", gap: 10 }}>
          <div style={{ width: 32, height: 32, borderRadius: 8, background: cfg.dim, border: `1px solid ${cfg.bord}`, display: "flex", alignItems: "center", justifyContent: "center", color: cfg.color, fontSize: 16 }}>
            ★
          </div>
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: 13, fontWeight: 700, color: C.text }}>Review #{review.id}</div>
            <div style={{ fontSize: 10, color: C.textTert, marginTop: 1 }}>Booking #{review.booking_id}</div>
          </div>
          <button onClick={onClose} style={{ width: 28, height: 28, borderRadius: 7, background: C.raised, border: `1px solid ${C.border}`, display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", color: C.textSec }}>
            <svg width="12" height="12" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
          </button>
        </div>

        <div style={{ padding: 18, display: "flex", flexDirection: "column", gap: 12 }}>
          {/* reviewer */}
          <div style={{ display: "flex", alignItems: "center", gap: 10, background: C.raised, border: `1px solid ${C.border}`, borderRadius: 10, padding: "10px 12px" }}>
            <Avatar name={review.user?.name} size={40} />
            <div>
              <div style={{ fontSize: 13, fontWeight: 700, color: C.text }}>{review.user?.name}</div>
              <div style={{ fontSize: 10, color: C.textTert, marginTop: 2 }}>{fmtDate(review.created_at)} · {fmtTime(review.created_at)}</div>
            </div>
          </div>

          {/* info grid */}
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
            {[
              { label: "Stadium",   value: review.stadium?.name },
              { label: "Booking",   value: `#${review.booking_id}` },
              { label: "Rating",    value: `${review.rating} / 5`, color: cfg.color },
              { label: "Sentiment", value: cfg.label, color: cfg.color },
            ].map(r => (
              <div key={r.label} style={{ background: C.raised, border: `1px solid ${C.border}`, borderRadius: 8, padding: "8px 10px" }}>
                <div style={{ fontSize: 9, textTransform: "uppercase", letterSpacing: "0.1em", color: C.textTert, fontWeight: 700, marginBottom: 3 }}>{r.label}</div>
                <div style={{ fontSize: 12, fontWeight: 700, color: r.color ?? C.text }}>{r.value ?? "—"}</div>
              </div>
            ))}
          </div>

          {/* stars */}
          <div style={{ display: "flex", alignItems: "center", gap: 8, background: C.raised, border: `1px solid ${C.border}`, borderRadius: 10, padding: "10px 12px" }}>
            <Stars rating={review.rating} size={18} />
            <span style={{ fontSize: 12, color: cfg.color, fontWeight: 700 }}>{cfg.label}</span>
          </div>

          {/* comment */}
          <div style={{ background: C.raised, border: `1px solid ${C.border}`, borderRadius: 10, padding: "10px 12px" }}>
            <div style={{ fontSize: 9, textTransform: "uppercase", letterSpacing: "0.1em", color: C.textTert, fontWeight: 700, marginBottom: 6 }}>Comment</div>
            <div style={{ fontSize: 13, color: C.text, lineHeight: 1.6 }}>{review.comment || "No comment provided."}</div>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Review Row ───────────────────────────────────────────────────────────────
function ReviewRow({ r, isLast, onView }) {
  const [hov, setHov] = useState(false);
  const cfg = RATING_CFG[r.rating] ?? RATING_CFG[3];

  return (
    <div
      onMouseEnter={() => setHov(true)}
      onMouseLeave={() => setHov(false)}
      style={{ display: "grid", gridTemplateColumns: "2.2fr 1.4fr 1fr 1fr 1fr 90px", alignItems: "center", gap: 12, padding: "11px 16px", borderBottom: isLast ? "none" : `1px solid ${C.border}`, background: hov ? C.raised : "transparent", transition: "background .12s", cursor: "default" }}
    >
      {/* reviewer */}
      <div style={{ display: "flex", alignItems: "center", gap: 9, minWidth: 0 }}>
        <Avatar name={r.user?.name} />
        <div style={{ minWidth: 0 }}>
          <div style={{ fontSize: 12, fontWeight: 700, color: C.text, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{r.user?.name}</div>
          <div style={{ fontSize: 10, color: C.textTert, fontFamily: "monospace", marginTop: 1 }}>Booking #{r.booking_id}</div>
        </div>
      </div>

      {/* date */}
      <div>
        <div style={{ fontSize: 11, fontWeight: 600, color: C.textSec }}>{fmtDate(r.created_at)}</div>
        <div style={{ fontSize: 10, color: C.textTert, marginTop: 1 }}>{fmtTime(r.created_at)}</div>
      </div>

      {/* stadium */}
      <div style={{ fontSize: 11, fontWeight: 600, color: C.textSec, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
        {r.stadium?.name ?? "—"}
      </div>

      {/* stars + score */}
      <div style={{ display: "flex", flexDirection: "column", gap: 3 }}>
        <Stars rating={r.rating} />
        <span style={{ fontSize: 10, color: cfg.color, fontWeight: 700 }}>{r.rating}/5</span>
      </div>

      {/* sentiment */}
      <div><SentimentBadge rating={r.rating} /></div>

      {/* view */}
      <div style={{ display: "flex", justifyContent: "flex-end" }}>
        <button
          onClick={() => onView(r)}
          style={{ width: 28, height: 28, borderRadius: 7, background: hov ? C.blueDim : C.raised, border: `1px solid ${hov ? C.blueBord : C.border}`, display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", color: hov ? C.blue : C.textSec, transition: "all .15s" }}
        >
          <svg width="12" height="12" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /><path strokeLinecap="round" strokeLinejoin="round" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" /></svg>
        </button>
      </div>
    </div>
  );
}

// ─── Main ─────────────────────────────────────────────────────────────────────
function ReviewsPage() {
  const user = useSelector(getUserDetails);
  const { data: raw, isLoading } = useGetReviewsAdminQuery(user?.userid, { skip: !user?.userid });

  const [ratingFilter, setRatingFilter] = useState("all");
  const [search,       setSearch]       = useState("");
  const [searchFocus,  setSearchFocus]  = useState(false);
  const [sortDir,      setSortDir]      = useState("desc");
  const [selected,     setSelected]     = useState(null);

  const reviews = raw?.data?.reviews ?? [];

  // ── derived stats ──────────────────────────────────────────────────────────
  const avgRating = useMemo(() =>
    reviews.length ? reviews.reduce((s, r) => s + r.rating, 0) / reviews.length : 0,
    [reviews]
  );

  const ratingDist = useMemo(() =>
    [5, 4, 3, 2, 1].map(r => ({ r, count: reviews.filter(x => x.rating === r).length })),
    [reviews]
  );

  const stadiums = useMemo(() =>
    [...new Set(reviews.map(r => r.stadium?.name).filter(Boolean))],
    [reviews]
  );

  // ── filtered list ──────────────────────────────────────────────────────────
  const filtered = useMemo(() => {
    let list = [...reviews];

    if (ratingFilter !== "all")
      list = list.filter(r => String(r.rating) === ratingFilter);

    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter(r =>
        r.user?.name?.toLowerCase().includes(q) ||
        r.comment?.toLowerCase().includes(q) ||
        r.stadium?.name?.toLowerCase().includes(q) ||
        String(r.id).includes(q) ||
        String(r.booking_id).includes(q)
      );
    }

    list.sort((a, b) => {
      const diff = new Date(b.created_at) - new Date(a.created_at);
      return sortDir === "desc" ? diff : -diff;
    });

    return list;
  }, [reviews, ratingFilter, search, sortDir]);

  const filteredAvg = useMemo(() =>
    filtered.length ? filtered.reduce((s, r) => s + r.rating, 0) / filtered.length : 0,
    [filtered]
  );

  const avgColor = avgRating >= 4 ? C.green : avgRating >= 3 ? C.amber : C.red;

  const KPIS = [
    {
      label: "Total Reviews", value: reviews.length, sub: "across all stadiums",
      color: C.purple, dim: C.purpleDim, bord: C.purpleBord,
      icon: <svg width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M17 8h2a2 2 0 012 2v6a2 2 0 01-2 2h-2v4l-4-4H9a2 2 0 01-2-2v-1" /><path strokeLinecap="round" strokeLinejoin="round" d="M5 4h8a2 2 0 012 2v6a2 2 0 01-2 2H9l-4 4V6a2 2 0 012-2z" /></svg>,
    },
    {
      label: "Average Rating", value: `${avgRating.toFixed(1)}★`, sub: "overall score",
      color: avgColor, dim: `${avgColor}1a`, bord: `${avgColor}40`,
      icon: <svg width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><polygon points="12,2 15.09,8.26 22,9.27 17,14.14 18.18,21.02 12,17.77 5.82,21.02 7,14.14 2,9.27 8.91,8.26" strokeLinejoin="round" /></svg>,
    },
    {
      label: "5-Star Reviews", value: reviews.filter(r => r.rating === 5).length,
      sub: `${reviews.length ? Math.round(reviews.filter(r => r.rating === 5).length / reviews.length * 100) : 0}% of total`,
      color: C.green, dim: C.greenDim, bord: C.greenBord,
      icon: <svg width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>,
    },
    {
      label: "Low Ratings", value: reviews.filter(r => r.rating <= 2).length, sub: "1–2 star reviews",
      color: C.red, dim: C.redDim, bord: C.redBord,
      icon: <svg width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M10 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2m7-2a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>,
    },
  ];

  return (
    <div style={{ minHeight: "100vh", background: C.page, color: C.text, fontFamily: "-apple-system,BlinkMacSystemFont,'SF Pro Display','Segoe UI',sans-serif" }}>
      <style>{`@keyframes pulse{0%,100%{opacity:1}50%{opacity:.4}}`}</style>

      {/* ── topbar ── */}
      <div style={{ background: C.surface, borderBottom: `1px solid ${C.border}`, padding: "13px 22px", display: "flex", alignItems: "center", gap: 12, position: "sticky", top: 0, zIndex: 20, flexWrap: "wrap" }}>
        <div style={{ width: 30, height: 30, borderRadius: 8, background: C.raised, border: `1px solid ${C.border}`, display: "flex", alignItems: "center", justifyContent: "center" }}>
          <svg width="15" height="15" fill="none" stroke={C.amber} strokeWidth="2" viewBox="0 0 24 24">
            <polygon points="12,2 15.09,8.26 22,9.27 17,14.14 18.18,21.02 12,17.77 5.82,21.02 7,14.14 2,9.27 8.91,8.26" strokeLinejoin="round" />
          </svg>
        </div>
        <div>
          <div style={{ fontSize: 14, fontWeight: 800, color: C.text, lineHeight: 1.1 }}>Reviews</div>
          <div style={{ fontSize: 10, color: C.textTert, marginTop: 1 }}>Customer feedback &amp; ratings</div>
        </div>

        <div style={{ marginLeft: "auto", display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
          {stadiums.map(s => (
            <div key={s} style={{ display: "flex", alignItems: "center", gap: 5, background: C.amberDim, border: `1px solid ${C.amberBord}`, borderRadius: 6, padding: "4px 9px" }}>
              <span style={{ fontSize: 10, color: C.amber, fontWeight: 700 }}>🏟 {s}</span>
            </div>
          ))}
        </div>
      </div>

      <div style={{ maxWidth: 1400, margin: "0 auto", padding: "18px 22px", display: "flex", flexDirection: "column", gap: 16 }}>

        {/* ── KPI row ── */}
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          {isLoading
            ? [...Array(4)].map((_, i) => <div key={i} style={{ flex: 1, minWidth: 160 }}><Sk h={90} br={14} /></div>)
            : KPIS.map(k => <KpiCard key={k.label} {...k} />)
          }
        </div>

        {/* ── filter bar ── */}
        <div style={{ background: C.surface, border: `1px solid ${C.border}`, borderRadius: 12, padding: "12px 14px", display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>

          {/* rating filter */}
          <div style={{ display: "flex", background: C.raised, border: `1px solid ${C.border}`, borderRadius: 8, padding: "4px 5px", gap: 2 }}>
            {["all", "5", "4", "3", "2", "1"].map(r => {
              const cfg = r === "all" ? { color: C.text, dim: C.raised, bord: C.border } : RATING_CFG[+r];
              return (
                <FilterChip
                  key={r}
                  label={r === "all" ? "All Ratings" : `${r}★`}
                  active={ratingFilter === r}
                  color={cfg.color}
                  dim={cfg.dim}
                  bord={cfg.bord}
                  onClick={() => setRatingFilter(r)}
                />
              );
            })}
          </div>

          {/* sort */}
          <div style={{ display: "flex", background: C.raised, border: `1px solid ${C.border}`, borderRadius: 8, padding: "4px 5px", gap: 2 }}>
            {[{ key: "desc", label: "Newest" }, { key: "asc", label: "Oldest" }].map(({ key, label }) => (
              <FilterChip
                key={key}
                label={label}
                active={sortDir === key}
                color={C.blue}
                dim={C.blueDim}
                bord={C.blueBord}
                onClick={() => setSortDir(key)}
              />
            ))}
          </div>

          {/* search */}
          <div style={{ position: "relative", marginLeft: "auto" }}>
            <svg width="12" height="12" fill="none" stroke={C.textTert} strokeWidth="2" viewBox="0 0 24 24"
              style={{ position: "absolute", left: 10, top: "50%", transform: "translateY(-50%)", pointerEvents: "none" }}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
            <input
              value={search}
              onChange={e => setSearch(e.target.value)}
              onFocus={() => setSearchFocus(true)}
              onBlur={() => setSearchFocus(false)}
              placeholder="Search name, comment, stadium…"
              style={{ background: C.raised, border: `1px solid ${searchFocus ? C.blue : C.border}`, borderRadius: 8, padding: "7px 12px 7px 30px", fontSize: 12, color: C.text, outline: "none", width: 230, boxSizing: "border-box", transition: "border-color .15s" }}
            />
          </div>
        </div>

        {/* ── table ── */}
        <div style={{ background: C.surface, border: `1px solid ${C.border}`, borderRadius: 14, overflow: "hidden" }}>

          {/* table header */}
          <div style={{ display: "grid", gridTemplateColumns: "2.2fr 1.4fr 1fr 1fr 1fr 90px", gap: 12, padding: "10px 16px", borderBottom: `1px solid ${C.border}`, background: C.raised }}>
            {["Reviewer", "Date", "Stadium", "Rating", "Sentiment", ""].map((h, i) => (
              <div key={i} style={{ fontSize: 10, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.1em", color: C.textTert }}>{h}</div>
            ))}
          </div>

          {/* result count bar */}
          <div style={{ padding: "8px 16px", borderBottom: `1px solid ${C.border}`, display: "flex", alignItems: "center", gap: 8 }}>
            <span style={{ fontSize: 11, color: C.textSec }}>
              <span style={{ color: C.text, fontWeight: 700 }}>{filtered.length}</span> reviews
            </span>
            {filtered.length > 0 && (
              <>
                <span style={{ fontSize: 11, color: C.textTert }}>·</span>
                <span style={{ fontSize: 11, color: avgColor, fontWeight: 700 }}>
                  {filteredAvg.toFixed(1)}★ avg
                </span>
              </>
            )}
            {(ratingFilter !== "all" || search) && (
              <button
                onClick={() => { setRatingFilter("all"); setSearch(""); }}
                style={{ marginLeft: "auto", fontSize: 11, color: C.red, background: "none", border: "none", cursor: "pointer", fontWeight: 600, display: "flex", alignItems: "center", gap: 4 }}
              >
                <svg width="10" height="10" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
                Clear filters
              </button>
            )}
          </div>

          {/* rows */}
          {isLoading ? (
            [...Array(6)].map((_, i) => (
              <div key={i} style={{ display: "grid", gridTemplateColumns: "2.2fr 1.4fr 1fr 1fr 1fr 90px", gap: 12, padding: "12px 16px", borderBottom: `1px solid ${C.border}` }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <Sk h={34} w={34} br={17} />
                  <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 5 }}>
                    <Sk h={11} />
                    <Sk h={9} w="60%" />
                  </div>
                </div>
                {[...Array(4)].map((_, j) => <Sk key={j} h={16} br={5} />)}
                <div />
              </div>
            ))
          ) : filtered.length === 0 ? (
            <div style={{ display: "flex", flexDirection: "column", alignItems: "center", padding: "60px 20px", gap: 10 }}>
              <div style={{ width: 44, height: 44, borderRadius: 11, background: C.raised, border: `1px solid ${C.border}`, display: "flex", alignItems: "center", justifyContent: "center" }}>
                <svg width="20" height="20" fill="none" stroke={C.textTert} strokeWidth="1.5" viewBox="0 0 24 24"><polygon points="12,2 15.09,8.26 22,9.27 17,14.14 18.18,21.02 12,17.77 5.82,21.02 7,14.14 2,9.27 8.91,8.26" /></svg>
              </div>
              <span style={{ fontSize: 13, fontWeight: 600, color: C.textSec }}>No reviews found</span>
              <span style={{ fontSize: 11, color: C.textTert }}>Try adjusting your filters</span>
            </div>
          ) : (
            filtered.map((r, i) => (
              <ReviewRow key={r.id} r={r} isLast={i === filtered.length - 1} onView={setSelected} />
            ))
          )}
        </div>

        {/* ── rating distribution bar ── */}
        {!isLoading && reviews.length > 0 && (
          <div style={{ background: C.surface, border: `1px solid ${C.border}`, borderRadius: 14, padding: "14px 16px" }}>
            <div style={{ fontSize: 11, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.08em", color: C.textTert, marginBottom: 12 }}>Rating Distribution</div>
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              {ratingDist.map(({ r, count }) => {
                const cfg = RATING_CFG[r];
                const pct = reviews.length ? Math.round(count / reviews.length * 100) : 0;
                return (
                  <div key={r}>
                    <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 5 }}>
                      <span style={{ width: 7, height: 7, borderRadius: "50%", background: cfg.color, flexShrink: 0 }} />
                      <span style={{ fontSize: 11, fontWeight: 600, color: C.textSec, flex: 1 }}>{r} Star{r !== 1 ? "s" : ""}</span>
                      <span style={{ fontSize: 11, color: C.textTert }}>{count} review{count !== 1 ? "s" : ""}</span>
                      <span style={{ fontSize: 12, fontWeight: 800, color: cfg.color, fontVariantNumeric: "tabular-nums" }}>{pct}%</span>
                    </div>
                    <div style={{ height: 5, background: C.border, borderRadius: 3, overflow: "hidden" }}>
                      <div style={{ height: "100%", width: `${pct}%`, background: cfg.color, borderRadius: 3, transition: "width .6s ease" }} />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

      </div>

      {/* ── detail modal ── */}
      <ReviewModal review={selected} onClose={() => setSelected(null)} />
    </div>
  );
}

export default ReviewsPage;