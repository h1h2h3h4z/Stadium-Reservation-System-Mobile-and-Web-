import { useSelector } from "react-redux";
import { getUserDetails } from "../auth/authSelectors";
import {
  useGetAdminStadiumQuery,
  useGetUsersDetailsStadiumQuery,
  useGetUsersLocationQuery,
} from "../stadium/stadiumApi";
import { useGetUsersBookingsQuery } from "../reservation-booking/reservationApi";
import socket from "@/services/notifications/socket";
import { useEffect, useState, useMemo } from "react";
import { Map as GoogleMap, AdvancedMarker, Polyline } from "@vis.gl/react-google-maps";

// ─── palette ─────────────────────────────────────────────────────────────────
const PALETTES = [
  { bg: "#0a1929", border: "#0d3b6e", accent: "#3b82f6", text: "#60a5fa" },
  { bg: "#0f1f14", border: "#14532d", accent: "#22c55e", text: "#4ade80" },
  { bg: "#1a0a2e", border: "#4c1d95", accent: "#8b5cf6", text: "#a78bfa" },
  { bg: "#1c1008", border: "#7c2d12", accent: "#f97316", text: "#fb923c" },
  { bg: "#0c1a2e", border: "#155e75", accent: "#06b6d4", text: "#22d3ee" },
];
const getPalette = (id) => PALETTES[id % PALETTES.length];
const initials = (name = "") =>
  name.split(" ").slice(0, 2).map((w) => w[0]?.toUpperCase()).join("");

// ─── tokens ───────────────────────────────────────────────────────────────────
const C = {
  page: "#07080a",
  surface: "#0d0e12",
  raised: "#111318",
  border: "#1a1d26",
  borderHover: "#252836",
  muted: "#2d3245",
  faint: "#1a1d26",
  textPrimary: "#f1f5f9",
  textSecondary: "#64748b",
  textTertiary: "#2d3245",
  green: "#22c55e",
  greenDim: "rgba(34,197,94,0.15)",
  blue: "#38bdf8",
  blueDim: "rgba(56,189,248,0.12)",
  purple: "#a78bfa",
  amber: "#f59e0b",
  red: "#ef4444",
};

// ─── LiveDot ──────────────────────────────────────────────────────────────────
function LiveDot({ live, size = 7 }) {
  return (
    <span
      style={{
        display: "inline-block",
        width: size,
        height: size,
        borderRadius: "50%",
        background: live ? C.green : C.muted,
        boxShadow: live ? `0 0 0 ${size * 0.4}px rgba(34,197,94,0.2)` : "none",
        flexShrink: 0,
      }}
    />
  );
}

// ─── KpiChip ──────────────────────────────────────────────────────────────────
function KpiChip({ label, value, color, first, last }) {
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        gap: 2,
        background: C.raised,
        border: `1px solid ${C.border}`,
        borderRadius: first ? "8px 0 0 8px" : last ? "0 8px 8px 0" : 0,
        borderLeft: !first ? "none" : undefined,
        padding: "7px 16px",
        minWidth: 64,
      }}
    >
      <span style={{ fontSize: 9, textTransform: "uppercase", letterSpacing: "0.1em", color: C.textTertiary, fontWeight: 700 }}>
        {label}
      </span>
      <span style={{ fontSize: 18, fontWeight: 800, lineHeight: 1, color, fontVariantNumeric: "tabular-nums" }}>
        {value}
      </span>
    </div>
  );
}

// ─── StatCell ─────────────────────────────────────────────────────────────────
function StatCell({ label, value, color }) {
  return (
    <div style={{ flex: 1, background: C.page, border: `1px solid ${C.faint}`, borderRadius: 7, padding: "6px 4px", textAlign: "center" }}>
      <div style={{ fontSize: 13, fontWeight: 800, lineHeight: 1, color, fontVariantNumeric: "tabular-nums" }}>{value}</div>
      <div style={{ fontSize: 9, color: C.textTertiary, marginTop: 3, textTransform: "uppercase", letterSpacing: "0.07em", fontWeight: 600 }}>{label}</div>
    </div>
  );
}

