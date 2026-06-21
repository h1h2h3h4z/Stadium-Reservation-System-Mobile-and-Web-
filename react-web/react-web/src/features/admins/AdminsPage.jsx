import React, { useState, useMemo } from "react";
import { useGetAllUsersQuery } from "../auth/authApi";

// ─── tokens ───────────────────────────────────────────────────────────────────
const C = {
  page:     "#07080a", surface: "#0d0e12", raised: "#111318",
  border:   "#1a1d26", bordHov: "#252836",
  text:     "#f1f5f9", textSec: "#64748b", textTert: "#2d3245",
  blue:     "#3b82f6", blueDim:   "rgba(59,130,246,0.10)",  blueBord:   "rgba(59,130,246,0.22)",
  green:    "#22c55e", greenDim:  "rgba(34,197,94,0.10)",   greenBord:  "rgba(34,197,94,0.22)",
  amber:    "#f59e0b", amberDim:  "rgba(245,158,11,0.10)",  amberBord:  "rgba(245,158,11,0.22)",
  red:      "#ef4444", redDim:    "rgba(239,68,68,0.10)",   redBord:    "rgba(239,68,68,0.22)",
  purple:   "#a78bfa", purpleDim: "rgba(167,139,250,0.10)", purpleBord: "rgba(167,139,250,0.22)",
  cyan:     "#22d3ee", cyanDim:   "rgba(34,211,238,0.10)",  cyanBord:   "rgba(34,211,238,0.22)",
  orange:   "#f97316", orangeDim: "rgba(249,115,22,0.10)",  orangeBord: "rgba(249,115,22,0.22)",
  gray:     "#64748b", grayDim:   "rgba(100,116,139,0.10)", grayBord:   "rgba(100,116,139,0.22)",
};

const ROLE_CFG = {
  superadmin: { color: C.purple, dim: C.purpleDim, bord: C.purpleBord, label: "Super Admin", icon: "👑", rank: 0 },
  admin:      { color: C.blue,   dim: C.blueDim,   bord: C.blueBord,   label: "Admin",       icon: "🛡",  rank: 1 },
  player:     { color: C.cyan,   dim: C.cyanDim,   bord: C.cyanBord,   label: "Player",      icon: "🎮", rank: 2 },
};

const AVATAR_COLORS = [C.blue, C.purple, C.cyan, C.amber, C.green, C.orange];
const avatarColor = (name = "") => AVATAR_COLORS[(name.charCodeAt(0) || 0) % AVATAR_COLORS.length];
const initials = (name = "") => name.split(" ").slice(0, 2).map(w => w[0]?.toUpperCase()).join("") || "?";

// ─── atoms ────────────────────────────────────────────────────────────────────
function Avatar({ name, size = 36, img = null }) {
  const color = avatarColor(name);
  const style = {
    width: size, height: size, borderRadius: "50%", flexShrink: 0,
    background: `${color}1a`, border: `2px solid ${color}40`,
    display: "flex", alignItems: "center", justifyContent: "center",
    fontSize: size * 0.32, fontWeight: 800, color, letterSpacing: "-0.5px",
    overflow: "hidden",
  };
  if (img) return (
    <div style={style}>
      <img src={`http://localhost:3000/${img}`} alt={name} style={{ width: "100%", height: "100%", objectFit: "cover" }}
        onError={e => { e.target.style.display = "none"; }} />
    </div>
  );
  return <div style={style}>{initials(name)}</div>;
}

function RoleBadge({ role }) {
  const cfg = ROLE_CFG[role] ?? { color: C.gray, dim: C.grayDim, bord: C.grayBord, label: role, icon: "👤" };
  return (
    <span style={{ display: "inline-flex", alignItems: "center", gap: 4, fontSize: 10, fontWeight: 700, padding: "3px 8px", borderRadius: 5, background: cfg.dim, border: `1px solid ${cfg.bord}`, color: cfg.color, letterSpacing: "0.04em", whiteSpace: "nowrap" }}>
      {cfg.icon} {cfg.label}
    </span>
  );
}

