import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import api from "../api/api";
export default function Register({ setUser }) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState("reviewer");
  const [error, setError] = useState("");
  const navigate = useNavigate();
  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    try {
      const { data } = await api.post("/register", { name, email, password, role });
      localStorage.setItem("token", data.token);
      localStorage.setItem("user", JSON.stringify(data.user));
      setUser(data.user);
      navigate("/");
    } catch (err) { setError(err.response?.data?.error || "Ошибка регистрации"); }
  };
  return (<div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", minHeight: "100vh", padding: 20 }}><div style={{ fontSize: 32, fontWeight: 700, marginBottom: 32, color: "var(--accent)" }}>🎬 VideoReview</div><div className="card" style={{ width: "100%", maxWidth: 420 }}><h2 style={{ marginBottom: 24 }}>Регистрация</h2>{error && <div style={{ background: "rgba(225,112,85,0.15)", color: "var(--danger)", padding: "10px 14px", borderRadius: "var(--radius-sm)", marginBottom: 16, fontSize: 13 }}>{error}</div>}<form onSubmit={handleSubmit}><div style={{ marginBottom: 16 }}><label style={{ display: "block", marginBottom: 6, fontSize: 13, color: "var(--text-secondary)", fontWeight: 500 }}>Имя</label><input value={name} onChange={e => setName(e.target.value)} placeholder="Иван" required /></div><div style={{ marginBottom: 16 }}><label style={{ display: "block", marginBottom: 6, fontSize: 13, color: "var(--text-secondary)", fontWeight: 500 }}>Email</label><input type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="your@email.com" required /></div><div style={{ marginBottom: 16 }}><label style={{ display: "block", marginBottom: 6, fontSize: 13, color: "var(--text-secondary)", fontWeight: 500 }}>Пароль</label><input type="password" value={password} onChange={e => setPassword(e.target.value)} placeholder="••••••••" required /></div><div style={{ marginBottom: 16 }}><label style={{ display: "block", marginBottom: 6, fontSize: 13, color: "var(--text-secondary)", fontWeight: 500 }}>Роль</label><select value={role} onChange={e => setRole(e.target.value)}><option value="reviewer">Ревьюер</option><option value="editor">Монтажер</option></select></div><button type="submit" className="btn-primary" style={{ width: "100%", marginTop: 16 }}>Зарегистрироваться</button></form><p style={{ marginTop: 20, textAlign: "center", color: "var(--text-secondary)" }}>Уже есть аккаунт? <Link to="/login">Войти</Link></p></div></div>);
}
