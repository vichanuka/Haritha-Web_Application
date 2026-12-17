import React from "react";
import { Link } from "react-router-dom";
import "./Footer.css";
import { assets } from "../../assets/assets";
import { STORE } from "../../config/store";
import Icon from "../Icon/Icon";

const SOCIAL = [
  { key: "facebook", label: "Facebook", icon: assets.facebook_icon },
  { key: "twitter", label: "X (Twitter)", icon: assets.twitter_icon },
  { key: "linkedin", label: "LinkedIn", icon: assets.linkedin_icon },
].filter((s) => STORE.social[s.key]);

const Footer = () => {
  const year = new Date().getFullYear();
  return (
    <footer className="footer" id="footer">
      <div className="footer-content">
        <div className="footer-brand">
          <img src={assets.logo} alt={STORE.name} className="footer-logo" />
          <p>
            {STORE.tagline} We grow and deliver healthy plants with care, so you can bring nature
            closer to home.
          </p>
          {SOCIAL.length > 0 && (
            <div className="footer-social">
              {SOCIAL.map((s) => (
                <a key={s.key} href={STORE.social[s.key]} target="_blank" rel="noreferrer">
                  <img src={s.icon} alt={s.label} />
                </a>
              ))}
            </div>
          )}
        </div>

        <nav className="footer-column" aria-label="Shop">
          <h2>Shop</h2>
          <ul>
            <li>
              <Link to="/">Home</Link>
            </li>
            <li>
              <Link to="/#explore-menu">Categories</Link>
            </li>
            <li>
              <Link to="/cart">Cart</Link>
            </li>
            <li>
              <Link to="/myorders">My orders</Link>
            </li>
          </ul>
        </nav>

        <div className="footer-column">
          <h2>Get in touch</h2>
          <ul>
            <li>
              <a href={`tel:${STORE.phoneIntl}`}>
                <Icon name="phone" size={18} /> {STORE.phone}
              </a>
            </li>
            <li>
              <a href={`mailto:${STORE.email}`}>
                <Icon name="mail" size={18} /> {STORE.email}
              </a>
            </li>
            <li>
              <span>
                <Icon name="truck" size={18} /> Delivery across Sri Lanka
              </span>
            </li>
          </ul>
        </div>
      </div>
      <p className="footer-credits">
        {STORE.photoCredits.map((c) => (
          <span key={c.what}>
            {c.what}: <a href={c.source}>{c.author}</a>, <a href={c.licenseUrl}>{c.license}</a>.
          </span>
        ))}
      </p>
      <p className="footer-copyright">
        © {year} {STORE.legalName}. All rights reserved.
      </p>
    </footer>
  );
};

export default Footer;
