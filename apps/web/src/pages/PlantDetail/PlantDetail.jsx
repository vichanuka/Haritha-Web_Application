import React, { useContext, useEffect } from "react";
import { Link, useParams } from "react-router-dom";
import "./PlantDetail.css";
import { StoreContext } from "../../context/StoreContext";
import { formatLKR } from "../../lib/format";
import { stockInfo } from "../../lib/stock";
import { STORE } from "../../config/store";
import Icon from "../../components/Icon/Icon";
import PlantItem from "../../components/PlantItem/PlantItem";

const shortName = (name) => name.replace(/\s*\(Local\)\s*$/, "");

const PlantDetail = () => {
  const { slug } = useParams();
  const {
    plant_list,
    plantsLoading,
    plantsError,
    reloadPlants,
    cartItems,
    addToCart,
    removeFromCart,
    url,
    deliveryFee,
  } = useContext(StoreContext);

  // Plants saved before slugs existed can still be opened by id
  const plant = plant_list.find((p) => p.slug === slug || p._id === slug);
  const quantity = plant ? cartItems[plant._id] || 0 : 0;
  const { soldOut, max, note } = stockInfo(plant?.stock);
  const credit = STORE.photoCredits.find((c) => plant && c.images.includes(plant.image));
  const related = plant
    ? plant_list.filter((p) => p.category === plant.category && p._id !== plant._id).slice(0, 4)
    : [];

  useEffect(() => {
    if (plant) document.title = `${plant.name} | Haritha Eco Plants`;
    return () => {
      document.title = "Haritha Eco Plants | Plants delivered in Sri Lanka";
    };
  }, [plant]);

  if (plantsLoading) {
    return <div className="plant-detail-skeleton" aria-busy="true" aria-label="Loading plant" />;
  }

  if (plantsError) {
    return (
      <div className="plant-detail-missing" role="alert">
        <h1>Could not load this plant</h1>
        <p>{plantsError}</p>
        <button type="button" className="btn btn-primary" onClick={reloadPlants}>
          Try again
        </button>
      </div>
    );
  }

  if (!plant) {
    return (
      <div className="plant-detail-missing">
        <Icon name="leaf" size={40} />
        <h1>Plant not found</h1>
        <p>It may have sold out or been removed from the shop.</p>
        <Link to="/#plant-display" className="btn btn-primary">
          Browse all plants
        </Link>
      </div>
    );
  }

  return (
    <div className="plant-detail">
      <nav className="plant-detail-breadcrumb" aria-label="Breadcrumb">
        <Link to="/">Home</Link>
        <span aria-hidden="true">/</span>
        <Link to="/#explore-menu">{shortName(plant.category)}</Link>
        <span aria-hidden="true">/</span>
        <span aria-current="page">{plant.name}</span>
      </nav>

      <div className="plant-detail-main">
        <figure className="plant-detail-gallery">
          <img src={`${url}/images/${plant.image}`} alt={plant.name} />
          {credit && (
            <figcaption className="photo-credit">
              Photo: <a href={credit.source}>{credit.author}</a>,{" "}
              <a href={credit.licenseUrl}>{credit.license}</a>
            </figcaption>
          )}
        </figure>

        <div className="plant-detail-info">
          <p className="plant-detail-category">{shortName(plant.category)}</p>
          <h1>{plant.name}</h1>
          <p className="plant-detail-price">{formatLKR(plant.price)}</p>
          {note && <p className={`stock-note${soldOut ? " sold-out" : ""}`}>{note}</p>}
          <p className="plant-detail-desc">{plant.description}</p>

          <div className="plant-detail-actions">
            {quantity === 0 ? (
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => addToCart(plant._id)}
                disabled={soldOut}
              >
                <Icon name="cart" size={18} /> {soldOut ? "Sold out" : "Add to cart"}
              </button>
            ) : (
              <>
                <div className="qty-stepper" role="group" aria-label="Quantity">
                  <button
                    type="button"
                    onClick={() => removeFromCart(plant._id)}
                    aria-label="Remove one"
                  >
                    <Icon name="minus" size={18} />
                  </button>
                  <span aria-live="polite">{quantity}</span>
                  <button
                    type="button"
                    onClick={() => addToCart(plant._id)}
                    aria-label="Add one more"
                    disabled={quantity >= max}
                  >
                    <Icon name="plus" size={18} />
                  </button>
                </div>
                <Link to="/cart" className="btn btn-outline">
                  Go to cart
                </Link>
              </>
            )}
          </div>

          <ul className="plant-detail-perks">
            <li>
              <Icon name="truck" size={20} />{" "}
              {deliveryFee === 0
                ? "Free delivery across Sri Lanka"
                : `Delivery across Sri Lanka for ${formatLKR(deliveryFee)}`}
            </li>
            <li>
              <Icon name="leaf" size={20} /> Healthy plants, packed with care
            </li>
          </ul>
        </div>
      </div>

      {related.length > 0 && (
        <section className="plant-detail-related" aria-labelledby="related-title">
          <h2 id="related-title">More {shortName(plant.category).toLowerCase()}</h2>
          <ul className="plant-display-list">
            {related.map((p) => (
              <li key={p._id}>
                <PlantItem
                  id={p._id}
                  slug={p.slug}
                  name={p.name}
                  description={p.description}
                  price={p.price}
                  image={p.image}
                  category={p.category}
                  stock={p.stock}
                />
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
};

export default PlantDetail;
