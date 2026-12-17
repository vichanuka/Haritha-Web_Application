import React, { useContext, useEffect, useRef, useState } from "react";
import "./Navbar.css";
import { assets } from "../../assets/assets";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import { StoreContext } from "../../context/StoreContext";
import Icon from "../Icon/Icon";

const LINKS = [
  { to: "/", label: "Home" },
  { to: "/#explore-menu", label: "Shop" },
  { to: "#footer", label: "Contact" },
];

const Navbar = ({ setShowLogin }) => {
  const { cartItems, plant_list, token, user, logout: endSession } = useContext(StoreContext);
  const [menuOpen, setMenuOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const accountRef = useRef(null);
  const navigate = useNavigate();
  const location = useLocation();

  // Items in the cart that still exist in the shop
  const cartCount = Object.entries(cartItems).reduce(
    (sum, [id, qty]) => (qty > 0 && plant_list.some((p) => p._id === id) ? sum + qty : sum),
    0,
  );

  // Close menus when the page changes
  useEffect(() => {
    setMenuOpen(false);
    setAccountOpen(false);
  }, [location.pathname, location.hash]);

  // Close the account menu on Escape or a click outside it
  useEffect(() => {
    if (!accountOpen) return;
    const onKey = (e) => e.key === "Escape" && setAccountOpen(false);
    const onClick = (e) => !accountRef.current?.contains(e.target) && setAccountOpen(false);
    document.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onClick);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onClick);
    };
  }, [accountOpen]);

  const logout = async () => {
    setAccountOpen(false);
    await endSession();
    navigate("/");
  };

  // Search lives on the home page: go there and put the cursor in the search box
  const openSearch = () => {
    navigate("/#plant-display", { state: { focusSearch: Date.now() } });
  };

  const isActive = (to) =>
    to === "/"
      ? location.pathname === "/" && !location.hash
      : `${location.pathname}${location.hash}` === to;

  return (
    <header className="navbar">
      <Link to="/" className="navbar-logo" aria-label="Haritha Eco Plants, home">
        <img src={assets.logo} alt="" />
      </Link>

      <nav
        aria-label="Main"
        className={menuOpen ? "navbar-menu open" : "navbar-menu"}
        id="main-menu"
      >
        {LINKS.map((link) =>
          link.to.startsWith("#") ? (
            <a key={link.label} href={link.to} onClick={() => setMenuOpen(false)}>
              {link.label}
            </a>
          ) : (
            <NavLink
              key={link.label}
              to={link.to}
              className={() => (isActive(link.to) ? "active" : "")}
              aria-current={isActive(link.to) ? "page" : undefined}
            >
              {link.label}
            </NavLink>
          ),
        )}
      </nav>

      <div className="navbar-right">
        <button type="button" className="icon-btn" onClick={openSearch} aria-label="Search plants">
          <Icon name="search" />
        </button>

        <Link
          to="/cart"
          className="icon-btn navbar-cart"
          aria-label={cartCount ? `Cart, ${cartCount} item${cartCount === 1 ? "" : "s"}` : "Cart"}
        >
          <Icon name="cart" />
          {cartCount > 0 && (
            <span className="navbar-cart-count" aria-hidden="true">
              {cartCount > 99 ? "99+" : cartCount}
            </span>
          )}
        </Link>

        {!token ? (
          <button
            type="button"
            className="btn btn-outline btn-sm"
            onClick={() => setShowLogin(true)}
          >
            Sign in
          </button>
        ) : (
          <div className="navbar-account" ref={accountRef}>
            <button
              type="button"
              className="icon-btn"
              aria-label={`Account menu${user?.name ? ` for ${user.name}` : ""}`}
              aria-haspopup="menu"
              aria-expanded={accountOpen}
              onClick={() => setAccountOpen((open) => !open)}
            >
              <Icon name="user" />
            </button>
            {accountOpen && (
              <ul className="navbar-account-menu" role="menu">
                {user?.name && (
                  <li className="navbar-account-name" role="presentation">
                    Hi, {user.name}
                  </li>
                )}
                <li role="none">
                  <button type="button" role="menuitem" onClick={() => navigate("/myorders")}>
                    <Icon name="bag" size={18} /> My orders
                  </button>
                </li>
                <li role="none">
                  <button type="button" role="menuitem" onClick={logout}>
                    <Icon name="logout" size={18} /> Log out
                  </button>
                </li>
              </ul>
            )}
          </div>
        )}

        <button
          type="button"
          className="icon-btn navbar-menu-toggle"
          aria-label={menuOpen ? "Close menu" : "Open menu"}
          aria-expanded={menuOpen}
          aria-controls="main-menu"
          onClick={() => setMenuOpen((open) => !open)}
        >
          <Icon name={menuOpen ? "close" : "menu"} />
        </button>
      </div>
    </header>
  );
};

export default Navbar;
