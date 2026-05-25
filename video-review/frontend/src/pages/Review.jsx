import React, { useState, useEffect, useRef, useCallback } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import api from "../api/api";

export default function Review({ user, logout }) {
  const { id } = useParams(); const navigate = useNavigate();
  const videoRef = useRef(null);
  const progressRef = useRef(null);

  const [video, setVideo] = useState(null);
  const [comments, setComments] = useState([]);
  const [cur, setCur] = useState(0);
  const [dur, setDur] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [vol, setVol] = useState(1);
  const [muted, setMuted] = useState(false);
  const [pendingTime, setPendingTime] = useState(null);
  const [text, setText] = useState("");
  const [isDragging, setIsDragging] = useState(false);

  useEffect(() => {
    api.get(`/videos/${id}`).then(r => setVideo(r.data)).catch(() => navigate("/"));
    api.get(`/videos/${id}/comments`).then(r => setComments(r.data));
  }, [id, navigate]);

  const fmt = t => { if (!t || isNaN(t)) return "0:00"; const m = Math.floor(t/60); const s = Math.floor(t%60); return `${m}:${s.toString().padStart(2,'0')}`; };

  const toggle = useCallback(() => {
    if (!videoRef.current) return;
    playing ? videoRef.current.pause() : videoRef.current.play();
  }, [playing]);

  const handleCtx = useCallback((e) => {
    e.preventDefault();
    if (playing) videoRef.current?.pause();
    setTimeout(() => setPendingTime(videoRef.current.currentTime), 50);
  }, [playing]);

  // 🔥 DRAG-TO-SEEK (клик + перетаскивание по таймлайну)
  const handleSeekStart = useCallback((e) => {
    if (!videoRef.current || !dur || !progressRef.current) return;
    e.preventDefault();
    setIsDragging(true);

    const update = (ev) => {
      const rect = progressRef.current.getBoundingClientRect();
      const pct = Math.max(0, Math.min(1, (ev.clientX - rect.left) / rect.width));
      const time = pct * dur;
      videoRef.current.currentTime = time;
      setCur(time); // Мгновенный отклик UI
    };

    update(e);
    const onMove = (ev) => update(ev);
    const onUp = () => { setIsDragging(false); window.removeEventListener('mousemove', onMove); window.removeEventListener('mouseup', onUp); };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
  }, [dur]);

  // 🔥 ПЕРЕМОТКА ПО ТАЙМКОДУ (сайдбар + маркеры)
  const jump = useCallback((time) => {
    if (!videoRef.current || !dur) return;
    const t = Math.max(0, Math.min(parseFloat(time), dur));
    videoRef.current.currentTime = t;
    setCur(t);
  }, [dur]);

  const setVolume = useCallback((v) => {
    if (!videoRef.current) return;
    videoRef.current.volume = v;
    videoRef.current.muted = false;
    setVol(v); setMuted(false);
  }, []);

  const submit = async () => {
    if (!text.trim() || pendingTime === null) return;
    try {
      const { data } = await api.post(`/videos/${id}/comments`, { timestamp: pendingTime, text: text.trim() });
      setComments(p => [...p, data]);
      setPendingTime(null); setText("");
    } catch(e) { alert(e.response?.data?.error); }
  };

  const resolve = async (cid) => { await api.patch(`/comments/${cid}/resolve`); setComments(p => p.map(c => c.id===cid?{...c,resolved:1}:c)); };
  const del = async (cid) => { if(confirm('Удалить?')){ await api.delete(`/comments/${cid}`); setComments(p => p.filter(c=>c.id!==cid)); }};

  // Привязка событий (строгая, без дубликатов)
  useEffect(() => {
    const v = videoRef.current; if (!v) return;
    const onTime = () => !isDragging && setCur(v.currentTime); // Обновляем UI только когда не тащим
    const onMeta = () => { setDur(v.duration); setVol(v.volume); };
    const onPlay = () => setPlaying(true);
    const onPause = () => setPlaying(false);
    const onVol = () => { setVol(v.volume); setMuted(v.muted); };
    
    v.addEventListener('timeupdate', onTime);
    v.addEventListener('loadedmetadata', onMeta);
    v.addEventListener('play', onPlay);
    v.addEventListener('pause', onPause);
    v.addEventListener('volumechange', onVol);
    return () => {
      v.removeEventListener('timeupdate', onTime);
      v.removeEventListener('loadedmetadata', onMeta);
      v.removeEventListener('play', onPlay);
      v.removeEventListener('pause', onPause);
      v.removeEventListener('volumechange', onVol);
    };
  }, [isDragging]);

  if (!video) return <div style={{height:'100vh',display:'flex',alignItems:'center',justifyContent:'center',background:'#000'}}>Загрузка...</div>;

  return (
    <div style={{height:'100vh',display:'flex',flexDirection:'column',background:'#000',overflow:'hidden'}}>
      <header style={{height:56,background:'#111',borderBottom:'1px solid #222',display:'flex',alignItems:'center',justifyContent:'space-between',padding:'0 20px'}}>
        <Link to="/" style={{fontSize:15,fontWeight:600,color:'#f5f5f5'}}>← {video.title}</Link>
        <div style={{display:'flex',gap:12,alignItems:'center'}}>
          <span className={`badge badge-${user.role}`}>{user.role==='admin'?'Админ':user.role==='editor'?'Монтажер':'Ревьюер'}</span>
          <button className="btn btn-ghost btn-sm" onClick={logout}>Выйти</button>
        </div>
      </header>

      <div style={{flex:1,display:'flex',overflow:'hidden',minHeight:0}}>
        {/* PLAYER */}
        <div style={{flex:1,display:'flex',flexDirection:'column',minHeight:0,background:'#000'}}>
          <div 
            style={{flex:1,display:'flex',alignItems:'center',justifyContent:'center',position:'relative',cursor:'context-menu',minHeight:0,padding:4}} 
            onContextMenu={handleCtx}
          >
            <video 
              ref={videoRef} 
              src={`/uploads/${video.filename}`} 
              style={{maxWidth:'100%',maxHeight:'100%',display:'block',background:'#000',outline:'none'}} 
              onPlay={()=>setPlaying(true)} onPause={()=>setPlaying(false)}
            />
          </div>

          {/* CONTROLS */}
          <div style={{height:50,background:'#111',borderTop:'1px solid #222',display:'flex',alignItems:'center',padding:'0 16px',gap:14,flexShrink:0}}>
            <button onClick={toggle} style={{width:32,height:32,borderRadius:'50%',display:'flex',alignItems:'center',justifyContent:'center',background:playing?'#5b5cf7':'#222',color:'#fff',fontSize:14,transition:'.15s'}}>
              {playing ? '⏸' : '▶'}
            </button>
            
            <span style={{fontSize:13,fontFamily:'monospace',minWidth:80,color:'#a3a3a3'}}>{fmt(cur)} / {fmt(dur)}</span>
            
            {/* 🔥 TIMELINE */}
            <div ref={progressRef} onMouseDown={handleSeekStart} style={{flex:1,height:6,background:'#333',borderRadius:3,cursor:'pointer',position:'relative',overflow:'visible'}}>
              <div style={{height:'100%',width:`${dur>0?(cur/dur)*100:0}%`,background:'#5b5cf7',borderRadius:3,transition:isDragging?'none':'width .1s linear'}} />
              {comments.map(c => {
                const left = dur > 0 ? (parseFloat(c.timestamp) / dur) * 100 : 0;
                return (
                  <div
                    key={`m-${c.id}`}
                    onClick={e => { e.stopPropagation(); jump(c.timestamp); }}
                    style={{
                      position: 'absolute', left: `${left}%`, top: '50%', transform: 'translate(-50%, -50%)',
                      width: c.resolved ? 6 : 8, height: 10, background: c.resolved ? '#10b981' : '#5b5cf7',
                      borderRadius: 2, cursor: 'pointer', zIndex: 2,
                      boxShadow: '0 0 4px rgba(0,0,0,0.5)'
                    }}
                    title={`Правка: ${c.text.substring(0, 40)}`}
                  />
                );
              })}
            </div>

            <button onClick={()=>{if(!videoRef.current)return;videoRef.current.muted=!videoRef.current.muted;setMuted(videoRef.current.muted);}} style={{fontSize:16,color:'#a3a3a3',width:24}}>
              {muted||vol===0?'🔇':'🔊'}
            </button>
            <input type="range" min={0} max={1} step={0.01} value={muted?0:vol} onChange={e=>setVolume(+e.target.value)} style={{width:70,accentColor:'#5b5cf7'}} />
          </div>
        </div>

        {/* SIDEBAR */}
        <div style={{width:380,background:'#111',borderLeft:'1px solid #222',display:'flex',flexDirection:'column',flexShrink:0}}>
          <div style={{padding:16,borderBottom:'1px solid #222',display:'flex',justifyContent:'space-between',alignItems:'center'}}>
            <h3 style={{fontSize:15,fontWeight:600}}>💬 Правки</h3>
            <span style={{fontSize:12,color:'#a3a3a3'}}>{comments.filter(c=>!c.resolved).length} активных</span>
          </div>
          <div style={{flex:1,overflowY:'auto',padding:12}}>
            {pendingTime !== null && (
              <div style={{background:'#1a1a1a',border:'1px solid #5b5cf7',borderRadius:8,padding:12,marginBottom:12}}>
                <div style={{fontSize:12,color:'#5b5cf7',marginBottom:8,fontWeight:500}}>🎯 Правка на {fmt(pendingTime)}</div>
                <textarea value={text} onChange={e=>setText(e.target.value)} placeholder="Опишите, что исправить..." autoFocus style={{marginBottom:8}} onKeyDown={e=>{if(e.key==='Enter'&&e.ctrlKey)submit()}} />
                <div style={{display:'flex',gap:8}}>
                  <button className="btn btn-primary btn-sm" onClick={submit}>Сохранить</button>
                  <button className="btn btn-ghost btn-sm" onClick={()=>setPendingTime(null)}>Отмена</button>
                </div>
              </div>
            )}
            {comments.sort((a,b)=>a.timestamp-b.timestamp).map(c=>(
              <div key={c.id} style={{background:'#1a1a1a',border:'1px solid #222',borderRadius:8,padding:12,marginBottom:8,opacity:c.resolved?0.6:1,transition:'.1s'}}>
                <div style={{display:'flex',justifyContent:'space-between',fontSize:12,marginBottom:6}}>
                  <span style={{fontWeight:600,color:'#5b5cf7'}}>{c.user_name}</span>
                  <button className="btn btn-ghost btn-sm" onClick={e=>{e.stopPropagation();jump(c.timestamp)}} style={{padding:'2px 8px',fontFamily:'monospace',color:'#fff',background:'#222'}}>
                    ⏱ {fmt(c.timestamp)}
                  </button>
                </div>
                <p style={{fontSize:13,lineHeight:1.5,marginBottom:8,whiteSpace:'pre-wrap'}}>{c.text}</p>
                {!c.resolved && (user.role==='editor'||user.role==='admin') && (
                  <div style={{display:'flex',gap:6}}>
                    <button className="btn btn-primary btn-sm" onClick={e=>{e.stopPropagation();resolve(c.id)}}>✅ Готово</button>
                    <button className="btn btn-danger btn-sm" onClick={e=>{e.stopPropagation();del(c.id)}}>🗑</button>
                  </div>
                )}
                {c.resolved && <span className="badge badge-reviewer">✓ Выполнено</span>}
              </div>
            ))}
            {comments.length===0 && pendingTime===null && <div style={{textAlign:'center',padding:40,color:'#666'}}>ПКМ на видео → Добавить правку</div>}
          </div>
        </div>
      </div>
    </div>
  );
}
