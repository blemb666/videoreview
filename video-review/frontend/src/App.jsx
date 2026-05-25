import React, { useState, useEffect } from "react";
import { Routes, Route, Navigate, useNavigate } from "react-router-dom";
import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import Review from "./pages/Review";
import Admin from "./pages/Admin";

export default function App() {
  const [user, setUser] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    const t = localStorage.getItem("token"); const u = localStorage.getItem("user");
    if (t && u) setUser(JSON.parse(u));
  }, []);

  const logout = () => { localStorage.clear(); setUser(null); navigate("/login"); };

  return (
    <Routes>
      <Route path="/login" element={!user ? <Login setUser={setUser} /> : <Navigate to="/" />} />
      <Route path="/" element={user ? <Dashboard user={user} logout={logout} /> : <Navigate to="/login" />} />
      <Route path="/review/:id" element={user ? <Review user={user} logout={logout} /> : <Navigate to="/login" />} />
      <Route path="/admin" element={user?.role === "admin" ? <Admin user={user} logout={logout} /> : <Navigate to="/" />} />
    </Routes>
  );
}