// ─── UserCard ─────────────────────────────────────────────────────────────────
function UserCard({ user, location, isLive, onTrack }) {
  const [hov, setHov] = useState(false);
  const pal = getPalette(user.user_id);
  const { statistics: s, personal_info: info } = user;

  return (
    <div
      onMouseEnter={() => setHov(true)}
      onMouseLeave={() => setHov(false)}
      style={{
        background: C.surface,
        border: `1px solid ${hov ? C.borderHover : C.border}`,
        borderRadius: 14,
        overflow: "hidden",
        position: "relative",
        transition: "border-color 0.18s, transform 0.18s",
        transform: hov ? "translateY(-1px)" : "none",
      }}
    >
      {/* accent strip */}
      <div style={{
        height: 2,
        background: `linear-gradient(90deg,transparent 0%,${pal.accent} 40%,${pal.accent} 60%,transparent 100%)`,
        opacity: isLive ? 1 : 0.25,
      }} />

      <div style={{ padding: "14px 14px 14px" }}>
        {/* header */}
        <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 12 }}>
          <div style={{
            width: 42, height: 42, borderRadius: 11,
            background: pal.bg, border: `1px solid ${pal.border}`,
            display: "flex", alignItems: "center", justifyContent: "center",
            fontSize: 13, fontWeight: 800, color: pal.text,
            flexShrink: 0, overflow: "hidden",
          }}>
            {info.profile_image
              ? <img src={`http://localhost:3000/${info.profile_image}`} style={{ width: "100%", height: "100%", objectFit: "cover" }} alt="" />
              : initials(info.full_name)
            }
          </div>

          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 3 }}>
              <span style={{ fontSize: 13, fontWeight: 700, color: C.textPrimary, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                {info.full_name}
              </span>
              <LiveDot live={isLive} />
            </div>
            <span style={{ fontSize: 10, color: C.textSecondary, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", display: "block" }}>
              {info.email}
            </span>
          </div>

          <span style={{
            fontSize: 9, fontWeight: 800, padding: "3px 7px", borderRadius: 5,
            border: `1px solid ${pal.border}`, color: pal.text, background: pal.bg,
            letterSpacing: "0.04em", flexShrink: 0,
          }}>
            #{user.user_id}
          </span>
        </div>

        {/* role badge + status */}
        <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 12 }}>
          <span style={{
            fontSize: 9, fontWeight: 700, padding: "2px 7px", borderRadius: 4,
            background: C.raised, border: `1px solid ${C.border}`, color: C.textSecondary,
            textTransform: "uppercase", letterSpacing: "0.08em",
          }}>
            {user.account_status?.role ?? "player"}
          </span>
          <span style={{
            fontSize: 9, fontWeight: 700, padding: "2px 7px", borderRadius: 4,
            background: isLive ? "rgba(34,197,94,0.08)" : C.raised,
            border: `1px solid ${isLive ? "rgba(34,197,94,0.2)" : C.border}`,
            color: isLive ? C.green : C.textTertiary,
            textTransform: "uppercase", letterSpacing: "0.08em",
          }}>
            {isLive ? "● live" : "● offline"}
          </span>
          <span style={{ fontSize: 9, color: C.textTertiary, marginLeft: "auto" }}>
            {s.total_bookings} bookings
          </span>
        </div>

        {/* stats */}
        <div style={{ display: "flex", gap: 5, marginBottom: 10 }}>
          <StatCell label="Done" value={s.completed_bookings} color={C.green} />
          <StatCell label="Pending" value={s.pending_bookings} color={C.amber} />
          <StatCell label="Points" value={s.loyalty_points} color={C.purple} />
          <StatCell label="Spent" value={`$${s.total_spent}`} color={C.blue} />
        </div>

        {/* location row */}
        <div style={{
          display: "flex", alignItems: "center", gap: 6,
          background: C.page, border: `1px solid ${C.faint}`,
          borderRadius: 8, padding: "7px 10px", marginBottom: 10,
        }}>
          {location ? (
            <>
              <svg width="11" height="11" fill="none" stroke={C.green} strokeWidth="2" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M17.657 16.657L13.414 20.9a2 2 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"/>
                <path strokeLinecap="round" strokeLinejoin="round" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"/>
              </svg>
              <span style={{ fontSize: 10, color: C.textSecondary, fontFamily: "monospace" }}>
                {parseFloat(location.latitude).toFixed(4)}, {parseFloat(location.longitude).toFixed(4)}
              </span>
              <div style={{ marginLeft: "auto", display: "flex", alignItems: "center", gap: 4 }}>
                <svg width="10" height="10" fill="none" stroke={C.green} strokeWidth="2" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6"/>
                </svg>
                <span style={{ fontSize: 10, fontWeight: 700, color: C.green, fontVariantNumeric: "tabular-nums" }}>
                  {(location.speed ?? 0).toFixed(1)} km/h
                </span>
              </div>
            </>
          ) : (
            <>
              <svg width="11" height="11" fill="none" stroke={C.muted} strokeWidth="2" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M18.364 18.364A9 9 0 005.636 5.636m12.728 12.728A9 9 0 015.636 5.636m12.728 12.728L5.636 5.636"/>
              </svg>
              <span style={{ fontSize: 10, color: C.textTertiary }}>No location signal</span>
            </>
          )}
        </div>

        {/* track button */}
        <button
          onClick={() => location && onTrack(user.user_id)}
          style={{
            width: "100%", padding: "9px 0", borderRadius: 8,
            fontSize: 12, fontWeight: 700, letterSpacing: "0.02em",
            display: "flex", alignItems: "center", justifyContent: "center", gap: 6,
            border: location ? `1px solid ${pal.border}` : `1px solid ${C.border}`,
            background: location ? `${pal.bg}` : C.raised,
            color: location ? pal.text : C.textTertiary,
            cursor: location ? "pointer" : "not-allowed",
            transition: "opacity 0.15s",
          }}
          onMouseEnter={(e) => { if (location) e.currentTarget.style.opacity = "0.75"; }}
          onMouseLeave={(e) => { e.currentTarget.style.opacity = "1"; }}
        >
          <svg width="12" height="12" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7"/>
          </svg>
          {location ? "Track on Map" : "No Location"}
        </button>
      </div>
    </div>
  );
}