function StatusBadge({ active }) {
  return (
    <span style={{ display: "inline-flex", alignItems: "center", gap: 4, fontSize: 10, fontWeight: 700, padding: "3px 8px", borderRadius: 5, background: active ? C.greenDim : C.redDim, border: `1px solid ${active ? C.greenBord : C.redBord}`, color: active ? C.green : C.red, whiteSpace: "nowrap" }}>
      <span style={{ width: 5, height: 5, borderRadius: "50%", background: active ? C.green : C.red, display: "inline-block", boxShadow: active ? `0 0 5px ${C.green}` : "none" }} />
      {active ? "Active" : "Inactive"}
    </span>
  );
}

function PointsBadge({ pts }) {
  const color = pts >= 50 ? C.amber : pts >= 20 ? C.blue : pts > 0 ? C.cyan : C.textTert;
  return <span style={{ fontSize: 12, fontWeight: 800, color, fontVariantNumeric: "tabular-nums" }}>⚡ {pts}</span>;
}

function FilterChip({ label, active, color, dim, bord, onClick }) {
  return (
    <button onClick={onClick} style={{ padding: "5px 12px", borderRadius: 6, fontSize: 12, fontWeight: active ? 700 : 500, border: `1px solid ${active ? bord : "transparent"}`, background: active ? dim : "transparent", color: active ? color : C.textSec, cursor: "pointer", transition: "all .15s", whiteSpace: "nowrap" }}>
      {label}
    </button>
  );
}

function Sk({ h = 16, w = "100%", br = 6 }) {
  return <div style={{ height: h, width: w, background: C.raised, borderRadius: br, animation: "pulse 1.5s infinite" }} />;
}

function KpiCard({ label, value, sub, color, dim, bord, icon }) {
  return (
    <div style={{ background: C.surface, border: `1px solid ${C.border}`, borderRadius: 14, padding: 15, position: "relative", overflow: "hidden", flex: 1, minWidth: 140 }}>
      <div style={{ position: "absolute", bottom: 0, left: 0, right: 0, height: 2, background: `linear-gradient(90deg,transparent,${color},transparent)` }} />
      <div style={{ position: "absolute", right: 12, top: 12, width: 30, height: 30, borderRadius: 8, background: dim, border: `1px solid ${bord}`, display: "flex", alignItems: "center", justifyContent: "center", color }}>{icon}</div>
      <div style={{ fontSize: 9, textTransform: "uppercase", letterSpacing: "0.12em", color: C.textTert, fontWeight: 700, marginBottom: 7 }}>{label}</div>
      <div style={{ fontSize: 26, fontWeight: 900, lineHeight: 1, color, fontVariantNumeric: "tabular-nums", letterSpacing: "-0.02em", marginBottom: 3 }}>{value}</div>
      <div style={{ fontSize: 11, color: C.textSec }}>{sub}</div>
    </div>
  );
}

