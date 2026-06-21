import { useState, useEffect } from "react";
import {
  useNavigate,
  NavLink,
  Outlet,
  useLocation,
} from "react-router-dom";

import { useDispatch, useSelector } from "react-redux";

import { motion, AnimatePresence } from "framer-motion";

import {
  LayoutDashboard,
  Building2,
  CalendarCheck,
  Ticket,
  Users,
  Bell,
  CreditCard,
  BarChart2,
  Settings,
  User,
  LogOut,
  ChevronLeft,
  ChevronRight,
  Menu,
  X,
  Star,
  ShieldCheck,
} from "lucide-react";

import { logout as logoutAction } from "../auth/authSlice";
import { useLogoutApiMutation } from "../auth/authApi";

import { getUnreadNotifications } from "@/services/notifications/NotificationsSelector";
import { getUserDetails } from "../auth/authSelectors";

/* ───────────────── MENU CONFIG ───────────────── */

/* ADMIN */
const ADMIN_MENU = [
  { path: ".", label: "Dashboard", icon: LayoutDashboard },
  { path: "stadium", label: "Stadium", icon: Building2 },
  { path: "reservations", label: "Reservations", icon: CalendarCheck },
  { path: "bookings", label: "Bookings", icon: Ticket },
  { path: "customers", label: "Customers", icon: Users },
  { path: "notifications", label: "Notifications", icon: Bell },
  { path: "payments", label: "Payments", icon: CreditCard },
  { path: "reviews", label: "Reviews", icon: Star },
  { path: "reports", label: "Reports", icon: BarChart2 },
];

/* SUPER ADMIN */
const SUPER_ADMIN_MENU = [
  { path: "superadmindashboard", label: "Dashboard", icon: LayoutDashboard },
  { path: "admins", label: "Admins", icon: ShieldCheck },
  { path: "superadminstadiums", label: "All Stadiums", icon: Building2 },
  { path: "superadminreservations", label: "Reservations", icon: CalendarCheck },
  { path: "superadminbookings", label: "Bookings", icon: Ticket },
  { path: "notifications", label: "Notifications", icon: Bell },
  { path: "superadminreports", label: "Reports", icon: BarChart2 },
  { path: "superadminsettings", label: "Settings", icon: Settings },
];

/* ───────────────── COLORS ───────────────── */

const C = {
  bg: "#070a0f",
  sidebar: "#0b0f17",
  border: "rgba(255,255,255,0.06)",
  green: "#16c75a",
  greenDim: "rgba(22,199,90,0.12)",
  text: "#dde8f5",
  muted: "#3d5166",
  font: "'Geist Variable', sans-serif",
};

const SIDEBAR_W = 240;
const SIDEBAR_SM = 68;

/* ───────────────── NAV ITEM ───────────────── */

