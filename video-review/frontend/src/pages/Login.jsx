import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../api/api";

export default function Login({ setUser }) {
  const [email, setEmail] = useState("admin"); const [pass, setPass] = useState("admin");
  const [err, setErr] = useState(""); const navigate = useNavigate();
  const submit = async (e) => {
    e.preventDefault(); setErr("");
    try {
      const { data } = await api.post("/login", { email, password: pass });
      localStorage.setItem("token", data.token); localStorage.setItem("user", JSON.stringify(data.user));
      setUser(data.user); navigate("/");
    } catch (e) { setErr(e.response?.data?.error || "Ошибка"); }
  };
  return (
    <div style={{ height: "100dvh", display: "flex", alignItems: "center", justifyContent: "center" }}>
      <div style={{ background: "var(--surface)", border: "1px solid var(--border)", borderRadius: "var(--r)", padding: 24, width: 360 }}>
        <h2 style={{ fontSize: 20, fontWeight: 600, marginBottom: 20, textAlign: "center" }}>🎬 VideoReview</h2>
        {err && <div style={{ color: "var(--err)", background: "rgba(239,68,68,0.1)", padding: 10, borderRadius: 8, marginBottom: 12, fontSize: 13 }}>{err}</div>}
        <form onSubmit={submit} style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <input placeholder="Email" value={email} onChange={e => setEmail(e.target.value)} required />
          <input type="password" placeholder="Пароль" value={pass} onChange={e => setPass(e.target.value)} required />
          <button className="btn btn-primary" type="submit" style={{ marginTop: 4 }}>Войти</button>
        </form>
      </div>
    </div>
  );
}
