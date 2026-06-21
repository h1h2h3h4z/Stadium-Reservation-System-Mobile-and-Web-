import React, { useState, useMemo } from "react";
import { getNotifications } from "@/services/notifications/NotificationsSelector";
import { useSelector } from "react-redux";
import {
  useMarkNotificationAsReadMutation,
  useMarkTypeAsReadMutation,
} from "../auth/authApi";
import { getUserDetails } from "../auth/authSelectors";
import { useNavigate } from "react-router-dom";
// ─── design tokens ────────────────────────────────────────────────────────────
const C = {
  page: "#07080a",
  surface: "#0d0e12",
  raised: "#111318",
  card: "#12141a",
  border: "#1a1d26",
  borderHover: "#252836",
  muted: "#2d3245",
  textPrimary: "#f1f5f9",
  textSecondary: "#64748b",
  textTertiary: "#2d3245",
  blue: "#3b82f6",
  blueBg: "rgba(59,130,246,0.08)",
  blueBorder: "rgba(59,130,246,0.18)",
  green: "#22c55e",
  greenBg: "rgba(34,197,94,0.08)",
  greenBorder: "rgba(34,197,94,0.18)",
  amber: "#f59e0b",
  amberBg: "rgba(245,158,11,0.08)",
  amberBorder: "rgba(245,158,11,0.18)",
  purple: "#a78bfa",
  purpleBg: "rgba(167,139,250,0.08)",
  purpleBorder: "rgba(167,139,250,0.18)",
  red: "#ef4444",
  redBg: "rgba(239,68,68,0.08)",
  redBorder: "rgba(239,68,68,0.18)",
  cyan: "#22d3ee",
  cyanBg: "rgba(34,211,238,0.08)",
  cyanBorder: "rgba(34,211,238,0.18)",
};

// ─── type config ──────────────────────────────────────────────────────────────
const TYPE_CONFIG = {
  bookings: {
    label: "Booking",
    color: C.blue,
    bg: C.blueBg,
    border: C.blueBorder,
    icon: (
      <svg
        width="14"
        height="14"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        viewBox="0 0 24 24"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"
        />
      </svg>
    ),
  },
  payment: {
    label: "Payment",
    color: C.green,
    bg: C.greenBg,
    border: C.greenBorder,
    icon: (
      <svg
        width="14"
        height="14"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        viewBox="0 0 24 24"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M17 9V7a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-6a2 2 0 00-2-2H9a2 2 0 00-2 2v6a2 2 0 002 2zm7-5a2 2 0 11-4 0 2 2 0 014 0z"
        />
      </svg>
    ),
  },
  review: {
    label: "Review",
    color: C.amber,
    bg: C.amberBg,
    border: C.amberBorder,
    icon: (
      <svg
        width="14"
        height="14"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        viewBox="0 0 24 24"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.519 4.674a1 1 0 00.95.69h4.915c.969 0 1.371 1.24.588 1.81l-3.976 2.888a1 1 0 00-.363 1.118l1.518 4.674c.3.922-.755 1.688-1.538 1.118l-3.976-2.888a1 1 0 00-1.176 0l-3.976 2.888c-.783.57-1.838-.197-1.538-1.118l1.518-4.674a1 1 0 00-.363-1.118l-3.976-2.888c-.784-.57-.38-1.81.588-1.81h4.914a1 1 0 00.951-.69l1.519-4.674z"
        />
      </svg>
    ),
  },
  system: {
    label: "System",
    color: C.purple,
    bg: C.purpleBg,
    border: C.purpleBorder,
    icon: (
      <svg
        width="14"
        height="14"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        viewBox="0 0 24 24"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"
        />
      </svg>
    ),
  },
};

const FILTERS = ["all", "bookings", "payment", "review", "system"];

// ─── helpers ──────────────────────────────────────────────────────────────────
function timeAgo(dateStr) {
  const diff = Math.floor((Date.now() - new Date(dateStr)) / 1000);
  if (diff < 60) return `${diff}s ago`;
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  return `${Math.floor(diff / 86400)}d ago`;
}

