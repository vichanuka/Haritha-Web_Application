import React, { useContext } from "react";
import { Link } from "react-router-dom";
import "./PlantItem.css";
import { StoreContext } from "../../context/StoreContext";
import { formatLKR } from "../../lib/format";
import { stockInfo } from "../../lib/stock";
import Icon from "../Icon/Icon";

const PlantItem = ({ id, slug, name, price, description, image, category, stock }) => {
  const { cartItems, addToCart, removeFromCart, url } = useContext(StoreContext);
  const quantity = cartItems[id] || 0;
  const href = `/plant/${slug || id}`;
  const { soldOut, max, note } = stockInfo(stock);

  return (
    <article className="plant-item">
      <Link to={href} className="plant-item-img-container" tabIndex={-1} aria-hidden="true">
        <img
          className="plant-item-image"
          src={`${url}/images/${image}`}
          alt={name}
          loading="lazy"
          decoding="async"
        />
      </Link>
      <div className="plant-item-info">
        {category && (
          <p className="plant-item-category">{category.replace(/\s*\(Local\)\s*$/, "")}</p>
        )}
        <h3 className="plant-item-name">
          <Link to={href}>{name}</Link>
        </h3>
        <p className="plant-item-desc">{description}</p>
        {note && <p className={`stock-note${soldOut ? " sold-out" : ""}`}>{note}</p>}
        <div className="plant-item-footer">
          <p className="plant-item-price">{formatLKR(price)}</p>
          {quantity === 0 ? (
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => addToCart(id)}
              aria-label={soldOut ? `${name} is sold out` : `Add ${name} to cart`}
              disabled={soldOut}
            >
              {soldOut ? (
                "Sold out"
              ) : (
                <>
                  <Icon name="plus" size={16} /> Add
                </>
              )}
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
                disabled={quantity >= max}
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
