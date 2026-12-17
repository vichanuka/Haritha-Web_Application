import React, { useContext, useEffect, useRef, useState } from "react";
import "./LoginPopup.css";
import { StoreContext } from "../../context/StoreContext";
import Icon from "../Icon/Icon";
import api from "../../lib/api";

const LoginPopup = ({ setShowLogin }) => {
  const { login } = useContext(StoreContext);
  const dialogRef = useRef(null);
  const [mode, setMode] = useState("login");
  const [data, setData] = useState({ name: "", email: "", password: "" });
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const isLogin = mode === "login";

  // A modal <dialog> traps focus, closes on Escape and returns focus when closed
  useEffect(() => {
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) dialog.showModal();
    // Start in the first field rather than on the close button
    dialog?.querySelector("input")?.focus();
  }, []);

  const close = () => setShowLogin(false);

  const switchMode = (next) => {
    setMode(next);
    setError("");
  };

  const onChange = (event) => {
    const { name, value } = event.target;
    setData((d) => ({ ...d, [name]: value }));
  };

  const onSubmit = async (event) => {
    event.preventDefault();
    if (submitting) return;
    setError("");
    setSubmitting(true);
    const path = isLogin ? "/user/login" : "/user/register";
    const body = isLogin ? { email: data.email, password: data.password } : data;
    try {
      const response = await api.post(path, body);
      if (response.data.success) {
        await login(response.data.token, response.data.user);
        close();
        return;
      }
      setError(response.data.message || "Something went wrong. Please try again.");
    } catch (err) {
      setError(err.response?.data?.message || "Could not reach the server. Please try again.");
    }
    setSubmitting(false);
  };

  return (
    <dialog
      ref={dialogRef}
      className="login-popup"
      aria-labelledby="login-title"
      onClose={close}
      // a click on the backdrop lands on the dialog itself
      onClick={(e) => e.target === dialogRef.current && close()}
    >
      <form onSubmit={onSubmit} className="login-popup-container">
        <div className="login-popup-title">
          <h2 id="login-title">{isLogin ? "Welcome back" : "Create your account"}</h2>
          <button type="button" className="icon-btn" onClick={close}>
            <Icon name="close" label="Close" />
          </button>
        </div>
        <p className="login-popup-sub">
          {isLogin
            ? "Sign in to check out and track your orders."
            : "Save your cart, addresses and orders in one place."}
        </p>

        {!isLogin && (
          <label className="field">
            <span>Name</span>
            <input
              name="name"
              value={data.name}
              onChange={onChange}
              autoComplete="name"
              required
              maxLength={60}
            />
          </label>
        )}
        <label className="field">
          <span>Email</span>
          <input
            name="email"
            type="email"
            value={data.email}
            onChange={onChange}
            autoComplete="email"
            required
          />
        </label>
        <label className="field">
          <span>Password</span>
          <input
            name="password"
            type="password"
            value={data.password}
            onChange={onChange}
            autoComplete={isLogin ? "current-password" : "new-password"}
            minLength={isLogin ? undefined : 8}
            required
          />
          {!isLogin && <small>At least 8 characters.</small>}
        </label>

        {!isLogin && (
          <label className="login-popup-condition">
            <input type="checkbox" required />
            <span>I agree to the terms of use and privacy policy.</span>
          </label>
        )}

        {error && (
          <p className="login-popup-error" role="alert">
            {error}
          </p>
        )}

        <button type="submit" className="btn btn-primary" disabled={submitting}>
          {submitting ? "Please wait…" : isLogin ? "Sign in" : "Create account"}
        </button>

        <p className="login-popup-switch">
          {isLogin ? "New here? " : "Already have an account? "}
          <button type="button" onClick={() => switchMode(isLogin ? "register" : "login")}>
            {isLogin ? "Create an account" : "Sign in"}
          </button>
        </p>
      </form>
    </dialog>
  );
};

export default LoginPopup;
