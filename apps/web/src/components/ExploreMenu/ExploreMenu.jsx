import React, { useContext } from "react";
import "./ExploreMenu.css";
import { menu_list } from "../../assets/assets";
import { StoreContext } from "../../context/StoreContext";
import Icon from "../Icon/Icon";

// Photos for the categories we ship with, keyed by slug (kept when a category
// is renamed); a category added later shows a leaf icon.
const slugify = (text) =>
  text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
const IMAGES = Object.fromEntries(menu_list.map((m) => [slugify(m.menu_name), m.menu_image]));

// Category names end in "(Local)" in the data; the short label reads better on a chip
const shortName = (name) => name.replace(/\s*\(Local\)\s*$/, "");

const ExploreMenu = ({ category, setCategory }) => {
  const { categories } = useContext(StoreContext);
  if (categories.length === 0) return null;

  return (
    <section className="explore-menu" id="explore-menu" aria-labelledby="explore-menu-title">
      <div className="section-heading">
        <h2 id="explore-menu-title">Shop by category</h2>
        <p>
          Browse plants picked to bring life and freshness to your home and garden, delivered to
          your door.
        </p>
      </div>
      <div className="explore-menu-list" role="group" aria-label="Filter by category">
        {categories.map((item) => {
          const selected = category === item.name;
          return (
            <button
              type="button"
              key={item._id}
              className={selected ? "explore-menu-item active" : "explore-menu-item"}
              aria-pressed={selected}
              onClick={() => setCategory(selected ? "All" : item.name)}
            >
              <span className="explore-menu-image">
                {IMAGES[item.slug] ? (
                  <img src={IMAGES[item.slug]} alt="" loading="lazy" />
                ) : (
                  <Icon name="leaf" size={32} />
                )}
              </span>
              <span className="explore-menu-label">{shortName(item.name)}</span>
            </button>
          );
        })}
      </div>
    </section>
  );
};

export default ExploreMenu;
