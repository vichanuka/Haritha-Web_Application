import React, { useEffect, useState } from "react";
import { NavLink, useLocation } from "react-router-dom";
import "./Layout.css";
import { assets } from "../../assets/assets";
import { useAuth } from "../../context/AuthContext";
import Icon from "../Icon/Icon";

const STORE_URL = import.meta.env.VITE_STORE_URL || "http://localhost:5173";

const NAV = [
  { to: "/dashboard", label: "Dashboard", icon: "dashboard" },
  { to: "/orders", label: "Orders", icon: "box" },
  { to: "/plants", label: "Plants", icon: "leaf" },
  { to: "/add", label: "Add plant", icon: "plus" },
  { to: "/categories", label: "Categories", icon: "tag" },
  { to: "/settings", label: "Settings", icon: "settings" },
];

/** Sidebar navigation around every admin page */
const Layout = ({ children }) => {
  const { user, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const location = useLocation();

  // Close the phone menu after navigating
  useEffect(() => setOpen(false), [location.pathname]);

  return (
    <div className="layout">
      <aside className={`sidebar${open ? " open" : ""}`}>
        <div className="sidebar-top">
          <div className="sidebar-brand">
            <img src={assets.logoWordmark} alt="Haritha" />
            <span>Admin</span>
          </div>
          <button
            type="button"
            className="sidebar-toggle"
            onClick={() => setOpen((o) => !o)}
            aria-expanded={open}
            aria-controls="admin-nav"
          >
            <Icon name={open ? "close" : "menu"} label={open ? "Close menu" : "Open menu"} />
          </button>
        </div>

        <nav id="admin-nav" className="sidebar-nav" aria-label="Admin">
          {NAV.map((item) => (
            <NavLink key={item.to} to={item.to} className="sidebar-link">
              <Icon name={item.icon} size={20} />
              {item.label}
            </NavLink>
          ))}
          <a href={STORE_URL} target="_blank" rel="noreferrer" className="sidebar-link">
            <Icon name="external" size={20} />
            View store
          </a>
        </nav>

        <div className="sidebar-user">
          <span className="sidebar-avatar" aria-hidden="true">
            {(user?.name ?? "A").charAt(0).toUpperCase()}
          </span>
          <span className="sidebar-user-name">
            {user?.name}
            <small>{user?.email}</small>
          </span>
          <button type="button" className="sidebar-logout" onClick={logout}>
            <Icon name="logout" size={20} label="Log out" />
          </button>
        </div>
      </aside>

      <main className="layout-main">{children}</main>
    </div>
  );
};

export default Layout;
