import React, { useContext, useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import "./PlaceOrder.css";
import { StoreContext } from "../../context/StoreContext";
import OrderSummary from "../../components/OrderSummary/OrderSummary";
import Icon from "../../components/Icon/Icon";
import api from "../../lib/api";
import { formatLKR } from "../../lib/format";
import { stockInfo } from "../../lib/stock";

const ADDRESS_FIELDS = [
  "firstName",
  "lastName",
  "email",
  "street",
  "city",
  "state",
  "zipcode",
  "country",
  "phone",
];

const EMPTY_ADDRESS = {
  firstName: "",
  lastName: "",
  email: "",
  street: "",
  city: "",
  state: "",
  zipcode: "",
  country: "Sri Lanka",
  phone: "",
};

const NEW = "new";

/** Keep only the fields the order API accepts */
const pickAddress = (a) => Object.fromEntries(ADDRESS_FIELDS.map((k) => [k, a[k] ?? ""]));

const Field = ({ label, name, value, onChange, required = true, half, ...rest }) => (
  <label className={`field${half ? " field-half" : ""}`}>
    <span>
      {label}
      {!required && <small> (optional)</small>}
    </span>
    <input name={name} value={value} onChange={onChange} required={required} {...rest} />
  </label>
);

const SavedAddress = ({ address }) => (
  <>
    <strong>
      {address.label || `${address.firstName} ${address.lastName}`}
      {address.isDefault && <span className="badge">Default</span>}
    </strong>
    <span>
      {address.street}, {address.city}, {address.state} {address.zipcode}, {address.country}
    </span>
    {address.phone && <span>{address.phone}</span>}
  </>
);

const PlaceOrder = () => {
  const { token, authReady, user, plant_list, plantsLoading, cartItems, setShowLogin } =
    useContext(StoreContext);
  const navigate = useNavigate();

  const [saved, setSaved] = useState([]);
  const [selected, setSelected] = useState(NEW);
  const [form, setForm] = useState(EMPTY_ADDRESS);
  const [saveToAccount, setSaveToAccount] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const lines = useMemo(
    () =>
      plant_list
        .filter((p) => cartItems[p._id] > 0)
        .map((p) => ({ ...p, quantity: cartItems[p._id] })),
    [plant_list, cartItems],
  );
  const itemCount = lines.reduce((n, l) => n + l.quantity, 0);
  const subtotal = lines.reduce((sum, l) => sum + l.price * l.quantity, 0);
  // The server refuses more than the stock left; say so before payment
  const shortOfStock = lines.filter((l) => l.quantity > stockInfo(l.stock).max);

  // An empty cart has nothing to check out
  useEffect(() => {
    if (authReady && token && !plantsLoading && lines.length === 0) navigate("/cart");
  }, [authReady, token, plantsLoading, lines.length, navigate]);

  // Load the address book and pick the default address
  useEffect(() => {
    if (!token) return;
    let cancelled = false;
    api
      .get("/account/addresses")
      .then((res) => {
        if (cancelled) return;
        const list = res.data.data ?? [];
        setSaved(list);
        if (list.length > 0) setSelected(list[0]._id);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [token]);

  // Fill in what we already know about the customer
  useEffect(() => {
    if (!user) return;
    const [firstName = "", ...rest] = (user.name ?? "").split(" ");
    setForm((f) => ({
      ...f,
      firstName: f.firstName || firstName,
      lastName: f.lastName || rest.join(" "),
      email: f.email || user.email || "",
    }));
  }, [user]);

  const onChange = (event) => {
    const { name, value } = event.target;
    setForm((f) => ({ ...f, [name]: value }));
  };

  const placeOrder = async (event) => {
    event.preventDefault();
    if (submitting) return;
    setError("");
    const usingNew = selected === NEW;
    const chosen = usingNew ? form : saved.find((a) => a._id === selected);
    if (!chosen) {
      setError("Please choose a delivery address.");
      return;
    }
    // Send only which plants and how many: the server looks up the prices.
    const items = lines.map((l) => ({ _id: l._id, quantity: l.quantity }));
    setSubmitting(true);
    try {
      if (usingNew && saveToAccount) {
        // Saving the address is a convenience: never block the order on it
        await api
          .post("/account/addresses", { ...pickAddress(form), isDefault: saved.length === 0 })
          .catch(() => {});
      }
      const response = await api.post("/order/place", { address: pickAddress(chosen), items });
      if (response.data.success) {
        window.location.replace(response.data.success_url);
        return;
      }
      setError(response.data.message || "Could not place the order.");
    } catch (err) {
      setError(err.response?.data?.message || "Could not reach the server. Please try again.");
    }
    setSubmitting(false);
  };

  if (!authReady) return <div className="checkout-loading" aria-busy="true" />;

  if (!token) {
    return (
      <div className="checkout-signin">
        <Icon name="user" size={40} />
        <h1>Sign in to check out</h1>
        <p>Your cart is saved. Sign in or create an account to choose delivery and pay.</p>
        <div className="checkout-signin-actions">
          <button type="button" className="btn btn-primary" onClick={() => setShowLogin(true)}>
            Sign in
          </button>
          <button type="button" className="btn btn-outline" onClick={() => navigate("/cart")}>
            Back to cart
          </button>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={placeOrder} className="checkout">
      <div className="checkout-main">
        <h1>Checkout</h1>

        <fieldset className="checkout-section">
          <legend>Delivery address</legend>

          {saved.length > 0 && (
            <div className="address-options">
              {saved.map((a) => (
                <label
                  key={a._id}
                  className={`address-option${selected === a._id ? " selected" : ""}`}
                >
                  <input
                    type="radio"
                    name="address"
                    value={a._id}
                    checked={selected === a._id}
                    onChange={() => setSelected(a._id)}
                  />
                  <span className="address-option-body">
                    <SavedAddress address={a} />
                  </span>
                </label>
              ))}
              <label className={`address-option${selected === NEW ? " selected" : ""}`}>
                <input
                  type="radio"
                  name="address"
                  value={NEW}
                  checked={selected === NEW}
                  onChange={() => setSelected(NEW)}
                />
                <span className="address-option-body">
                  <strong>
                    <Icon name="plus" size={16} /> Use a new address
                  </strong>
                </span>
              </label>
            </div>
          )}

          {selected === NEW && (
            <div className="address-form">
              <Field
                label="First name"
                name="firstName"
                value={form.firstName}
                onChange={onChange}
                autoComplete="given-name"
                half
              />
              <Field
                label="Last name"
                name="lastName"
                value={form.lastName}
                onChange={onChange}
                autoComplete="family-name"
                half
              />
              <Field
                label="Email"
                name="email"
                type="email"
                value={form.email}
                onChange={onChange}
                autoComplete="email"
              />
              <Field
                label="Street address"
                name="street"
                value={form.street}
                onChange={onChange}
                autoComplete="street-address"
              />
              <Field
                label="City"
                name="city"
                value={form.city}
                onChange={onChange}
                autoComplete="address-level2"
                half
              />
              <Field
                label="Province"
                name="state"
                value={form.state}
                onChange={onChange}
                autoComplete="address-level1"
                half
              />
              <Field
                label="Postal code"
                name="zipcode"
                value={form.zipcode}
                onChange={onChange}
                autoComplete="postal-code"
                half
              />
              <Field
                label="Country"
                name="country"
                value={form.country}
                onChange={onChange}
                autoComplete="country-name"
                half
              />
              <Field
                label="Phone"
                name="phone"
                type="tel"
                value={form.phone}
                onChange={onChange}
                autoComplete="tel"
                required={false}
              />
              {saved.length < 10 && (
                <label className="checkbox">
                  <input
                    type="checkbox"
                    checked={saveToAccount}
                    onChange={(e) => setSaveToAccount(e.target.checked)}
                  />
                  Save this address to my account
                </label>
              )}
            </div>
          )}
        </fieldset>

        <section className="checkout-section" aria-labelledby="checkout-items">
          <h2 id="checkout-items">Items</h2>
          <ul className="checkout-items">
            {lines.map((l) => (
              <li key={l._id}>
                <span>
                  {l.name} <small>× {l.quantity}</small>
                </span>
                <span>{formatLKR(l.price * l.quantity)}</span>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <OrderSummary subtotal={subtotal} itemCount={itemCount}>
        {shortOfStock.length > 0 && (
          <p className="checkout-error" role="alert">
            Not enough stock for {shortOfStock.map((l) => l.name).join(", ")}.{" "}
            <Link to="/cart">Update your cart</Link>
          </p>
        )}
        {error && (
          <p className="checkout-error" role="alert">
            {error}
          </p>
        )}
        <button
          type="submit"
          className="btn btn-primary"
          disabled={submitting || !lines.length || shortOfStock.length > 0}
        >
          {submitting ? "Please wait…" : "Continue to payment"}
        </button>
      </OrderSummary>
    </form>
  );
};

export default PlaceOrder;
