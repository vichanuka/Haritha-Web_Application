import React from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import { ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import Layout from "./components/Layout/Layout";
import { useAuth } from "./context/AuthContext";
import Add from "./pages/Add/Add";
import Categories from "./pages/Categories/Categories";
import Dashboard from "./pages/Dashboard/Dashboard";
import Login from "./pages/Login/Login";
import Orders from "./pages/Orders/Orders";
import Plants from "./pages/Plants/Plants";
import Settings from "./pages/Settings/Settings";

const App = () => {
  const { user, ready } = useAuth();

  // Wait until we know whether an admin session exists
  if (!ready) return null;

  return (
    <>
      <ToastContainer position="bottom-right" autoClose={3000} />
      {/* Every admin page requires an admin login */}
      {!user ? (
        <Login />
      ) : (
        <Layout>
          <Routes>
            <Route path="/" element={<Navigate to="/dashboard" replace />} />
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/orders" element={<Orders />} />
            <Route path="/plants" element={<Plants />} />
            <Route path="/add" element={<Add />} />
            <Route path="/categories" element={<Categories />} />
            <Route path="/settings" element={<Settings />} />
            {/* old address of the plant list */}
            <Route path="/list" element={<Navigate to="/plants" replace />} />
            <Route path="*" element={<Navigate to="/dashboard" replace />} />
          </Routes>
        </Layout>
      )}
    </>
  );
};

export default App;
