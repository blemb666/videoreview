import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../api/api";

export default function Dashboard({ user, logout }) {
  const [videos, setVideos] = useState([]); const [loading, setLoading] = useState(true);
  useEffect(() => { api.get("/videos").then(r => setVideos(r.data)).finally(() => setLoading(false)); }, []);

  const handleUpload = async (e) => {
    if (user.role === "reviewer") return;
    const file = e.target.files[0]; if (!file) return;
    const fd = new FormData(); fd.append("file", file); fd.append("title", file.name);
    try { await api.post("/videos", fd, { headers: { "Content-Type": "multipart/form-data" } }); window.location.reload(); }
    catch (err) { alert(err.response?.data?.error); }
  };

  return (
    <div style={{ height: "100dvh", display: "flex", flexDirection: "column" }}>
      <header style={{ height: "var(--header-h)", background: "var(--surface)", borderBottom: "1px solid var(--border)", display: "flex", alignItems: "center", justifyContent: "space-between", padding: "0 20px" }}>
        <span style={{ fontSize: 18, fontWeight: 700 }}>🎬 VideoReview</span>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <span className={`badge badge-${user.role}`}>{user.role === "admin" ? "Админ" : user.role === "editor" ? "Монтажер" : "Ревьюер"}</span>
          {user.role === "admin" && <Link to="/admin" className="btn btn-ghost btn-sm">👥 Аккаунты</Link>}
          <button className="btn btn-ghost btn-sm" onClick={logout}>Выйти</button>
        </div>
      </header>

      <main style={{ flex: 1, overflowY: "auto", padding: 24, maxWidth: 1400, margin: "0 auto", width: "100%" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
          <h1 style={{ fontSize: 22, fontWeight: 600 }}>Видеопроекты</h1>
          {user.role !== "reviewer" && (
            <label className="btn btn-primary">+ Загрузить <input type="file" accept="video/*" hidden onChange={handleUpload} /></label>
          )}
        </div>

        {loading ? <p>Загрузка...</p> : videos.length === 0 ? (
          <div style={{ textAlign: "center", padding: 60, color: "var(--text3)" }}>Пока пусто</div>
        ) : (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))", gap: 16 }}>
            {videos.map(v => (
              <Link to={`/review/${v.id}`} key={v.id} style={{ background: "var(--surface)", border: "1px solid var(--border)", borderRadius: "var(--r)", overflow: "hidden", display: "flex", flexDirection: "column", transition: ".2s" }}>
                <div style={{ height: 160, background: "#000", display: "flex", alignItems: "center", justifyContent: "center", position: "relative" }}>
                  {v.thumbnail ? <img src={`/thumbnails/${v.thumbnail}`} style={{ width: "100%", height: "100%", objectFit: "cover" }} alt="" /> : <div style={{ fontSize: 36, color: "#333" }}>🎞️</div>}
                  <div style={{ position: "absolute", bottom: 6, right: 6, background: "rgba(0,0,0,0.7)", padding: "2px 6px", borderRadius: 4, fontSize: 11, color: "#fff" }}>💬 {v.comment_count}</div>
                </div>
                <div style={{ padding: 12 }}>
                  <h3 style={{ fontSize: 14, fontWeight: 500, marginBottom: 4 }} className="truncate">{v.title}</h3>
                  <p style={{ fontSize: 12, color: "var(--text2)" }}>{v.uploader_name}</p>
                </div>
              </Link>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}

