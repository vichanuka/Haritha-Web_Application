import React, { useEffect, useState } from "react";
import { toast } from "react-toastify";
import "./Settings.css";
import api from "../../lib/api";
import { errorMessage, formatLKR } from "../../lib/format";

const Settings = () => {
  const [saved, setSaved] = useState(null);
  const [fee, setFee] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api
      .get("/settings")
      .then((res) => {
        setSaved(res.data.data);
        setFee(String(res.data.data.deliveryFeeLkr));
      })
      .catch((err) => setError(errorMessage(err, "Could not load the settings.")));
  }, []);

  const onSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSaving(true);
    try {
      const res = await api.put("/settings", { deliveryFeeLkr: Number(fee) });
      setSaved(res.data.data);
      toast.success("Settings saved");
    } catch (err) {
      setError(errorMessage(err, "Could not save the settings."));
    }
    setSaving(false);
  };

  const changed = saved && Number(fee) !== saved.deliveryFeeLkr;

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h1>Settings</h1>
          <p>Shop-wide values.</p>
        </div>
      </div>

      {!saved && !error ? (
        <div className="skeleton" style={{ height: 220, maxWidth: 560 }} aria-busy="true" />
      ) : (
        <form className="card settings-card" onSubmit={onSubmit}>
          <h2>Delivery</h2>
          <label className="field">
            <span>Delivery fee (Rs)</span>
            <input
              type="number"
              min="0"
              max="100000"
              step="1"
              value={fee}
              onChange={(e) => setFee(e.target.value)}
              required
            />
            <small>
              Added once to every order. Set 0 for free delivery. Orders already placed keep the fee
              they were charged.
            </small>
          </label>
          {saved && (
            <p className="muted small">
              Customers are charged now:{" "}
              <strong>
                {saved.deliveryFeeLkr === 0 ? "Free" : formatLKR(saved.deliveryFeeLkr)}
              </strong>
            </p>
          )}
          {error && (
            <p className="form-error" role="alert">
              {error}
            </p>
          )}
          <div className="settings-actions">
            <button type="submit" className="btn btn-primary" disabled={saving || !changed}>
              {saving ? "Saving…" : "Save"}
            </button>
          </div>
        </form>
      )}
    </div>
  );
};

export default Settings;
