import { useState } from "react";
import { Navigate, Outlet, NavLink, Link, useNavigate } from "react-router-dom";
import {
  LayoutDashboard,
  Building2,
  PlusCircle,
  MessageSquareText,
  UserCog,
  LogOut,
  ExternalLink,
  Menu,
  X,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import "./AdminLayout.css";

function AdminLayout() {
  const { admin, loading, isAuthenticated, logout } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  if (loading) {
    return (
      <div className="admin-loading-screen">
        <div className="admin-spinner" />
        <p>Verifying administrator session...</p>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/admin/login" replace />;
  }

  const handleLogout = async () => {
    await logout();
    showToast("Signed out of Admin Panel.", "info");
    navigate("/admin/login", { replace: true });
  };

  const navItems = [
    { to: "/admin/dashboard", label: "Dashboard", icon: LayoutDashboard },
    { to: "/admin/properties", label: "Properties", icon: Building2, end: true },
    { to: "/admin/properties/add", label: "Add Property", icon: PlusCircle },
    { to: "/admin/enquiries", label: "Enquiries", icon: MessageSquareText },
    { to: "/admin/profile", label: "Profile & Security", icon: UserCog },
  ];

  return (
    <div className="admin-shell">
      {sidebarOpen && (
        <div
          className="admin-sidebar-backdrop"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <aside className={`admin-sidebar ${sidebarOpen ? "open" : ""}`}>
        <div className="admin-sidebar-header">
          <Link to="/admin/dashboard" className="admin-brand">
            <img src="/logo.png" alt="Trinetra Realty" />
            <div>
              <strong>TRINETRA</strong>
              <span>Admin Console</span>
            </div>
          </Link>
          <button
            type="button"
            className="admin-close-sidebar"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close sidebar"
          >
            <X size={20} />
          </button>
        </div>

        <nav className="admin-nav">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={() => setSidebarOpen(false)}
                className={({ isActive }) =>
                  `admin-nav-link ${isActive ? "active" : ""}`
                }
              >
                <Icon size={18} />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="admin-sidebar-footer">
          <Link to="/" className="admin-site-link">
            <ExternalLink size={16} />
            <span>View Public Website</span>
          </Link>

          <button type="button" className="admin-logout-btn" onClick={handleLogout}>
            <LogOut size={16} />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      <div className="admin-main">
        <header className="admin-topbar">
          <div className="admin-topbar-left">
            <button
              type="button"
              className="admin-menu-trigger"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open menu"
            >
              <Menu size={20} />
            </button>
            <div>
              <span className="admin-topbar-eyebrow">TRINETRA REALTY MANAGEMENT</span>
              <h2 className="admin-topbar-title">Admin Control Panel</h2>
            </div>
          </div>

          <div className="admin-topbar-right">
            <Link to="/admin/properties/add" className="admin-quick-add-btn">
              <PlusCircle size={16} />
              <span>Add Property</span>
            </Link>

            <Link to="/admin/profile" className="admin-user-pill">
              <div className="admin-user-avatar">
                {(admin?.fullName || "A")[0].toUpperCase()}
              </div>
              <div className="admin-user-meta">
                <strong>{admin?.fullName || "Administrator"}</strong>
                <span>{admin?.email}</span>
              </div>
            </Link>
          </div>
        </header>

        <main className="admin-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

export default AdminLayout;