function formatDate(dateStr) {
  return new Date(dateStr).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function groupByDate(notifications) {
  const groups = {};
  notifications.forEach((n) => {
    const key = formatDate(n.created_at);
    if (!groups[key]) groups[key] = [];
    groups[key].push(n);
  });
  return groups;
}

function initials(name = "") {
  return (
    name
      .split(" ")
      .slice(0, 2)
      .map((w) => w[0]?.toUpperCase())
      .join("") || "?"
  );
}

// ─── Avatar ───────────────────────────────────────────────────────────────────
function Avatar({ name, profileImage, color, bg, border }) {
  return (
    <div
      style={{
        width: 38,
        height: 38,
        borderRadius: "50%",
        background: bg,
        border: `1px solid ${border}`,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        fontSize: 12,
        fontWeight: 800,
        color,
        flexShrink: 0,
      }}
    >
      {profileImage ? (
        <img
          src={`http://localhost:3000/${profileImage}`}
          style={{
            width: "100%",
            height: "100%",
            objectFit: "cover",
            borderRadius: "50%",
          }}
          alt=""
        />
      ) : (
        initials(name)
      )}
    </div>
  );
}

// ─── TypeBadge ────────────────────────────────────────────────────────────────
function TypeBadge({ type }) {
  const cfg = TYPE_CONFIG[type] ?? TYPE_CONFIG.system;
  return (
    <span
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 4,
        fontSize: 10,
        fontWeight: 700,
        padding: "2px 7px",
        borderRadius: 5,
        background: cfg.bg,
        border: `1px solid ${cfg.border}`,
        color: cfg.color,
        textTransform: "uppercase",
        letterSpacing: "0.07em",
        flexShrink: 0,
      }}
    >
      <span style={{ color: cfg.color }}>{cfg.icon}</span>
      {cfg.label}
    </span>
  );
}

// ─── UnreadDot ────────────────────────────────────────────────────────────────
function UnreadDot() {
  return (
    <span
      style={{
        width: 7,
        height: 7,
        borderRadius: "50%",
        background: C.blue,
        flexShrink: 0,
        boxShadow: `0 0 0 2px ${C.blueBg}`,
        display: "inline-block",
      }}
    />
  );
}

// ─── NotificationItem ─────────────────────────────────────────────────────────
function NotificationItem({ n, onMarkRead }) {
  const [hov, setHov] = useState(false);
  const cfg = TYPE_CONFIG[n.type] ?? TYPE_CONFIG.system;
  const navigate = useNavigate();

  const [markNotificationAsRead] = useMarkNotificationAsReadMutation();
  const handleclickNotification = async () => {
    try {
      await markNotificationAsRead(n.id);
      switch (n.type) {
        case "bookings":
          navigate("/dashboard/bookings");
          break;
        case "review":
          navigate("/dashboard/reviews");
          break;
        case "payment":
          navigate("/dashboard/reservations");
          break;
        default:
          break;
      }
    } catch (error) {}
  };
  return (
    <div
      onClick={handleclickNotification}
      onMouseEnter={() => setHov(true)}
      onMouseLeave={() => setHov(false)}
      style={{
        display: "flex",
        alignItems: "flex-start",
        gap: 12,
        padding: "13px 16px",
        background: n.is_read ? "transparent" : `${cfg.bg}`,
        borderBottom: `1px solid ${C.border}`,
        transition: "background 0.15s",
        cursor: "pointer",
        position: "relative",
      }}
    >
      {/* left accent for unread */}
      {!n.is_read && (
        <div
          style={{
            position: "absolute",
            left: 0,
            top: 0,
            bottom: 0,
            width: 3,
            background: cfg.color,
            borderRadius: "0 2px 2px 0",
          }}
        />
      )}

      <Avatar
        name={n.name}
        profileImage={n.profile_image}
        color={cfg.color}
        bg={cfg.bg}
        border={cfg.border}
      />

      <div style={{ flex: 1, minWidth: 0 }}>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 8,
            marginBottom: 4,
            flexWrap: "wrap",
          }}
        >
          <span
            style={{
              fontSize: 13,
              fontWeight: 700,
              color: C.textPrimary,
              lineHeight: 1.2,
            }}
          >
            {n.title}
          </span>
          <TypeBadge type={n.type} />
          {!n.is_read && <UnreadDot />}
        </div>

        <p
          style={{
            fontSize: 12,
            color: C.textSecondary,
            margin: 0,
            lineHeight: 1.5,
            marginBottom: 6,
          }}
        >
          {n.message}
        </p>

        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <svg
            width="11"
            height="11"
            fill="none"
            stroke={C.textTertiary}
            strokeWidth="2"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
            />
          </svg>
          <span
            style={{
              fontSize: 11,
              color: C.textTertiary,
              fontFamily: "monospace",
            }}
          >
            {timeAgo(n.created_at)}
          </span>
          <span style={{ fontSize: 11, color: C.muted }}>·</span>
          <span style={{ fontSize: 11, color: C.textTertiary }}>
            #{n.related_id}
          </span>
        </div>
      </div>

      {/* mark-read button on hover */}
      {!n.is_read && hov && (
        <button
          onClick={() => onMarkRead(n.id)}
          title="Mark as read"
          style={{
            background: C.raised,
            border: `1px solid ${C.border}`,
            borderRadius: 6,
            padding: "4px 8px",
            display: "flex",
            alignItems: "center",
            gap: 4,
            fontSize: 11,
            color: C.textSecondary,
            cursor: "pointer",
            flexShrink: 0,
            whiteSpace: "nowrap",
          }}
        >
          <svg
            width="11"
            height="11"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M5 13l4 4L19 7"
            />
          </svg>
          Mark read
        </button>
      )}
    </div>
  );
}

