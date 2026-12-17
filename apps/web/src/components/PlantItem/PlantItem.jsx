import React, { useContext } from "react";
import "./PlantItem.css";
import { StoreContext } from "../../context/StoreContext";
import { formatLKR } from "../../lib/format";
import Icon from "../Icon/Icon";

const PlantItem = ({ id, name, price, description, image, category }) => {
  const { cartItems, addToCart, removeFromCart, url } = useContext(StoreContext);
  const quantity = cartItems[id] || 0;

  return (
    <article className="plant-item">
      <div className="plant-item-img-container">
        <img
          className="plant-item-image"
          src={`${url}/images/${image}`}
          alt={name}
          loading="lazy"
          decoding="async"
        />
      </div>
      <div className="plant-item-info">
        {category && (
          <p className="plant-item-category">{category.replace(/\s*\(Local\)\s*$/, "")}</p>
        )}
        <h3 className="plant-item-name">{name}</h3>
        <p className="plant-item-desc">{description}</p>
        <div className="plant-item-footer">
          <p className="plant-item-price">{formatLKR(price)}</p>
          {quantity === 0 ? (
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => addToCart(id)}
              aria-label={`Add ${name} to cart`}
            >
              <Icon name="plus" size={16} /> Add
            </button>
          ) : (
            <div className="plant-item-counter" role="group" aria-label={`${name} quantity`}>
              <button
                type="button"
                onClick={() => removeFromCart(id)}
                aria-label={`Remove one ${name}`}
              >
                <Icon name="minus" size={16} />
              </button>
              <span aria-live="polite">{quantity}</span>
              <button
                type="button"
                onClick={() => addToCart(id)}
                aria-label={`Add one more ${name}`}
              >
                <Icon name="plus" size={16} />
              </button>
            </div>
          )}
        </div>
      </div>
    </article>
  );
};

export default PlantItem;
