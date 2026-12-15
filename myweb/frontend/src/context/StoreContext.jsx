import { createContext, useState, useEffect, useCallback } from "react";
import api, { API_URL, refreshSession, setAccessToken, setSessionExpiredHandler } from "../lib/api";
// eslint-disable-next-line react-refresh/only-export-components
export const StoreContext= createContext(null)

export const DELIVERY_FEE = 150; // Rs, must match the API (utils/currency.js)

const StoreContextProvider = (props) => {

    const [cartItems, setCartItems] = useState({});
    const url = API_URL
    // Access token (kept in memory only). Empty when logged out.
    const [token,setToken] = useState("");
    const [user, setUser] = useState(null);
    // false until we know whether the visitor is logged in (avoids redirecting too early)
    const [authReady, setAuthReady] = useState(false);
    const[plant_list,setPlantList]=useState([])

    const addToCart = async(itemId) => {
        setCartItems((prev) => ({ ...prev, [itemId]: (prev[itemId] || 0) + 1 }))
        if (token) {
            await api.post("/api/cart/add",{itemId})
        }
    }

    const removeFromCart = async (itemId) => {
        setCartItems((prev) => ({ ...prev, [itemId]: Math.max((prev[itemId] || 0) - 1, 0) }));
        if (token) {
            await api.post("/api/cart/remove",{itemId})
        }
    }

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
    }

    const fetchPlantList = async () => {
        const response = await api.get("/api/plant/list");
        if (response.data.success) setPlantList(response.data.data)
    }

    const loadCartData = async () => {
        const response = await api.post("/api/cart/get");
        setCartItems(response.data.success ? response.data.cartData || {} : {});
    }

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
    }

    const logout = async () => {
        await api.post("/api/user/logout").catch(() => {});
        clearSession();
    }

    useEffect(()=>{
        // If a refresh fails later (session expired), log out locally.
        setSessionExpiredHandler(clearSession);

        async function loadData (){
            try {
                await fetchPlantList();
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
    },[])


    const contextValue = {
        plant_list,
        cartItems,
        setCartItems,
        addToCart,
        removeFromCart,
        getTotalCartAmount,
        url,
        token,
        user,
        authReady,
        login,
        logout,
    }
    return (
        <StoreContext.Provider value={contextValue}>
            {props.children}
        </StoreContext.Provider>
    )
}
export default StoreContextProvider;