// ─── DateGroup ────────────────────────────────────────────────────────────────
function DateGroup({ date, items, onMarkRead }) {
  return (
    <div>
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 10,
          padding: "10px 16px 8px",
          position: "sticky",
          top: 0,
          zIndex: 5,
          background: C.surface,
          borderBottom: `1px solid ${C.border}`,
        }}
      >
        <div
          style={{
            width: 5,
            height: 5,
            borderRadius: "50%",
            background: C.muted,
            flexShrink: 0,
          }}
        />
        <span
          style={{
            fontSize: 11,
            fontWeight: 700,
            color: C.textTertiary,
            textTransform: "uppercase",
            letterSpacing: "0.1em",
          }}
        >
          {date}
        </span>
        <div style={{ flex: 1, height: 1, background: C.border }} />
        <span
          style={{
            fontSize: 10,
            fontWeight: 700,
            padding: "2px 7px",
            borderRadius: 4,
            background: C.raised,
            border: `1px solid ${C.border}`,
            color: C.textTertiary,
          }}
        >
          {items.length}
        </span>
      </div>
      {items.map((n) => (
        <NotificationItem key={n.id} n={n} onMarkRead={onMarkRead} />
      ))}
    </div>
  );
}

// ─── FilterTab ────────────────────────────────────────────────────────────────
function FilterTab({ label, count, active, color, onClick }) {
  return (
    <button
      onClick={onClick}
      style={{
        display: "flex",
        alignItems: "center",
        gap: 5,
        padding: "6px 12px",
        borderRadius: 7,
        border: "none",
        background: active ? (color ? `${color}15` : C.raised) : "transparent",
        color: active ? (color ?? C.textPrimary) : C.textSecondary,
        fontSize: 12,
        fontWeight: active ? 700 : 500,
        cursor: "pointer",
        transition: "all 0.15s",
        outline: active
          ? `1px solid ${color ? `${color}30` : C.border}`
          : "none",
      }}
    >
      {label}
      {count > 0 && (
        <span
          style={{
            fontSize: 10,
            fontWeight: 800,
            padding: "1px 5px",
            borderRadius: 4,
            background: active ? (color ? `${color}25` : C.border) : C.raised,
            color: active ? (color ?? C.textPrimary) : C.textTertiary,
            minWidth: 16,
            textAlign: "center",
          }}
        >
          {count}
        </span>
      )}
    </button>
  );
}

