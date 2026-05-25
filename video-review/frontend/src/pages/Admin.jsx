import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../api/api";

export default function Admin({ user, logout }) {
  const [users, setUsers] = useState([]); const [form, setForm] = useState({ name: "", email: "", password: "", role: "reviewer" });
  useEffect(() => { api.get("/admin/users").then(r => setUsers(r.data)); }, []);

  const create = async () => {
    try { await api.post("/admin/users", form); setUsers(await api.get("/admin/users").then(r=>r.data)); setForm({name:"",email:"",password:"",role:"reviewer"}); }
    catch(e) { alert(e.response?.data?.error); }
  };
  const changePass = async (id) => {
    const pass = prompt("Новый пароль (мин 4 символа):"); if(!pass) return;
    try { await api.patch(`/users/${id}/password`, { password: pass }); alert("Изменено"); } catch(e) { alert(e.response?.data?.error); }
  };
  const del = async (id) => { if(!confirm("Удалить?")) return; await api.delete(`/admin/users/${id}`); setUsers(await api.get("/admin/users").then(r=>r.data)); };

  return (
    <div style={{height:'100dvh',display:'flex',flexDirection:'column',padding:24,maxWidth:1000,margin:'0 auto'}}>
      <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:24}}>
        <h1 style={{fontSize:22,fontWeight:600}}>👥 Управление пользователями</h1>
        <Link to="/" className="btn btn-ghost">← На главную</Link>
      </div>
      <div style={{background:'var(--surface)',border:'1px solid var(--border)',borderRadius:'var(--r)',padding:16,marginBottom:20}}>
        <div style={{display:'grid',gridTemplateColumns:'1fr 1fr 1fr 140px auto',gap:10,alignItems:'end'}}>
          <div><label style={{fontSize:12,color:'var(--text2)',display:'block',marginBottom:4}}>Имя</label><input value={form.name} onChange={e=>setForm({...form,name:e.target.value})} /></div>
          <div><label style={{fontSize:12,color:'var(--text2)',display:'block',marginBottom:4}}>Email</label><input value={form.email} onChange={e=>setForm({...form,email:e.target.value})} /></div>
          <div><label style={{fontSize:12,color:'var(--text2)',display:'block',marginBottom:4}}>Пароль</label><input type="password" value={form.password} onChange={e=>setForm({...form,password:e.target.value})} /></div>
          <div><label style={{fontSize:12,color:'var(--text2)',display:'block',marginBottom:4}}>Роль</label><select value={form.role} onChange={e=>setForm({...form,role:e.target.value})}><option value="reviewer">Ревьюер</option><option value="editor">Монтажер</option><option value="admin">Админ</option></select></div>
          <button className="btn btn-primary" onClick={create} style={{height:38}}>Создать</button>
        </div>
      </div>
      <div style={{flex:1,overflowY:'auto'}}>
        <table style={{width:'100%',borderCollapse:'collapse',fontSize:14,background:'var(--surface)',borderRadius:'var(--r)',overflow:'hidden'}}>
          <thead><tr style={{borderBottom:'1px solid var(--border)',textAlign:'left'}}><th style={{padding:'12px'}}>Имя</th><th>Email</th><th>Роль</th><th style={{width:120}}>Действия</th></tr></thead>
          <tbody>
            {users.map(u=>(<tr key={u.id} style={{borderBottom:'1px solid var(--border)'}}>
              <td style={{padding:'10px 12px',fontWeight:500}}>{u.name}</td>
              <td style={{color:'var(--text2)'}}>{u.email}</td>
              <td><span className={`badge badge-${u.role}`}>{u.role==='admin'?'Админ':u.role==='editor'?'Монтажер':'Ревьюер'}</span></td>
              <td style={{display:'flex',gap:6}}><button className="btn btn-ghost btn-sm" onClick={()=>changePass(u.id)}>🔑</button>{u.email!=='admin'&&<button className="btn btn-danger btn-sm" onClick={()=>del(u.id)}>🗑</button>}</td>
            </tr>))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
