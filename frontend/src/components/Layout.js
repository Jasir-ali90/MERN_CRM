import { useEffect } from "react";
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { logout } from "../store/authSlice";
import { fetchNotifications } from "../store/notificationsSlice";
import Toasts from "./Toasts";
import GlobalSearch from "./GlobalSearch";
import {
  LayoutDashboard, Users, Building2, UserRound, KanbanSquare,
  CalendarClock, BarChart3, Bell, UserCircle, LogOut, Menu, X,
} from "lucide-react";
import { useState } from "react";

export default function Layout() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { user } = useSelector((s) => s.auth);
  const { unreadCount } = useSelector((s) => s.notifications);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => {
    dispatch(fetchNotifications());
    // Poll notifications every 30s
    const interval = setInterval(() => dispatch(fetchNotifications()), 30000);
    return () => clearInterval(interval);
  }, [dispatch]);

  const handleLogout = () => {
    dispatch(logout());
    navigate("/login");
  };

  const nav = [
    { to: "/", label: "Dashboard", icon: LayoutDashboard, end: true },
    { to: "/leads", label: "Leads", icon: UserRound },
    { to: "/pipeline", label: "Pipeline", icon: KanbanSquare },
    { to: "/contacts", label: "Contacts", icon: Users },
    { to: "/companies", label: "Companies", icon: Building2 },
    { to: "/activities", label: "Follow-ups", icon: CalendarClock },
    { to: "/reports", label: "Reports", icon: BarChart3, roles: ["Admin", "Sales Manager"] },
    { to: "/users", label: "Team", icon: Users, roles: ["Admin", "Sales Manager"] },
  ];

  return (
    <div className="layout">
      <aside className={`sidebar ${sidebarOpen ? "open" : ""}`}>
        <div className="sidebar-brand">
          <span className="brand-dot" /> CRM Suite
        </div>
        <nav className="sidebar-nav">
          {nav
            .filter((item) => !item.roles || item.roles.includes(user?.role))
            .map(({ to, label, icon: Icon, end }) => (
              <NavLink
                key={to}
                to={to}
                end={end}
                className={({ isActive }) =>
                  `nav-item ${isActive ? "active" : ""}`
                }
                onClick={() => setSidebarOpen(false)}
              >
                <Icon size={18} />
                <span>{label}</span>
              </NavLink>
            ))}
        </nav>
        <div className="sidebar-footer">
          <NavLink to="/profile" className="nav-item" onClick={() => setSidebarOpen(false)}>
            <UserCircle size={18} />
            <span>{user?.name}</span>
          </NavLink>
          <button className="nav-item logout-btn" onClick={handleLogout}>
            <LogOut size={18} />
            <span>Logout</span>
          </button>
        </div>
      </aside>

      {sidebarOpen && (
        <div className="sidebar-backdrop" onClick={() => setSidebarOpen(false)} />
      )}

      <div className="main-area">
        <header className="topbar">
          <button className="menu-btn" onClick={() => setSidebarOpen(!sidebarOpen)}>
            {sidebarOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
          <GlobalSearch />
          <NavLink to="/notifications" className="bell" aria-label="Notifications">
            <Bell size={20} />
            {unreadCount > 0 && <span className="bell-badge">{unreadCount}</span>}
          </NavLink>
        </header>
        <main className="page">
          <Outlet />
        </main>
      </div>
      <Toasts />
    </div>
  );
}