// ─── StatsBar ─────────────────────────────────────────────────────────────────
function StatsBar({ notifications }) {
  const counts = useMemo(() => {
    const c = {
      total: notifications.length,
      unread: 0,
      bookings: 0,
      payment: 0,
      review: 0,
      system: 0,
    };
    notifications.forEach((n) => {
      if (!n.is_read) c.unread++;
      if (c[n.type] !== undefined) c[n.type]++;
    });
    return c;
  }, [notifications]);

  const stats = [
    { label: "Total", value: counts.total, color: C.textPrimary },
    { label: "Unread", value: counts.unread, color: C.blue },
    { label: "Bookings", value: counts.bookings, color: C.blue },
    { label: "Payments", value: counts.payment, color: C.green },
    { label: "Reviews", value: counts.review, color: C.amber },
    { label: "System", value: counts.system, color: C.purple },
  ];

  return (
    <div style={{ display: "flex", gap: 1, overflowX: "auto" }}>
      {stats.map((s, i) => (
        <div
          key={s.label}
          style={{
            flex: 1,
            minWidth: 70,
            background: C.raised,
            border: `1px solid ${C.border}`,
            borderRadius:
              i === 0
                ? "8px 0 0 8px"
                : i === stats.length - 1
                  ? "0 8px 8px 0"
                  : 0,
            borderLeft: i > 0 ? "none" : undefined,
            padding: "8px 14px",
            display: "flex",
            flexDirection: "column",
            gap: 2,
          }}
        >
          <span
            style={{
              fontSize: 9,
              textTransform: "uppercase",
              letterSpacing: "0.1em",
              color: C.textTertiary,
              fontWeight: 700,
            }}
          >
            {s.label}
          </span>
          <span
            style={{
              fontSize: 18,
              fontWeight: 800,
              lineHeight: 1,
              color: s.color,
              fontVariantNumeric: "tabular-nums",
            }}
          >
            {s.value}
          </span>
        </div>
      ))}
    </div>
  );
}

// ─── EmptyState ───────────────────────────────────────────────────────────────
function EmptyState({ filter }) {
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        padding: "60px 20px",
        gap: 12,
      }}
    >
      <div
        style={{
          width: 48,
          height: 48,
          borderRadius: 12,
          background: C.raised,
          border: `1px solid ${C.border}`,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <svg
          width="20"
          height="20"
          fill="none"
          stroke={C.textTertiary}
          strokeWidth="1.5"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9"
          />
        </svg>
      </div>
      <span style={{ fontSize: 13, fontWeight: 600, color: C.textSecondary }}>
        No {filter === "all" ? "" : filter} notifications
      </span>
      <span style={{ fontSize: 11, color: C.textTertiary }}>
        All caught up!
      </span>
    </div>
  );
}

