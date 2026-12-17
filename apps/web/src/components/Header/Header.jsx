import React from "react";
import "./Header.css";

// Hero banner. The photo is only a background (public/header-bg.*); all text
// and buttons are real HTML on top, so they stay sharp, translatable and
// readable by screen readers and search engines.
const Header = () => {
  return (
    <section className="header" aria-labelledby="header-title">
      <div className="header-contents">
        <p className="header-eyebrow">Plants delivered across Sri Lanka</p>
        <h1 id="header-title">
          Green your world.
          <br />
          Your favourite plants, delivered.
        </h1>
        <p className="header-text">
          Healthy fruit, vegetable, herb and flowering plants, grown with care and brought to your
          doorstep. Bring nature closer to home.
        </p>
        <div className="header-actions">
          <a href="#explore-menu" className="btn btn-primary">
            Shop plants
          </a>
          <a href="#plant-display" className="btn btn-outline">
            See top picks
          </a>
        </div>
      </div>
    </section>
  );
};

export default Header;
