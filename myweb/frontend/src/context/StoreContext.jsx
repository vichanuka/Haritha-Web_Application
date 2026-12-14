import axios from "axios";
import { createContext, useState, useEffect } from "react";
// eslint-disable-next-line react-refresh/only-export-components
export const StoreContext= createContext(null)


const StoreContextProvider = (props) => {

    const [cartItems, setCartItems] = useState({});
    const url = import.meta.env.VITE_API_URL || "http://localhost:4000"
    const [token,setToken] = useState("");
    const[plant_list,setPlantList]=useState([])

        const addToCart = async(itemId) => {
        if (!cartItems[itemId]) {
            setCartItems((prev) => ({ ...prev, [itemId]: 1 }))
        }
        else {
            setCartItems((prev) => ({ ...prev, [itemId]: prev[itemId] + 1 }))

        }
        if (token) {
            await axios.post(url+"/api/cart/add",{itemId},{headers:{token}})
        }

    }
    const removeFromCart = async (itemId) => {
        setCartItems((prev) => ({ ...prev, [itemId]: prev[itemId] - 1 }));
        if (token) {
            await axios.post(url+"/api/cart/remove",{itemId},{headers:{token}})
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
    const fetchPlantList =async()=>{
          const response = await axios.get(url+"/api/plant/list");
          setPlantList(response.data.data)
    }
    const loadCartData = async(token)=>{
        const response = await axios.post(url+"/api/cart/get",{},{headers:{token}});
        if (response.data.success) {
            setCartItems(response.data.cartData || {});
        } else {
            // Saved token is no longer valid (expired, secret changed, or user deleted):
            // log out locally instead of leaving the cart undefined.
            localStorage.removeItem("token");
            setToken("");
            setCartItems({});
        }
    }


    useEffect(()=>{
         
      async function loadData (){
         await fetchPlantList();
            if (localStorage.getItem("token")){ 
             setToken(localStorage.getItem("token"));
             await loadCartData(localStorage.getItem("token"));
          }
      }
      loadData();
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
        setToken
    }
    return (
        <StoreContext.Provider value={contextValue}>
            {props.children}
        </StoreContext.Provider>
    )
}
export default StoreContextProvider;