// ─── Main Component ───────────────────────────────────────────────────────────
function Notifications() {
  const rawNotifications = useSelector(getNotifications) ?? [];

  const [filter, setFilter] = useState("all");
  const [localRead, setLocalRead] = useState(new Set());
  const [markTypeAsRead] = useMarkTypeAsReadMutation();
  const [markNotificationAsRead] = useMarkNotificationAsReadMutation();
  const notifications = useMemo(
    () =>
      rawNotifications.map((n) => ({
        ...n,
        is_read: localRead.has(n.id) ? true : n.is_read,
      })),
    [rawNotifications, localRead],
  );

  const filtered = useMemo(() => {
    const sorted = [...notifications].sort(
      (a, b) => new Date(b.created_at) - new Date(a.created_at),
    );
    return filter === "all" ? sorted : sorted.filter((n) => n.type === filter);
  }, [notifications, filter]);

  const typeCounts = useMemo(() => {
    const c = {};
    FILTERS.forEach((f) => {
      c[f] =
        f === "all"
          ? notifications.length
          : notifications.filter((n) => n.type === f).length;
    });
    return c;
  }, [notifications]);
  const user = useSelector(getUserDetails);
  const unreadCount = useMemo(
    () => notifications.filter((n) => !n.is_read).length,
    [notifications],
  );

  const handleMarkRead = async (id) => {
    setLocalRead((prev) => new Set([...prev, id]));
    try {
      await markNotificationAsRead(id);
    } catch (error) {
      console.log(error);
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await markTypeAsRead({ type: filter, user_id: user.userid });
    } catch (error) {
      console.log(error);
    }

    const ids = filtered.filter((n) => !n.is_read).map((n) => n.id);
    setLocalRead((prev) => new Set([...prev, ...ids]));
  };

  const grouped = useMemo(() => groupByDate(filtered), [filtered]);

  return (
    <div
      style={{ minHeight: "100vh", background: C.page, color: C.textPrimary }}
    >
      {/* ── topbar ── */}
      <div
        style={{
          background: C.surface,
          borderBottom: `1px solid ${C.border}`,
          position: "sticky",
          top: 0,
          zIndex: 20,
          padding: "13px 20px",
          display: "flex",
          alignItems: "center",
          gap: 12,
        }}
      >
        <div
          style={{
            width: 30,
            height: 30,
            borderRadius: 8,
            background: C.raised,
            border: `1px solid ${C.border}`,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <svg
            width="15"
            height="15"
            fill="none"
            stroke={C.blue}
            strokeWidth="2"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9"
            />
          </svg>
        </div>

        <div>
          <div
            style={{
              fontSize: 14,
              fontWeight: 800,
              color: C.textPrimary,
              lineHeight: 1.1,
            }}
          >
            Notifications
          </div>
          <div style={{ fontSize: 10, color: C.textTertiary, marginTop: 1 }}>
            Activity feed
          </div>
        </div>

        {unreadCount > 0 && (
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 5,
              background: C.blueBg,
              border: `1px solid ${C.blueBorder}`,
              borderRadius: 6,
              padding: "4px 10px",
            }}
          >
            <span
              style={{
                width: 6,
                height: 6,
                borderRadius: "50%",
                background: C.blue,
                display: "inline-block",
              }}
            />
            <span style={{ fontSize: 11, color: C.blue, fontWeight: 700 }}>
              {unreadCount} unread
            </span>
          </div>
        )}

        <div
          style={{
            marginLeft: "auto",
            display: "flex",
            alignItems: "center",
            gap: 8,
          }}
        >
          {unreadCount > 0 && (
            <button
              onClick={handleMarkAllRead}
              style={{
                background: C.raised,
                border: `1px solid ${C.border}`,
                borderRadius: 7,
                padding: "6px 12px",
                display: "flex",
                alignItems: "center",
                gap: 5,
                fontSize: 11,
                fontWeight: 600,
                color: C.textSecondary,
                cursor: "pointer",
              }}
            >
              <svg
                width="12"
                height="12"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
                />
              </svg>
              Mark all read
            </button>
          )}
        </div>
      </div>

      <div style={{ maxWidth: 900, margin: "0 auto", padding: "16px 20px" }}>
        {/* stats bar */}
        <div style={{ marginBottom: 16 }}>
          <StatsBar notifications={notifications} />
        </div>

        {/* filter tabs */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 4,
            flexWrap: "wrap",
            background: C.surface,
            border: `1px solid ${C.border}`,
            borderRadius: 10,
            padding: "6px 8px",
            marginBottom: 16,
          }}
        >
          {FILTERS.map((f) => {
            const cfg = TYPE_CONFIG[f];
            return (
              <FilterTab
                key={f}
                label={f.charAt(0).toUpperCase() + f.slice(1)}
                count={typeCounts[f] ?? 0}
                active={filter === f}
                color={cfg?.color}
                onClick={() => setFilter(f)}
              />
            );
          })}
        </div>

        {/* notification list */}
        <div
          style={{
            background: C.surface,
            border: `1px solid ${C.border}`,
            borderRadius: 12,
            overflow: "hidden",
          }}
        >
          {filtered.length === 0 ? (
            <EmptyState filter={filter} />
          ) : (
            Object.entries(grouped).map(([date, items]) => (
              <DateGroup
                key={date}
                date={date}
                items={items}
                onMarkRead={handleMarkRead}
              />
            ))
          )}
        </div>

        {filtered.length > 0 && (
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              padding: "12px 0",
              gap: 6,
            }}
          >
            <span style={{ fontSize: 11, color: C.textTertiary }}>
              Showing {filtered.length} notification
              {filtered.length !== 1 ? "s" : ""}
            </span>
          </div>
        )}
      </div>
    </div>
  );
}

export default Notifications;
