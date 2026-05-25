import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import api from "../api/api";
export default function Upload({ user }) {
  const [title, setTitle] = useState("");
  const [file, setFile] = useState(null);
  const [progress, setProgress] = useState(0);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const navigate = useNavigate();
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!file) return setError("Выберите файл");
    setError("");
    setUploading(true);
    setProgress(0);
    const formData = new FormData();
    formData.append("file", file);
    formData.append("title", title || file.name);
    try {
      await api.post("/videos", formData, { headers: { "Content-Type": "multipart/form-data" }, onUploadProgress: (e) => setProgress(Math.round((e.loaded * 100) / e.total)) });
      navigate("/");
    } catch (err) { setError(err.response?.data?.error || "Ошибка загрузки"); setUploading(false); }
  };
  return (<div style={{ minHeight: "100vh" }}><header style={{ background: "var(--bg-secondary)", borderBottom: "1px solid var(--border)", padding: "14px 24px", display: "flex", justifyContent: "space-between", alignItems: "center" }}><Link to="/" style={{ fontSize: 20, fontWeight: 700, color: "var(--accent)" }}>🎬 VideoReview</Link><span style={{ color: "var(--text-secondary)", fontSize: 14 }}>{user.name}</span></header><div style={{ maxWidth: 600, margin: "0 auto", padding: "32px 24px" }}><Link to="/" style={{ color: "var(--text-secondary)", fontSize: 14, marginBottom: 20, display: "inline-block" }}>← Назад</Link><h1 style={{ fontSize: 24, fontWeight: 600, marginBottom: 24 }}>Загрузить видео</h1><div className="card">{error && <div style={{ background: "rgba(225,112,85,0.15)", color: "var(--danger)", padding: "10px 14px", borderRadius: "var(--radius-sm)", marginBottom: 16, fontSize: 13 }}>{error}</div>}<form onSubmit={handleSubmit}><div style={{ marginBottom: 16 }}><label style={{ display: "block", marginBottom: 6, fontSize: 13, color: "var(--text-secondary)", fontWeight: 500 }}>Название</label><input value={title} onChange={e => setTitle(e.target.value)} placeholder="Монтаж свадьбы" /></div><div style={{ marginBottom: 24 }}><label style={{ display: "block", marginBottom: 6, fontSize: 13, color: "var(--text-secondary)", fontWeight: 500 }}>Видеофайл</label><div style={{ border: "2px dashed var(--border)", borderRadius: "var(--radius)", padding: 40, textAlign: "center", cursor: "pointer" }} onClick={() => document.getElementById("fileInput").click()}><input id="fileInput" type="file" accept="video/*" style={{ display: "none" }} onChange={e => setFile(e.target.files[0])} />{file ? (<div><div style={{ fontSize: 32, marginBottom: 8 }}>📎</div><div style={{ fontSize: 14, color: "var(--accent)" }}>{file.name}</div><div style={{ fontSize: 12, color: "var(--text-muted)", marginTop: 4 }}>{(file.size / 1024 / 1024).toFixed(1)} МБ</div></div>) : (<div><div style={{ fontSize: 32, marginBottom: 8 }}>📁</div><div style={{ fontSize: 14, color: "var(--text-secondary)" }}>Нажмите или перетащите файл</div></div>)}</div></div>{uploading && (<div style={{ marginBottom: 16 }}><div style={{ height: 6, background: "var(--bg-tertiary)", borderRadius: 3, overflow: "hidden" }}><div style={{ height: "100%", width: `${progress}%`, background: "var(--accent)", borderRadius: 3, transition: "width 0.3s" }} /></div><div style={{ fontSize: 12, color: "var(--text-secondary)", marginTop: 6 }}>Загрузка... {progress}%</div></div>)}<button type="submit" className="btn-primary" style={{ width: "100%" }} disabled={uploading}>{uploading ? "Загрузка..." : "Загрузить"}</button></form></div></div></div>);
}
