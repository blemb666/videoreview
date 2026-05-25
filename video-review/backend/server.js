const express = require("express");
const multer = require("multer");
const cors = require("cors");
const Database = require("better-sqlite3");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const { v4: uuidv4 } = require("uuid");
const path = require("path");
const fs = require("fs");
const { exec } = require("child_process");

const app = express();
const PORT = process.env.PORT || 4000;
const JWT_SECRET = process.env.JWT_SECRET || "vr_secret_2026";

app.use(cors());
app.use(express.json());
app.use("/uploads", express.static(path.join(__dirname, "uploads")));
app.use("/thumbnails", express.static(path.join(__dirname, "thumbnails")));

const dirs = ["uploads", "data", "thumbnails"].map(d => path.join(__dirname, d));
dirs.forEach(d => fs.existsSync(d) || fs.mkdirSync(d, { recursive: true }));

const db = new Database(path.join(dirs[1], "videoreview.db"));
db.pragma('foreign_keys = ON');
db.pragma('journal_mode = WAL');

db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY, name TEXT NOT NULL, email TEXT UNIQUE NOT NULL,
    password TEXT NOT NULL, role TEXT NOT NULL DEFAULT 'reviewer',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );
  CREATE TABLE IF NOT EXISTS videos (
    id TEXT PRIMARY KEY, title TEXT NOT NULL, filename TEXT NOT NULL,
    thumbnail TEXT DEFAULT '', uploader_id TEXT NOT NULL,
    reviewer_ids TEXT DEFAULT '[]', created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (uploader_id) REFERENCES users(id)
  );
  CREATE TABLE IF NOT EXISTS comments (
    id TEXT PRIMARY KEY, video_id TEXT NOT NULL, user_id TEXT NOT NULL,
    timestamp REAL NOT NULL, x_percent REAL NOT NULL, y_percent REAL NOT NULL,
    text TEXT NOT NULL, resolved INTEGER DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (video_id) REFERENCES videos(id),
    FOREIGN KEY (user_id) REFERENCES users(id)
  );