// ─── MapTopBar ────────────────────────────────────────────────────────────────
function MapTopBar({ selectedUser, userDetails, onBack }) {
  return (
    <div style={{
      display: "flex", alignItems: "center", gap: 10, padding: "11px 20px",
      borderBottom: `1px solid ${C.border}`, background: C.surface,
      flexWrap: "wrap", minHeight: 52,
    }}>
      <button
        onClick={onBack}
        style={{
          display: "flex", alignItems: "center", gap: 6,
          background: C.raised, border: `1px solid ${C.border}`,
          borderRadius: 7, padding: "5px 10px",
          color: C.textSecondary, fontSize: 12, fontWeight: 600, cursor: "pointer",
        }}
      >
        <svg width="12" height="12" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7"/>
        </svg>
        Back
      </button>

      <div style={{ width: 1, height: 18, background: C.border }} />

      {userDetails && (
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <div style={{
            width: 30, height: 30, borderRadius: 8,
            background: getPalette(userDetails.user_id).bg,
            border: `1px solid ${getPalette(userDetails.user_id).border}`,
            display: "flex", alignItems: "center", justifyContent: "center",
            fontSize: 11, fontWeight: 800, color: getPalette(userDetails.user_id).text,
            overflow: "hidden",
          }}>
            {userDetails.personal_info.profile_image
              ? <img src={`http://localhost:3000/${userDetails.personal_info.profile_image}`} style={{ width: "100%", height: "100%", objectFit: "cover" }} alt="" />
              : initials(userDetails.personal_info.full_name)
            }
          </div>
          <span style={{ fontSize: 13, fontWeight: 700, color: C.textPrimary }}>
            {userDetails.personal_info.full_name}
          </span>
          <span style={{ color: C.border }}>·</span>
          <span style={{ display: "flex", alignItems: "center", gap: 5, fontSize: 11, color: C.green, fontWeight: 600 }}>
            <LiveDot live={true} size={6} /> Live
          </span>
        </div>
      )}

      <div style={{ marginLeft: "auto", display: "flex", alignItems: "center", gap: 6 }}>
        {selectedUser && (
          <>
            <div style={{
              display: "flex", alignItems: "center", gap: 5,
              background: C.raised, border: `1px solid ${C.border}`,
              borderRadius: 7, padding: "5px 10px",
            }}>
              <svg width="11" height="11" fill="none" stroke={C.blue} strokeWidth="2" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6"/>
              </svg>
              <span style={{ fontSize: 11, color: C.textSecondary, fontFamily: "monospace" }}>
                {(selectedUser.speed ?? 0).toFixed(1)} km/h
              </span>
            </div>
            <div style={{
              display: "flex", alignItems: "center", gap: 5,
              background: C.raised, border: `1px solid ${C.border}`,
              borderRadius: 7, padding: "5px 10px",
            }}>
              <svg width="11" height="11" fill="none" stroke={C.purple} strokeWidth="2" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M17.657 16.657L13.414 20.9a2 2 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"/>
              </svg>
              <span style={{ fontSize: 11, color: C.textSecondary, fontFamily: "monospace" }}>
                {parseFloat(selectedUser.latitude).toFixed(5)}, {parseFloat(selectedUser.longitude).toFixed(5)}
              </span>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

// ─── MapView ──────────────────────────────────────────────────────────────────
function MapView({ selectedUser, markerPosition, routePath, userDetails, onBack }) {
  return (
    <div style={{ height: "100vh", display: "flex", flexDirection: "column", background: C.page }}>
      <MapTopBar selectedUser={selectedUser} userDetails={userDetails} onBack={onBack} />

      <div style={{ flex: 1, position: "relative" }}>
        <GoogleMap
          center={
            selectedUser
              ? { lat: parseFloat(selectedUser.latitude), lng: parseFloat(selectedUser.longitude) }
              : markerPosition
          }
          defaultZoom={15}
          mapId="4c71ad135038af8866806e9f"
          style={{ width: "100%", height: "100%" }}
        >
          {markerPosition && (
            <AdvancedMarker position={markerPosition}>
              <div style={{ position: "relative", textAlign: "center" }}>
                <div style={{
                  width: 38, height: 38, borderRadius: "50%",
                  background: "#991b1b", border: "2.5px solid #fff",
                  display: "flex", alignItems: "center", justifyContent: "center",
                  boxShadow: "0 4px 16px rgba(0,0,0,0.6)",
                }}>
                  <svg width="16" height="16" fill="white" viewBox="0 0 24 24">
                    <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5z"/>
                  </svg>
                </div>
                <div style={{
                  position: "absolute", top: 42, left: "50%", transform: "translateX(-50%)",
                  whiteSpace: "nowrap", fontSize: 10, fontWeight: 700, color: "#fff",
                  background: "rgba(7,8,10,0.92)", padding: "2px 7px", borderRadius: 4,
                  border: `1px solid ${C.border}`,
                }}>
                  Stadium
                </div>
              </div>
            </AdvancedMarker>
          )}

          {selectedUser && (
            <AdvancedMarker
              key={`${selectedUser.userid}-${selectedUser.latitude}-${selectedUser.longitude}`}
              position={{ lat: parseFloat(selectedUser.latitude), lng: parseFloat(selectedUser.longitude) }}
            >
              <div style={{ position: "relative" }}>
                <div style={{
                  width: 38, height: 38, borderRadius: "50%",
                  background: "#1d4ed8", border: "2.5px solid #fff",
                  display: "flex", alignItems: "center", justifyContent: "center",
                  fontSize: 12, fontWeight: 800, color: "#fff",
                  boxShadow: "0 4px 16px rgba(0,0,0,0.6)", overflow: "hidden",
                }}>
                  {userDetails?.personal_info?.profile_image
                    ? <img src={`http://localhost:3000/${userDetails.personal_info.profile_image}`} style={{ width: "100%", height: "100%", objectFit: "cover" }} alt="" />
                    : initials(userDetails?.personal_info?.full_name ?? "")
                  }
                </div>
                <span style={{
                  position: "absolute", top: -1, right: -1, width: 11, height: 11,
                  borderRadius: "50%", background: C.green, border: `2px solid ${C.page}`,
                  display: "block",
                }} />
              </div>
            </AdvancedMarker>
          )}

          {routePath.length > 0 && (
            <Polyline path={routePath} options={{ strokeColor: "#38bdf8", strokeWeight: 4, strokeOpacity: 0.9 }} />
          )}
        </GoogleMap>

        {/* map legend */}
        <div style={{
          position: "absolute", bottom: 20, left: 16,
          background: "rgba(7,8,10,0.93)", border: `1px solid ${C.border}`,
          borderRadius: 10, padding: "10px 14px",
          display: "flex", flexDirection: "column", gap: 8,
        }}>
          {[
            { color: "#ef4444", label: "Stadium" },
            { color: "#3b82f6", label: "Player" },
            ...(routePath.length > 0 ? [{ color: C.blue, label: "Route", line: true }] : []),
          ].map(({ color, label, line }) => (
            <div key={label} style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 11, color: C.textSecondary }}>
              {line
                ? <div style={{ width: 18, height: 2, background: color, borderRadius: 1 }} />
                : <div style={{ width: 9, height: 9, borderRadius: "50%", background: color }} />}
              {label}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ─── Main ─────────────────────────────────────────────────────────────────────
function UsersPage() {
  const user = useSelector(getUserDetails);

  const [markerPosition, setMarkerPosition] = useState(null);
  const [selectedId, setSelectedId] = useState(null);
  const [showMap, setShowMap] = useState(false);
  const [routePath, setRoutePath] = useState([]);
  const [search, setSearch] = useState("");
  const [searchFocus, setSearchFocus] = useState(false);

  const { data: stadium } = useGetAdminStadiumQuery(user.userid);
  const { data: usersStadiumDetails } = useGetUsersDetailsStadiumQuery(stadium?.id, { skip: !stadium?.id });
  const { data: bookingsData } = useGetUsersBookingsQuery(stadium?.id, { skip: !stadium?.id });
  const { data: dbLocations } = useGetUsersLocationQuery(undefined, { pollingInterval: 4000 });
const [socketLocations, setSocketLocations] = useState([]);        // ← was usersLocations

  useEffect(() => {
    if (!stadium) return;
    setMarkerPosition({ lat: parseFloat(stadium.latitude), lng: parseFloat(stadium.longitude) });
  }, [stadium]);

 useEffect(() => {
  const handle = (locs) => setSocketLocations(locs || []);
  socket.on("sendUsersLocationData", handle);
  return () => socket.off("sendUsersLocationData", handle);
}, []);
 const usersLocations = useMemo(() => {
  const socketMap = new Map(socketLocations.map((u) => [u.userid, u]));

  // Start from socket data (live / highest priority)
  const merged = new Map(socketMap);

  // For every booked user NOT currently on the socket, fall back to last DB row
  if (bookingsData?.data && dbLocations?.data) {
    const bookedIds = new Set(bookingsData.data.map((u) => u.user_id));
    dbLocations.data.forEach((u) => {
      if (bookedIds.has(u.userid) && !socketMap.has(u.userid)) {
        merged.set(u.userid, u);           // offline → DB last-known position
      }
    });
  }

  return Array.from(merged.values());
}, [socketLocations, dbLocations, bookingsData]);


  useEffect(() => {
    if (!selectedId || !markerPosition || !window.google) return;
    const sel = usersLocations.find((u) => u.userid === selectedId);
    if (!sel) return;
    new google.maps.DirectionsService().route(
      {
        origin: { lat: parseFloat(sel.latitude), lng: parseFloat(sel.longitude) },
        destination: markerPosition,
        travelMode: google.maps.TravelMode.DRIVING,
      },
      (result, status) => {
        if (status === "OK")
          setRoutePath(result.routes[0].overview_path.map((p) => ({ lat: p.lat(), lng: p.lng() })));
      }
    );
  }, [selectedId, usersLocations, markerPosition]);

  const selectedUser = usersLocations.find((u) => u.userid === selectedId);
  const selectedUserDetails = usersStadiumDetails?.data?.find((u) => u.user_id === selectedId);
  const liveIds = useMemo(
  () => new Set(socketLocations.map((u) => u.userid)),
  [socketLocations]
);
  const filteredUsers = useMemo(() => {
    const all = usersStadiumDetails?.data || [];
    if (!search.trim()) return all;
    const q = search.toLowerCase();
    return all.filter(
      (u) =>
        u.personal_info.full_name.toLowerCase().includes(q) ||
        u.personal_info.email.toLowerCase().includes(q) ||
        String(u.user_id).includes(q)
    );
  }, [usersStadiumDetails, search]);

  const liveCount = useMemo(
    () => (usersStadiumDetails?.data || []).filter((u) => liveIds.has(u.user_id)).length,
    [usersStadiumDetails, liveIds]
  );

  if (showMap) {
    return (
      <MapView
        selectedUser={selectedUser}
        markerPosition={markerPosition}
        routePath={routePath}
        userDetails={selectedUserDetails}
        onBack={() => { setShowMap(false); setSelectedId(null); setRoutePath([]); }}
      />
    );
  }

  return (
    <div style={{ minHeight: "100vh", background: C.page, color: C.textPrimary }}>

      {/* ── sticky topbar ── */}
      <div style={{
        background: C.surface, borderBottom: `1px solid ${C.border}`,
        position: "sticky", top: 0, zIndex: 20,
        padding: "12px 20px", display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap",
      }}>
        {/* logo mark */}
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <div style={{
            width: 28, height: 28, borderRadius: 7, background: C.raised,
            border: `1px solid ${C.border}`,
            display: "flex", alignItems: "center", justifyContent: "center",
          }}>
            <svg width="14" height="14" fill="none" stroke={C.blue} strokeWidth="2" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z"/>
            </svg>
          </div>
          <div>
            <div style={{ fontSize: 14, fontWeight: 800, color: C.textPrimary, lineHeight: 1.1 }}>Player Tracker</div>
            <div style={{ fontSize: 10, color: C.textTertiary, marginTop: 1 }}>
              {stadium?.name ?? "Stadium"} · live monitoring
            </div>
          </div>
        </div>

        {/* live indicator */}
        <div style={{ display: "flex", alignItems: "center", gap: 5, background: "rgba(34,197,94,0.07)", border: "1px solid rgba(34,197,94,0.15)", borderRadius: 6, padding: "4px 8px" }}>
          <LiveDot live={true} size={6} />
          <span style={{ fontSize: 10, color: C.green, fontWeight: 700 }}>Real-time</span>
        </div>

        {/* kpis */}
        <div style={{ marginLeft: "auto", display: "flex" }}>
          <KpiChip label="Players" value={usersStadiumDetails?.data?.length ?? 0} color={C.textPrimary} first />
          <KpiChip label="Live" value={liveCount} color={C.green} />
          <KpiChip label="Today" value={stadium?.bookingstoday ?? 0} color={C.blue} />
          <KpiChip label="Revenue" value={`$${stadium?.revenue ?? "0"}`} color={C.purple} last />
        </div>
      </div>

      {/* ── body ── */}
      <div style={{ maxWidth: 1400, margin: "0 auto", padding: "18px 20px" }}>

        {/* toolbar */}
        <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 16 }}>
          <div style={{ position: "relative", flex: 1, maxWidth: 320 }}>
            <svg width="13" height="13" fill="none" stroke={C.textTertiary} strokeWidth="2" viewBox="0 0 24 24"
              style={{ position: "absolute", left: 11, top: "50%", transform: "translateY(-50%)", pointerEvents: "none" }}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"/>
            </svg>
            <input
              type="text"
              placeholder="Search by name, email, ID…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onFocus={() => setSearchFocus(true)}
              onBlur={() => setSearchFocus(false)}
              style={{
                width: "100%", background: C.raised,
                border: `1px solid ${searchFocus ? C.blue : C.border}`,
                borderRadius: 8, padding: "8px 12px 8px 32px",
                fontSize: 12, color: C.textPrimary, outline: "none",
                transition: "border-color 0.15s", boxSizing: "border-box",
              }}
            />
          </div>

          <div style={{ marginLeft: "auto", display: "flex", alignItems: "center", gap: 6, fontSize: 11, color: C.textTertiary }}>
            <span style={{ color: C.textSecondary, fontWeight: 600 }}>{filteredUsers.length}</span>
            <span>of</span>
            <span style={{ color: C.textSecondary, fontWeight: 600 }}>{usersStadiumDetails?.data?.length ?? 0}</span>
            <span>players</span>
          </div>
        </div>

        {/* section label */}
        <div style={{ fontSize: 10, textTransform: "uppercase", letterSpacing: "0.1em", color: C.textTertiary, fontWeight: 700, marginBottom: 12 }}>
          Active players ({filteredUsers.length})
        </div>

        {/* grid */}
        {filteredUsers.length === 0 ? (
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", padding: "80px 0", color: C.textTertiary, gap: 10 }}>
            <svg width="40" height="40" fill="none" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z"/>
            </svg>
            <span style={{ fontSize: 13 }}>No players match your search</span>
          </div>
        ) : (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(270px,1fr))", gap: 10 }}>
            {filteredUsers.map((u) => {
              const loc = usersLocations.find((l) => l.userid === u.user_id);
              console.log(loc)
              return (
                <UserCard
                  key={u.user_id}
                  user={u}
                  location={loc}
                  isLive={liveIds.has(u.user_id)}
                  onTrack={(id) => { setSelectedId(id); setShowMap(true); }}
                />
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

export default UsersPage;