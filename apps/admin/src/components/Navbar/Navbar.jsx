import React from "react";
import "./Navbar.css";
import { assets } from "../../assets/assets";
import { useAuth } from "../../context/AuthContext";

const Navbar = () => {
  const { user, logout } = useAuth();
  return (
    <div className="navbar">
      <img className="logo" src={assets.logo} alt="Haritha" />
      <div className="navbar-user">
        <span className="navbar-user-name">{user?.name}</span>
        <img className="profile" src={assets.profile_image} alt="" />
        <button type="button" className="navbar-logout" onClick={logout}>
          Log out
        </button>
      </div>
    </div>
  );
};

export default Navbar;