`);

if (!db.prepare("SELECT id FROM users WHERE email = 'admin'").get()) {
  db.prepare("INSERT INTO users (id, name, email, password, role) VALUES (?, ?, ?, ?, ?)")
    .run(uuidv4(), "Администратор", "admin", bcrypt.hashSync("admin", 10), "admin");
}

const storage = multer.diskStorage({
  destination: dirs[0],
  filename: (_, file, cb) => cb(null, `${uuidv4()}${path.extname(file.originalname)}`),
});
const upload = multer({ storage, limits: { fileSize: 500 * 1024 * 1024 } });

function auth(req, res, next) {
  const h = req.headers.authorization;
  if (!h) return res.status(401).json({ error: "Нет токена" });
  try { req.user = jwt.verify(h.replace("Bearer ", ""), JWT_SECRET); next(); }
  catch { res.status(401).json({ error: "Неверный токен" }); }
}

app.post("/api/login", async (req, res) => {
  const { email, password } = req.body;
  const u = db.prepare("SELECT * FROM users WHERE email = ?").get(email);
  if (!u || !bcrypt.compareSync(password, u.password)) return res.status(401).json({ error: "Неверный email или пароль" });
  const token = jwt.sign({ id: u.id, name: u.name, email: u.email, role: u.role }, JWT_SECRET, { expiresIn: "30d" });
  res.json({ token, user: { id: u.id, name: u.name, email: u.email, role: u.role } });
});

app.get("/api/admin/users", auth, (req, res) => {
  if (req.user.role !== "admin") return res.status(403).json({ error: "Только админ" });
  res.json(db.prepare("SELECT id, name, email, role, created_at FROM users ORDER BY created_at DESC").all());
});

app.post("/api/admin/users", auth, async (req, res) => {
  if (req.user.role !== "admin") return res.status(403).json({ error: "Только админ" });
  const { name, email, password, role } = req.body;
  if (!name || !email || !password || !["admin", "editor", "reviewer"].includes(role)) return res.status(400).json({ error: "Заполните корректно" });
  try {
    const id = uuidv4();
    db.prepare("INSERT INTO users (id, name, email, password, role) VALUES (?, ?, ?, ?, ?)").run(id, name, email, bcrypt.hashSync(password, 10), role);
    res.json({ ok: true });
  } catch (e) { res.status(e.message.includes("UNIQUE") ? 400 : 500).json({ error: e.message.includes("UNIQUE") ? "Email занят" : e.message }); }
});

app.patch("/api/users/:id/password", auth, (req, res) => {
  if (req.user.role !== "admin" && req.user.id !== req.params.id) return res.status(403).json({ error: "Нет доступа" });
  const { password } = req.body;
  if (!password || password.length < 4) return res.status(400).json({ error: "Минимум 4 символа" });
  db.prepare("UPDATE users SET password = ? WHERE id = ?").run(bcrypt.hashSync(password, 10), req.params.id);
  res.json({ ok: true });
});

app.delete("/api/admin/users/:id", auth, (req, res) => {
  if (req.user.role !== "admin") return res.status(403).json({ error: "Только админ" });
  if (req.params.id === req.user.id) return res.status(400).json({ error: "Нельзя удалить себя" });
  db.prepare("DELETE FROM users WHERE id = ?").run(req.params.id);
  res.json({ ok: true });
});

app.get("/api/videos", auth, (req, res) => {
  let sql, params = [];
  if (req.user.role === "reviewer") {
    sql = `SELECT v.*, u.name as uploader_name, (SELECT COUNT(*) FROM comments WHERE video_id = v.id) as comment_count
           FROM videos v JOIN users u ON v.uploader_id = u.id
           WHERE v.reviewer_ids LIKE ? OR v.reviewer_ids = '[]' OR v.uploader_id = ?
           ORDER BY v.created_at DESC`;
    params = [`%"${req.user.id}"%`, req.user.id];
  } else {
    sql = `SELECT v.*, u.name as uploader_name, (SELECT COUNT(*) FROM comments WHERE video_id = v.id) as comment_count
           FROM videos v JOIN users u ON v.uploader_id = u.id ORDER BY v.created_at DESC`;
  }
  res.json(db.prepare(sql).all(...params));
});

app.post("/api/videos", auth, upload.single("file"), (req, res) => {
  if (req.user.role === "reviewer") return res.status(403).json({ error: "Ревьюеры не могут загружать" });
  if (!req.file) return res.status(400).json({ error: "Нет файла" });
  const id = uuidv4();
  db.prepare("INSERT INTO videos (id, title, filename, uploader_id) VALUES (?, ?, ?, ?)").run(id, req.body.title || req.file.originalname, req.file.filename, req.user.id);
  exec(`ffmpeg -i "${path.join(dirs[0], req.file.filename)}" -ss 00:00:02 -vframes 1 "${path.join(dirs[2], `${id}.jpg`)}"`, (err) => {
    if (!err) db.prepare("UPDATE videos SET thumbnail = ? WHERE id = ?").run(`${id}.jpg`, id);
  });
  res.json({ id, title: req.body.title || req.file.originalname, filename: req.file.filename });
});

app.get("/api/videos/:id", auth, (req, res) => {
  const v = db.prepare("SELECT * FROM videos WHERE id = ?").get(req.params.id);
  if (!v) return res.status(404).json({ error: "Не найдено" });
  if (req.user.role === "reviewer" && !v.reviewer_ids.includes(req.user.id) && v.uploader_id !== req.user.id) return res.status(403).json({ error: "Видео не назначено" });
  res.json(v);
});

app.get("/api/videos/:id/comments", auth, (req, res) => {
  res.json(db.prepare(`SELECT c.*, u.name as user_name FROM comments c JOIN users u ON c.user_id = u.id WHERE c.video_id = ? ORDER BY c.timestamp ASC`).all(req.params.id));
});

app.post("/api/videos/:id/comments", auth, (req, res) => {
  const { timestamp, text } = req.body;
  if (timestamp == null || !text) return res.status(400).json({ error: "Заполните поля" });
  const id = uuidv4();
  db.prepare("INSERT INTO comments (id, video_id, user_id, timestamp, x_percent, y_percent, text) VALUES (?, ?, ?, ?, 50, 50, ?)").run(id, req.params.id, req.user.id, timestamp, text.trim());
  res.json(db.prepare(`SELECT c.*, u.name as user_name FROM comments c JOIN users u ON c.user_id = u.id WHERE c.id = ?`).get(id));
});

app.patch("/api/comments/:id/resolve", auth, (req, res) => {
  if (req.user.role !== "editor" && req.user.role !== "admin") return res.status(403).json({ error: "Только монтажер/админ" });
  db.prepare("UPDATE comments SET resolved = 1 WHERE id = ?").run(req.params.id);
  res.json({ ok: true });
});

app.delete("/api/comments/:id", auth, (req, res) => {
  const c = db.prepare("SELECT * FROM comments WHERE id = ?").get(req.params.id);
  if (!c) return res.status(404).json({ error: "Не найдено" });
  if (c.user_id !== req.user.id && req.user.role !== "admin") return res.status(403).json({ error: "Нет доступа" });
  db.prepare("DELETE FROM comments WHERE id = ?").run(req.params.id);
  res.json({ ok: true });
});

app.listen(PORT, "0.0.0.0", () => console.log(`✅ Backend :${PORT}`));
