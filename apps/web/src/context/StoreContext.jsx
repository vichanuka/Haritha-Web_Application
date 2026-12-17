import { createContext, useState, useEffect, useCallback } from "react";
import { DELIVERY_FEE_LKR } from "@haritha/shared/constants";
import api, { API_URL, refreshSession, setAccessToken, setSessionExpiredHandler } from "../lib/api";
// eslint-disable-next-line react-refresh/only-export-components
export const StoreContext = createContext(null);

const StoreContextProvider = (props) => {
  const [cartItems, setCartItems] = useState({});
  const url = API_URL;
  // Access token (kept in memory only). Empty when logged out.
  const [token, setToken] = useState("");
  const [user, setUser] = useState(null);
  // false until we know whether the visitor is logged in (avoids redirecting too early)
  const [authReady, setAuthReady] = useState(false);
  const [plant_list, setPlantList] = useState([]);
  const [categories, setCategories] = useState([]);
  // Set by the admin; the default shows until the settings have loaded
  const [deliveryFee, setDeliveryFee] = useState(DELIVERY_FEE_LKR);
  // true while the plant list is loading; error message if it could not be loaded
  const [plantsLoading, setPlantsLoading] = useState(true);
  const [plantsError, setPlantsError] = useState("");
  // The sign-in popup (opened from the navbar or from checkout)
  const [showLogin, setShowLogin] = useState(false);

  const addToCart = async (itemId) => {
    setCartItems((prev) => ({ ...prev, [itemId]: (prev[itemId] || 0) + 1 }));
    if (token) {
      await api.post("/cart/add", { itemId });
    }
  };

  const removeFromCart = async (itemId) => {
    setCartItems((prev) => ({ ...prev, [itemId]: Math.max((prev[itemId] || 0) - 1, 0) }));
    if (token) {
      await api.post("/cart/remove", { itemId });
    }
  };

  /** Sets an item's quantity directly (0 removes it) */
  const setCartQuantity = async (itemId, quantity) => {
    setCartItems((prev) => {
      const next = { ...prev };
      if (quantity > 0) next[itemId] = quantity;
      else delete next[itemId];
      return next;
    });
    if (token) {
      await api.post("/cart/set", { itemId, quantity });
    }
  };

  const getTotalCartAmount = () => {
    let totalAmount = 0;
    for (const item in cartItems) {
      if (cartItems[item] > 0) {
        let itemInfo = plant_list.find((product) => product._id === item);
        // Skip items whose product no longer exists (e.g. removed by the admin)
        if (itemInfo) {
          totalAmount += itemInfo.price * cartItems[item];
        }
      }
    }
    return totalAmount;
  };

  const fetchPlantList = async () => {
    setPlantsLoading(true);
    setPlantsError("");
    try {
      const response = await api.get("/plant/list");
      if (response.data.success) setPlantList(response.data.data);
      else setPlantsError(response.data.message || "Could not load the plants.");
    } catch {
      setPlantsError("Could not reach the shop. Check your connection and try again.");
    } finally {
      setPlantsLoading(false);
    }
  };

  const fetchCategories = async () => {
    try {
      const response = await api.get("/category/list");
      if (response.data.success) setCategories(response.data.data);
    } catch {
      // Not fatal: the shop still works without the category row
    }
  };

  const fetchSettings = async () => {
    try {
      const response = await api.get("/settings");
      const fee = response.data.data?.deliveryFeeLkr;
      if (typeof fee === "number") setDeliveryFee(fee);
    } catch {
      // Keep the default; the server charges the real fee at checkout anyway
    }
  };

  const loadCartData = async () => {
    const response = await api.post("/cart/get");
    setCartItems(response.data.success ? response.data.cartData || {} : {});
  };

  const clearSession = useCallback(() => {
    setAccessToken("");
    setToken("");
    setUser(null);
    setCartItems({});
  }, []);

  // Called after a successful login or registration
  const login = async (newToken, newUser) => {
    setAccessToken(newToken);
    setToken(newToken);
    setUser(newUser);
    await loadCartData();
  };

  const logout = async () => {
    await api.post("/user/logout").catch(() => {});
    clearSession();
  };

  useEffect(() => {
    // If a refresh fails later (session expired), log out locally.
    setSessionExpiredHandler(clearSession);

    async function loadData() {
      try {
        await Promise.all([fetchPlantList(), fetchCategories(), fetchSettings()]);
        // The refresh cookie (if any) tells us whether the visitor is logged in.
        const session = await refreshSession();
        if (session) {
          setToken(session.token);
          setUser(session.user);
          await loadCartData();
        }
      } catch (error) {
        console.error("Could not load data", error);
      } finally {
        setAuthReady(true);
      }
    }
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const contextValue = {
    plant_list,
    plantsLoading,
    plantsError,
    reloadPlants: fetchPlantList,
    categories,
    deliveryFee,
    cartItems,
    setCartItems,
    addToCart,
    removeFromCart,
    setCartQuantity,
    getTotalCartAmount,
    showLogin,
    setShowLogin,
    url,
    token,
    user,
    authReady,
    login,
    logout,
  };
  return <StoreContext.Provider value={contextValue}>{props.children}</StoreContext.Provider>;
};
export default StoreContextProvider;