function NavItem({ item, collapsed, index, onClick }) {
  const Icon = item.icon;

  const unreadNotifications = useSelector(getUnreadNotifications);

  return (
    <motion.div
      initial={{ opacity: 0, x: -14 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{
        delay: 0.05 + index * 0.04,
        duration: 0.35,
      }}
    >
      <NavLink
        to={item.path}
        end={item.path === "."}
        onClick={onClick}
        style={({ isActive }) => ({
          display: "flex",
          alignItems: "center",
          gap: collapsed ? 0 : 11,
          padding: collapsed ? "11px 0" : "10px 14px",
          justifyContent: collapsed ? "center" : "flex-start",
          borderRadius: 10,
          marginBottom: 3,
          textDecoration: "none",
          position: "relative",
          color: isActive ? C.green : C.muted,
          background: isActive ? C.greenDim : "transparent",
          border: `1px solid ${
            isActive ? "rgba(22,199,90,0.18)" : "transparent"
          }`,
          fontSize: 13,
          fontFamily: C.font,
        })}
      >
        {({ isActive }) => (
          <>
            {isActive && (
              <motion.div
                layoutId="activeBar"
                style={{
                  position: "absolute",
                  left: -1,
                  top: "20%",
                  bottom: "20%",
                  width: 3,
                  borderRadius: 8,
                  background: "linear-gradient(180deg, #16c75a, #0ea5e9)",
                }}
              />
            )}

            <Icon size={17} />

            <AnimatePresence initial={false}>
              {!collapsed && (
                <motion.span
                  initial={{ opacity: 0, width: 0 }}
                  animate={{ opacity: 1, width: "auto" }}
                  exit={{ opacity: 0, width: 0 }}
                  style={{
                    overflow: "hidden",
                    whiteSpace: "nowrap",
                  }}
                >
                  {item.label}
                </motion.span>
              )}
            </AnimatePresence>

            {item.path === "notifications" && !collapsed && (
              <span
                style={{
                  marginLeft: "auto",
                  background: C.green,
                  color: "#021a0a",
                  fontSize: 10,
                  fontWeight: 700,
                  borderRadius: 20,
                  padding: "1px 6px",
                }}
              >
                {unreadNotifications}
              </span>
            )}
          </>
        )}
      </NavLink>
    </motion.div>
  );
}

/* ───────────────── SIDEBAR ───────────────── */

function Sidebar({
  menu,
  collapsed,
  setCollapsed,
  onMobileClose,
  isMobile,
}) {
  const dispatch = useDispatch();

  const navigate = useNavigate();

  const [logoutApi, { isLoading }] = useLogoutApiMutation();

  const handleLogout = async () => {
    try {
      await logoutApi();
    } catch (_) {}

    dispatch(logoutAction());

    navigate("/login", { replace: true });
  };

  return (
    <motion.aside
      animate={{
        width: collapsed ? SIDEBAR_SM : SIDEBAR_W,
      }}
      style={{
        height: "100vh",
        background: C.sidebar,
        borderRight: `1px solid ${C.border}`,
        display: "flex",
        flexDirection: "column",
        overflow: "hidden",
      }}
    >
      {/* LOGO */}
      <div
        style={{
          padding: 20,
          borderBottom: `1px solid ${C.border}`,
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
        }}
      >
        {!collapsed && (
          <div>
            <h2 style={{ color: C.text }}>StadiumRes</h2>
            <p style={{ color: C.muted, fontSize: 12 }}>
              Admin Panel
            </p>
          </div>
        )}

        {!isMobile && (
          <button
            onClick={() => setCollapsed(!collapsed)}
            style={{
              background: "transparent",
              border: "none",
              color: C.text,
              cursor: "pointer",
            }}
          >
            {collapsed ? (
              <ChevronRight size={18} />
            ) : (
              <ChevronLeft size={18} />
            )}
          </button>
        )}

        {isMobile && (
          <button
            onClick={onMobileClose}
            style={{
              background: "transparent",
              border: "none",
              color: C.text,
            }}
          >
            <X />
          </button>
        )}
      </div>

      {/* NAVIGATION */}
      <nav
        style={{
          flex: 1,
          overflowY: "auto",
          padding: collapsed ? "12px 8px" : "12px",
        }}
      >
        {menu.map((item, i) => (
          <NavItem
            key={item.path}
            item={item}
            collapsed={collapsed}
            index={i}
            onClick={isMobile ? onMobileClose : undefined}
          />
        ))}
      </nav>

      {/* LOGOUT */}
      <div
        style={{
          padding: 12,
          borderTop: `1px solid ${C.border}`,
        }}
      >
        <button
          onClick={handleLogout}
          disabled={isLoading}
          style={{
            width: "100%",
            padding: "12px",
            borderRadius: 10,
            border: "none",
            background: "rgba(239,68,68,0.1)",
            color: "#ef4444",
            cursor: "pointer",
            display: "flex",
            alignItems: "center",
            justifyContent: collapsed ? "center" : "flex-start",
            gap: 10,
          }}
        >
          <LogOut size={16} />

          {!collapsed && (
            <span>
              {isLoading ? "Signing out..." : "Sign out"}
            </span>
          )}
        </button>
      </div>
    </motion.aside>
  );
}

/* ───────────────── HEADER ───────────────── */

function Header({ menu, onMenuClick }) {
  const location = useLocation();

  const segments = location.pathname.split("/").filter(Boolean);

  const current = segments[segments.length - 1];

  const pageLabel =
    menu.find((m) => m.path === current)?.label ??
    "Dashboard";

  return (
    <header
      style={{
        height: 58,
        borderBottom: `1px solid ${C.border}`,
        display: "flex",
        alignItems: "center",
        padding: "0 24px",
        background: "rgba(7,10,15,0.8)",
      }}
    >
      <button
        onClick={onMenuClick}
        className="mobile-btn"
        style={{
          display: "none",
          background: "transparent",
          border: "none",
          color: C.text,
          marginRight: 12,
        }}
      >
        <Menu />
      </button>

      <div style={{ flex: 1 }}>
        <h3 style={{ color: C.text }}>
          {pageLabel}
        </h3>
      </div>

      <div
        style={{
          width: 36,
          height: 36,
          borderRadius: 8,
          background: C.greenDim,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <User size={16} color={C.green} />
      </div>
    </header>
  );
}

/* ───────────────── MAIN PAGE ───────────────── */

function DashboardPage() {
  const [collapsed, setCollapsed] = useState(false);

  const [mobileOpen, setMobileOpen] = useState(false);

  const user = useSelector(getUserDetails);

  /* ROLE CHECK */
  const menu =
    user?.role === "superadmin"
      ? SUPER_ADMIN_MENU
      : ADMIN_MENU;

  useEffect(() => {
    const onResize = () => {
      if (window.innerWidth >= 768) {
        setMobileOpen(false);
      }
    };

    window.addEventListener("resize", onResize);

    return () =>
      window.removeEventListener("resize", onResize);
  }, []);

  return (
    <>
      <style>{`
        *{
          box-sizing:border-box;
          margin:0;
          padding:0;
        }

        body{
          background:${C.bg};
        }

        @media(max-width:768px){
          .desktop-sidebar{
            display:none;
          }

          .mobile-btn{
            display:flex !important;
          }
        }
      `}</style>

      <div
        style={{
          display: "flex",
          height: "100vh",
          background: C.bg,
        }}
      >
        {/* DESKTOP SIDEBAR */}
        <div className="desktop-sidebar">
          <Sidebar
            menu={menu}
            collapsed={collapsed}
            setCollapsed={setCollapsed}
          />
        </div>

        {/* MOBILE SIDEBAR */}
        <AnimatePresence>
          {mobileOpen && (
            <>
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setMobileOpen(false)}
                style={{
                  position: "fixed",
                  inset: 0,
                  background: "rgba(0,0,0,0.5)",
                  zIndex: 40,
                }}
              />

              <motion.div
                initial={{ x: -300 }}
                animate={{ x: 0 }}
                exit={{ x: -300 }}
                style={{
                  position: "fixed",
                  left: 0,
                  top: 0,
                  zIndex: 50,
                }}
              >
                <Sidebar
                  menu={menu}
                  collapsed={false}
                  setCollapsed={() => {}}
                  isMobile
                  onMobileClose={() => setMobileOpen(false)}
                />
              </motion.div>
            </>
          )}
        </AnimatePresence>

        {/* MAIN */}
        <div
          style={{
            flex: 1,
            display: "flex",
            flexDirection: "column",
            overflow: "hidden",
          }}
        >
          <Header
            menu={menu}
            onMenuClick={() => setMobileOpen(true)}
          />

          <main
            style={{
              flex: 1,
              overflowY: "auto",
              padding: 24,
            }}
          >
            <Outlet />
          </main>
        </div>
      </div>
    </>
  );
}

export default DashboardPage;