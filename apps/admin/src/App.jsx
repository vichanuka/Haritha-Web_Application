import React from "react";
import Navbar from "./components/Navbar/Navbar";
import Sidebar from "./components/Sidebar/Sidebar";
import { Navigate, Route, Routes } from "react-router-dom";
import Add from "./pages/Add/Add";
import Orders from "./pages/Orders/Orders";
import List from "./pages/List/List";
import Login from "./pages/Login/Login";
import { ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import { API_URL } from "./lib/api";
import { useAuth } from "./context/AuthContext";

const App = () => {
  const { user, ready } = useAuth();
  // Used for image URLs; API calls go through lib/api
  const url = API_URL;

  // Wait until we know whether an admin session exists
  if (!ready) return null;
  // Every admin page requires an admin login
  if (!user)
    return (
      <>
        <ToastContainer />
        <Login />
      </>
    );

  return (
    <div>
      <ToastContainer />
      <Navbar />
      <hr />
      <div className="app-content">
        <Sidebar />
        <Routes>
          <Route path="/" element={<Navigate to="/list" replace />} />
          <Route path="/add" element={<Add url={url} />} />
          <Route path="/list" element={<List url={url} />} />
          <Route path="/orders" element={<Orders url={url} />} />
        </Routes>
      </div>
    </div>
  );
};

export default App;