// ─── User Detail Modal ────────────────────────────────────────────────────────
function UserModal({ u, onClose }) {
  if (!u) return null;
  const cfg = ROLE_CFG[u.role] ?? { color: C.gray, dim: C.grayDim, bord: C.grayBord, label: u.role, icon: "👤" };
  const roleRank = ["superadmin", "admin", "player"].indexOf(u.role) + 1;

  return (
    <div onClick={onClose} style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.82)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 999, padding: 16 }}>
      <div onClick={e => e.stopPropagation()} style={{ width: "100%", maxWidth: 480, background: C.surface, border: `1px solid ${C.border}`, borderRadius: 18, overflow: "hidden", fontFamily: "-apple-system,BlinkMacSystemFont,'SF Pro Display',sans-serif" }}>
        <div style={{ height: 3, background: `linear-gradient(90deg,${cfg.color},${cfg.color}44)` }} />

        {/* header */}
        <div style={{ padding: "18px 18px 0", display: "flex", alignItems: "center", gap: 12 }}>
          <Avatar name={u.name} size={52} img={u.profile_image} />
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: 18, fontWeight: 900, color: C.text, letterSpacing: "-0.02em" }}>{u.name}</div>
            <div style={{ display: "flex", alignItems: "center", gap: 6, marginTop: 5 }}>
              <RoleBadge role={u.role} />
              <StatusBadge active={u.is_active} />
            </div>
          </div>
          <button onClick={onClose} style={{ width: 30, height: 30, borderRadius: 8, background: C.raised, border: `1px solid ${C.border}`, color: C.textSec, display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", flexShrink: 0 }}>
            <svg width="12" height="12" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12"/></svg>
          </button>
        </div>

        <div style={{ padding: "16px 18px 18px", display: "flex", flexDirection: "column", gap: 12 }}>
          {/* contact */}
          <div style={{ background: C.raised, border: `1px solid ${C.border}`, borderRadius: 10, padding: "12px", display: "flex", flexDirection: "column", gap: 7 }}>
            <div style={{ fontSize: 9, textTransform: "uppercase", letterSpacing: "0.1em", color: C.textTert, fontWeight: 700, marginBottom: 2 }}>Contact</div>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <svg width="12" height="12" fill="none" stroke={C.textTert} strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"/></svg>
              <span style={{ fontSize: 12, color: C.textSec }}>{u.email}</span>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <svg width="12" height="12" fill="none" stroke={C.textTert} strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z"/></svg>
              <span style={{ fontSize: 12, color: C.textSec, fontFamily: "'DM Mono',monospace" }}>{u.phone}</span>
            </div>
          </div>

          {/* stats */}
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 8 }}>
            {[
              { label: "User ID",   val: `#${u.user_id}`,          color: C.purple },
              { label: "Points",    val: `⚡ ${u.points_balance}`,  color: u.points_balance > 0 ? C.amber : C.textTert },
              { label: "Role Rank", val: `${cfg.icon} ${roleRank}`, color: cfg.color },
            ].map(m => (
              <div key={m.label} style={{ background: C.raised, border: `1px solid ${C.border}`, borderRadius: 9, padding: 10, textAlign: "center" }}>
                <div style={{ fontSize: 9, textTransform: "uppercase", letterSpacing: "0.08em", color: C.textTert, marginBottom: 4 }}>{m.label}</div>
                <div style={{ fontSize: 15, fontWeight: 900, color: m.color }}>{m.val}</div>
              </div>
            ))}
          </div>

          {/* stadium */}
          {u.stadium_id ? (
            <div style={{ background: C.blueDim, border: `1px solid ${C.blueBord}`, borderRadius: 10, padding: 12 }}>
              <div style={{ fontSize: 9, textTransform: "uppercase", letterSpacing: "0.1em", color: C.blue, fontWeight: 700, marginBottom: 8 }}>Managed Stadium</div>
              <div style={{ fontSize: 15, fontWeight: 800, color: C.text, marginBottom: 6 }}>🏟 {u.stadium_name}</div>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBottom: 8 }}>
                {[
                  { label: `📍 ${u.stadium_location}`, color: C.textSec, dim: C.raised, bord: C.border },
                  { label: `💰 $${u.price_per_hour}/hr`, color: C.amber, dim: C.amberDim, bord: C.amberBord },
                  { label: `⭐ ${u.rating}`, color: C.green, dim: C.greenDim, bord: C.greenBord },
                ].map(t => (
                  <span key={t.label} style={{ fontSize: 11, padding: "3px 8px", borderRadius: 5, background: t.dim, border: `1px solid ${t.bord}`, color: t.color }}>{t.label}</span>
                ))}
              </div>
              <div style={{ fontSize: 11, color: C.textSec, lineHeight: 1.5 }}>{u.stadium_description}</div>
            </div>
          ) : (
            <div style={{ background: C.raised, border: `1px solid ${C.border}`, borderRadius: 10, padding: 12, display: "flex", alignItems: "center", gap: 10 }}>
              <div style={{ width: 32, height: 32, borderRadius: 8, background: C.surface, border: `1px solid ${C.border}`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 16 }}>🚫</div>
              <div>
                <div style={{ fontSize: 12, fontWeight: 600, color: C.textSec }}>No Stadium Assigned</div>
                <div style={{ fontSize: 10, color: C.textTert, marginTop: 2 }}>This user doesn't manage a stadium</div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ─── Table Row ────────────────────────────────────────────────────────────────
function UserTableRow({ u, isLast, onSelect }) {
  const [hov, setHov] = useState(false);
  return (
    <div
      onClick={() => onSelect(u)}
      onMouseEnter={() => setHov(true)}
      onMouseLeave={() => setHov(false)}
      style={{ display: "grid", gridTemplateColumns: "2.4fr 1.6fr 1fr 1fr 1fr 1fr 70px", alignItems: "center", gap: 12, padding: "11px 16px", borderBottom: isLast ? "none" : `1px solid ${C.border}`, background: hov ? C.raised : "transparent", transition: "background .12s", cursor: "pointer" }}
    >
      {/* user */}
      <div style={{ display: "flex", alignItems: "center", gap: 9, minWidth: 0 }}>
        <Avatar name={u.name} size={36} img={u.profile_image} />
        <div style={{ minWidth: 0 }}>
          <div style={{ fontSize: 13, fontWeight: 700, color: C.text, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{u.name}</div>
          <div style={{ fontSize: 10, color: C.textTert, fontFamily: "'DM Mono',monospace", marginTop: 1 }}>#{u.user_id}</div>
        </div>
      </div>
      {/* contact */}
      <div style={{ minWidth: 0 }}>
        <div style={{ fontSize: 11, color: C.textSec, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{u.email}</div>
        <div style={{ fontSize: 10, color: C.textTert, marginTop: 1, fontFamily: "'DM Mono',monospace" }}>📞 {u.phone}</div>
      </div>
      {/* role */}
      <div><RoleBadge role={u.role} /></div>
      {/* status */}
      <div><StatusBadge active={u.is_active} /></div>
      {/* points */}
      <div><PointsBadge pts={u.points_balance} /></div>
      {/* stadium */}
      <div style={{ minWidth: 0 }}>
        {u.stadium_id ? (
          <>
            <div style={{ fontSize: 11, fontWeight: 600, color: C.text, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{u.stadium_name}</div>
            <div style={{ fontSize: 10, color: C.textTert, marginTop: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>📍 {u.stadium_location}</div>
          </>
        ) : <span style={{ fontSize: 11, color: C.textTert, fontStyle: "italic" }}>No Stadium</span>}
      </div>
      {/* arrow */}
      <div style={{ display: "flex", justifyContent: "flex-end" }}>
        <div style={{ width: 27, height: 27, borderRadius: 7, background: hov ? C.blueDim : C.raised, border: `1px solid ${hov ? C.blueBord : C.border}`, display: "flex", alignItems: "center", justifyContent: "center", color: hov ? C.blue : C.textSec, transition: "all .15s" }}>
          <svg width="11" height="11" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7"/></svg>
        </div>
      </div>
    </div>
  );
}

// ─── Grid Card ────────────────────────────────────────────────────────────────
function UserGridCard({ u, onSelect }) {
  const [hov, setHov] = useState(false);
  const cfg = ROLE_CFG[u.role] ?? { color: C.gray };

  return (
    <div
      onClick={() => onSelect(u)}
      onMouseEnter={() => setHov(true)}
      onMouseLeave={() => setHov(false)}
      style={{ background: C.surface, border: `1px solid ${hov ? C.bordHov : C.border}`, borderRadius: 14, padding: 16, cursor: "pointer", transition: "all .2s", transform: hov ? "translateY(-2px)" : "none", boxShadow: hov ? "0 12px 32px rgba(0,0,0,.35)" : "none", position: "relative", overflow: "hidden" }}
    >
      <div style={{ position: "absolute", top: 0, left: 0, right: 0, height: 2, background: `linear-gradient(90deg,transparent,${cfg.color},transparent)` }} />

      {/* header */}
      <div style={{ display: "flex", alignItems: "flex-start", gap: 10, marginBottom: 14 }}>
        <Avatar name={u.name} size={44} img={u.profile_image} />
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontSize: 14, fontWeight: 800, color: C.text, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", letterSpacing: "-0.01em" }}>{u.name}</div>
          <div style={{ fontSize: 10, color: C.textTert, fontFamily: "'DM Mono',monospace", marginTop: 2 }}>#{u.user_id}</div>
        </div>
        <RoleBadge role={u.role} />
      </div>

      {/* contact */}
      <div style={{ background: C.raised, border: `1px solid ${C.border}`, borderRadius: 8, padding: "9px 10px", marginBottom: 10, display: "flex", flexDirection: "column", gap: 5 }}>
        <div style={{ fontSize: 11, color: C.textSec, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>✉️ {u.email}</div>
        <div style={{ fontSize: 11, color: C.textSec, fontFamily: "'DM Mono',monospace" }}>📞 {u.phone}</div>
      </div>

      {/* mini stats */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 6, marginBottom: u.stadium_id ? 10 : 0 }}>
        {[
          { label: "Points", val: `⚡${u.points_balance}`, color: u.points_balance > 0 ? C.amber : C.textTert },
          { label: "Status",  val: u.is_active ? "● On" : "○ Off", color: u.is_active ? C.green : C.red },
          { label: "Stadium", val: u.stadium_id ? "🏟 Yes" : "—", color: u.stadium_id ? C.blue : C.textTert },
        ].map(m => (
          <div key={m.label} style={{ background: C.raised, border: `1px solid ${C.border}`, borderRadius: 7, padding: 7, textAlign: "center" }}>
            <div style={{ fontSize: 9, textTransform: "uppercase", letterSpacing: "0.08em", color: C.textTert, marginBottom: 3 }}>{m.label}</div>
            <div style={{ fontSize: 13, fontWeight: 900, color: m.color }}>{m.val}</div>
          </div>
        ))}
      </div>

      {/* stadium pill */}
      {u.stadium_id && (
        <div style={{ display: "flex", alignItems: "center", gap: 6, background: C.blueDim, border: `1px solid ${C.blueBord}`, borderRadius: 7, padding: "6px 10px" }}>
          <span style={{ fontSize: 14 }}>🏟</span>
          <div style={{ minWidth: 0, flex: 1 }}>
            <div style={{ fontSize: 11, fontWeight: 700, color: C.blue, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{u.stadium_name}</div>
            <div style={{ fontSize: 10, color: C.textTert, marginTop: 1 }}>${u.price_per_hour}/hr · ⭐{u.rating}</div>
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Main ─────────────────────────────────────────────────────────────────────
function AdminsPage() {
  const { data: raw, isLoading } = useGetAllUsersQuery();
  const users = raw?.data ?? [];

  const [roleFilter,   setRoleFilter]   = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [search,       setSearch]       = useState("");
  const [searchFocus,  setSearchFocus]  = useState(false);
  const [viewMode,     setViewMode]     = useState("table"); // "table" | "grid"
  const [selected,     setSelected]     = useState(null);

  // ── derived stats ──────────────────────────────────────────────────────────
  const totalPoints  = useMemo(() => users.reduce((s, u) => s + (u.points_balance || 0), 0), [users]);
  const activeCount  = useMemo(() => users.filter(u => u.is_active).length, [users]);
  const roleBreakdown = useMemo(() => Object.fromEntries(Object.keys(ROLE_CFG).map(r => [r, users.filter(u => u.role === r).length])), [users]);
  const topPoints    = useMemo(() => users.reduce((a, b) => a.points_balance > b.points_balance ? a : b, users[0] ?? {}), [users]);

  // ── filtered + sorted ──────────────────────────────────────────────────────
  const filtered = useMemo(() => {
    let list = [...users];
    if (roleFilter !== "all")   list = list.filter(u => u.role === roleFilter);
    if (statusFilter === "active")   list = list.filter(u => u.is_active);
    if (statusFilter === "inactive") list = list.filter(u => !u.is_active);
    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter(u =>
        u.name.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        u.phone.includes(q) ||
        u.role.includes(q)
      );
    }
    list.sort((a, b) => (ROLE_CFG[a.role]?.rank ?? 9) - (ROLE_CFG[b.role]?.rank ?? 9));
    return list;
  }, [users, roleFilter, statusFilter, search]);

  const hasFilters = roleFilter !== "all" || statusFilter !== "all" || !!search.trim();

  const KPIS = [
    { label: "Total Users",   value: users.length,  sub: "registered accounts",  color: C.purple, dim: C.purpleDim, bord: C.purpleBord, icon: <svg width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2"/><circle cx="9" cy="7" r="4"/><path strokeLinecap="round" strokeLinejoin="round" d="M23 21v-2a4 4 0 00-3-3.87"/><path strokeLinecap="round" strokeLinejoin="round" d="M16 3.13a4 4 0 010 7.75"/></svg> },
    { label: "Active Users",  value: activeCount,   sub: `${users.length - activeCount} inactive`, color: C.green,  dim: C.greenDim,  bord: C.greenBord,  icon: <svg width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"/></svg> },
    { label: "Admins",        value: roleBreakdown.admin ?? 0, sub: "stadium managers", color: C.blue, dim: C.blueDim, bord: C.blueBord, icon: <svg width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m-5.657 7.071A8 8 0 1119.07 6.93"/></svg> },
    { label: "Total Points",  value: totalPoints,   sub: `top: ${topPoints?.name ?? "—"}`, color: C.amber,  dim: C.amberDim,  bord: C.amberBord,  icon: <svg width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" strokeLinejoin="round"/></svg> },
    { label: "Players",       value: roleBreakdown.player ?? 0, sub: "active players", color: C.cyan, dim: C.cyanDim, bord: C.cyanBord, icon: <svg width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><rect x="2" y="6" width="20" height="12" rx="2"/><path strokeLinecap="round" strokeLinejoin="round" d="M12 12h.01M8 10v4M6 12h4"/></svg> },
  ];

  return (
    <div style={{ minHeight: "100vh", background: C.page, color: C.text, fontFamily: "-apple-system,BlinkMacSystemFont,'SF Pro Display','Segoe UI',sans-serif" }}>
      <style>{`@keyframes pulse{0%,100%{opacity:1}50%{opacity:.4}}`}</style>

      {/* ── topbar ── */}
      <div style={{ background: C.surface, borderBottom: `1px solid ${C.border}`, padding: "13px 24px", display: "flex", alignItems: "center", gap: 12, position: "sticky", top: 0, zIndex: 30, flexWrap: "wrap" }}>
        <div style={{ width: 32, height: 32, borderRadius: 9, background: C.purpleDim, border: `1px solid ${C.purpleBord}`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 15 }}>👥</div>
        <div>
          <div style={{ fontSize: 14, fontWeight: 800, color: C.text, letterSpacing: "-0.01em" }}>User Management</div>
          <div style={{ fontSize: 10, color: C.textTert, marginTop: 1 }}>Roles · Permissions · Stadiums</div>
        </div>

        {/* role pills */}
        <div style={{ marginLeft: "auto", display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
          {Object.entries(ROLE_CFG).map(([r, cfg]) => (
            <div key={r} style={{ display: "flex", alignItems: "center", gap: 5, background: cfg.dim, border: `1px solid ${cfg.bord}`, borderRadius: 6, padding: "4px 9px" }}>
              <span style={{ fontSize: 11 }}>{cfg.icon}</span>
              <span style={{ fontSize: 10, color: cfg.color, fontWeight: 700 }}>{roleBreakdown[r] ?? 0} {cfg.label}{(roleBreakdown[r] ?? 0) !== 1 ? "s" : ""}</span>
            </div>
          ))}

          {/* view toggle */}
          <div style={{ display: "flex", background: C.raised, border: `1px solid ${C.border}`, borderRadius: 7, padding: 3, gap: 2, marginLeft: 6 }}>
            {[["table", "☰"], ["grid", "⊞"]].map(([m, ico]) => (
              <button key={m} onClick={() => setViewMode(m)} style={{ width: 26, height: 26, borderRadius: 5, border: "none", background: viewMode === m ? C.blue : "transparent", color: viewMode === m ? "#fff" : C.textSec, fontSize: 13, display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", transition: "all .15s" }}>{ico}</button>
            ))}
          </div>
        </div>
      </div>

      <div style={{ maxWidth: 1400, margin: "0 auto", padding: "20px 24px", display: "flex", flexDirection: "column", gap: 16 }}>

        {/* ── KPIs ── */}
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          {isLoading
            ? [...Array(5)].map((_, i) => <div key={i} style={{ flex: 1, minWidth: 140 }}><Sk h={90} br={14} /></div>)
            : KPIS.map(k => <KpiCard key={k.label} {...k} />)
          }
        </div>

        {/* ── filter bar ── */}
        <div style={{ background: C.surface, border: `1px solid ${C.border}`, borderRadius: 12, padding: "11px 14px", display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
          {/* role */}
          <div style={{ display: "flex", background: C.raised, border: `1px solid ${C.border}`, borderRadius: 8, padding: "3px 4px", gap: 2 }}>
            <FilterChip label="All Roles" active={roleFilter === "all"} color={C.text} dim={C.raised} bord={C.border} onClick={() => setRoleFilter("all")} />
            {Object.entries(ROLE_CFG).map(([r, cfg]) => (
              <FilterChip key={r} label={cfg.label} active={roleFilter === r} color={cfg.color} dim={cfg.dim} bord={cfg.bord} onClick={() => setRoleFilter(r)} />
            ))}
          </div>
          {/* status */}
          <div style={{ display: "flex", background: C.raised, border: `1px solid ${C.border}`, borderRadius: 8, padding: "3px 4px", gap: 2 }}>
            <FilterChip label="All Status" active={statusFilter === "all"}      color={C.text}  dim={C.raised}   bord={C.border}   onClick={() => setStatusFilter("all")} />
            <FilterChip label="Active"     active={statusFilter === "active"}   color={C.green} dim={C.greenDim} bord={C.greenBord} onClick={() => setStatusFilter("active")} />
            <FilterChip label="Inactive"   active={statusFilter === "inactive"} color={C.red}   dim={C.redDim}   bord={C.redBord}   onClick={() => setStatusFilter("inactive")} />
          </div>
          {/* search */}
          <div style={{ position: "relative", marginLeft: "auto" }}>
            <svg width="12" height="12" fill="none" stroke={C.textTert} strokeWidth="2" viewBox="0 0 24 24" style={{ position: "absolute", left: 10, top: "50%", transform: "translateY(-50%)", pointerEvents: "none" }}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"/>
            </svg>
            <input value={search} onChange={e => setSearch(e.target.value)} onFocus={() => setSearchFocus(true)} onBlur={() => setSearchFocus(false)} placeholder="Search name, email, phone…" style={{ background: C.raised, border: `1px solid ${searchFocus ? C.blue : C.border}`, borderRadius: 8, padding: "7px 12px 7px 30px", fontSize: 12, color: C.text, outline: "none", width: 230, transition: "border-color .15s" }} />
          </div>
        </div>

        {/* ── count bar ── */}
        <div style={{ display: "flex", alignItems: "center", gap: 8, paddingLeft: 2 }}>
          <span style={{ fontSize: 11, color: C.textSec }}><span style={{ color: C.text, fontWeight: 700 }}>{filtered.length}</span> users</span>
          {hasFilters && (
            <button onClick={() => { setRoleFilter("all"); setStatusFilter("all"); setSearch(""); }} style={{ marginLeft: "auto", fontSize: 11, color: C.red, background: "none", border: "none", cursor: "pointer", fontWeight: 600, display: "flex", alignItems: "center", gap: 4 }}>
              <svg width="10" height="10" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12"/></svg>
              Clear filters
            </button>
          )}
        </div>

        {/* ── TABLE VIEW ── */}
        {viewMode === "table" && (
          <div style={{ background: C.surface, border: `1px solid ${C.border}`, borderRadius: 14, overflow: "hidden" }}>
            <div style={{ display: "grid", gridTemplateColumns: "2.4fr 1.6fr 1fr 1fr 1fr 1fr 70px", gap: 12, padding: "10px 16px", borderBottom: `1px solid ${C.border}`, background: C.raised }}>
              {["User","Contact","Role","Status","Points","Stadium",""].map((h, i) => (
                <div key={i} style={{ fontSize: 10, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.1em", color: C.textTert }}>{h}</div>
              ))}
            </div>
            {isLoading ? [...Array(5)].map((_, i) => (
              <div key={i} style={{ display: "grid", gridTemplateColumns: "2.4fr 1.6fr 1fr 1fr 1fr 1fr 70px", gap: 12, padding: "12px 16px", borderBottom: `1px solid ${C.border}` }}>
                <div style={{ display: "flex", alignItems: "center", gap: 9 }}><Sk h={36} w={36} br={18} /><div style={{ flex: 1 }}><Sk h={12} /><Sk h={10} w="50%" /></div></div>
                {[...Array(5)].map((_, j) => <Sk key={j} h={16} br={5} />)}
                <div />
              </div>
            )) : filtered.length === 0 ? (
              <div style={{ padding: 50, textAlign: "center", color: C.textTert, fontSize: 13 }}>No users found</div>
            ) : filtered.map((u, i) => (
              <UserTableRow key={u.user_id} u={u} isLast={i === filtered.length - 1} onSelect={setSelected} />
            ))}
          </div>
        )}

        {/* ── GRID VIEW ── */}
        {viewMode === "grid" && (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(280px,1fr))", gap: 12 }}>
            {isLoading ? [...Array(6)].map((_, i) => <Sk key={i} h={260} br={14} />) :
             filtered.length === 0 ? <div style={{ padding: 50, textAlign: "center", color: C.textTert, fontSize: 13, gridColumn: "1/-1" }}>No users found</div> :
             filtered.map(u => <UserGridCard key={u.user_id} u={u} onSelect={setSelected} />)
            }
          </div>
        )}

        {/* ── Role distribution bar ── */}
        {!isLoading && users.length > 0 && (
          <div style={{ background: C.surface, border: `1px solid ${C.border}`, borderRadius: 14, padding: "15px 16px" }}>
            <div style={{ fontSize: 11, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.08em", color: C.textTert, marginBottom: 13 }}>Role Distribution</div>
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              {Object.entries(ROLE_CFG).map(([role, cfg]) => {
                const count = roleBreakdown[role] ?? 0;
                const pct = users.length ? Math.round(count / users.length * 100) : 0;
                return (
                  <div key={role}>
                    <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 5 }}>
                      <span style={{ fontSize: 13 }}>{cfg.icon}</span>
                      <span style={{ fontSize: 12, fontWeight: 600, color: C.textSec, flex: 1 }}>{cfg.label}s</span>
                      <span style={{ fontSize: 11, color: C.textTert }}>{count} user{count !== 1 ? "s" : ""}</span>
                      <span style={{ fontSize: 12, fontWeight: 800, color: cfg.color, fontVariantNumeric: "tabular-nums" }}>{pct}%</span>
                    </div>
                    <div style={{ height: 5, background: C.border, borderRadius: 3, overflow: "hidden" }}>
                      <div style={{ height: "100%", width: `${pct}%`, background: cfg.color, borderRadius: 3, opacity: 0.8, transition: "width .6s ease" }} />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

      </div>

      {/* ── detail modal ── */}
      <UserModal u={selected} onClose={() => setSelected(null)} />
    </div>
  );
}

export default AdminsPage;