import React, { useContext, useEffect, useMemo, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import "./PlantDisplay.css";
import { StoreContext } from "../../context/StoreContext";
import PlantItem from "../PlantItem/PlantItem";
import Icon from "../Icon/Icon";

const SORTS = {
  featured: { label: "Featured", compare: () => 0 },
  "price-asc": { label: "Price: low to high", compare: (a, b) => a.price - b.price },
  "price-desc": { label: "Price: high to low", compare: (a, b) => b.price - a.price },
  name: { label: "Name: A to Z", compare: (a, b) => a.name.localeCompare(b.name) },
  newest: {
    label: "Newest",
    compare: (a, b) => (b.createdAt ?? "").localeCompare(a.createdAt ?? ""),
  },
};

const PlantDisplay = ({ category, setCategory }) => {
  const { plant_list, plantsLoading, plantsError, reloadPlants } = useContext(StoreContext);
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState("featured");
  const searchRef = useRef(null);
  const location = useLocation();

  // The navbar's search button asks for the cursor to go into the search box
  useEffect(() => {
    if (location.state?.focusSearch) searchRef.current?.focus({ preventScroll: true });
  }, [location.state?.focusSearch]);

  const plants = useMemo(() => {
    const q = query.trim().toLowerCase();
    return plant_list
      .filter((p) => category === "All" || p.category === category)
      .filter(
        (p) => !q || p.name.toLowerCase().includes(q) || p.description.toLowerCase().includes(q),
      )
      .sort(SORTS[sort].compare);
  }, [plant_list, category, query, sort]);

  const filtered = category !== "All" || query.trim() !== "";
  const resetFilters = () => {
    setQuery("");
    setCategory("All");
  };

  return (
    <section className="plant-display" id="plant-display" aria-labelledby="plant-display-title">
      <div className="plant-display-header">
        <div className="section-heading">
          <h2 id="plant-display-title">
            {category === "All" ? "Our plants" : category.replace(/\s*\(Local\)\s*$/, "")}
          </h2>
          {!plantsLoading && !plantsError && (
            <p aria-live="polite">
              {plants.length} plant{plants.length === 1 ? "" : "s"}
              {filtered && (
                <>
                  {" · "}
                  <button type="button" className="link-btn" onClick={resetFilters}>
                    Show all
                  </button>
                </>
              )}
            </p>
          )}
        </div>

        <div className="plant-display-controls">
          <label className="search-field">
            <Icon name="search" size={18} />
            <span className="sr-only">Search plants</span>
            <input
              ref={searchRef}
              id="plant-search"
              type="search"
              placeholder="Search plants"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </label>
          <label className="sort-field">
            <span className="sr-only">Sort by</span>
            <select value={sort} onChange={(e) => setSort(e.target.value)}>
              {Object.entries(SORTS).map(([value, { label }]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </label>
        </div>
      </div>

      {plantsError ? (
        <div className="plant-display-message" role="alert">
          <p>{plantsError}</p>
          <button type="button" className="btn btn-primary" onClick={reloadPlants}>
            Try again
          </button>
        </div>
      ) : plantsLoading ? (
        <div className="plant-display-list" aria-busy="true" aria-label="Loading plants">
          {Array.from({ length: 8 }, (_, i) => (
            <div key={i} className="plant-skeleton" />
          ))}
        </div>
      ) : plants.length === 0 ? (
        <div className="plant-display-message">
          <Icon name="leaf" size={40} />
          <p>
            No plants match
            {query.trim() ? (
              <>
                {" "}
                “<strong>{query.trim()}</strong>”
              </>
            ) : (
              " this category"
            )}
            .
          </p>
          <button type="button" className="btn btn-outline" onClick={resetFilters}>
            Show all plants
          </button>
        </div>
      ) : (
        <ul className="plant-display-list">
          {plants.map((item) => (
            <li key={item._id}>
              <PlantItem
                id={item._id}
                slug={item.slug}
                name={item.name}
                description={item.description}
                price={item.price}
                image={item.image}
                category={item.category}
                stock={item.stock}
              />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
};

export default PlantDisplay;
