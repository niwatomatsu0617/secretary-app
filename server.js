const express = require('express');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

const DATA_DIR = path.join(__dirname, 'data');
const NOTES_FILE = path.join(DATA_DIR, 'notes.json');
const TASKS_FILE = path.join(DATA_DIR, 'tasks.json');
const REFLECTIONS_FILE = path.join(DATA_DIR, 'reflections.json');

function ensureDataFiles() {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  if (!fs.existsSync(NOTES_FILE)) fs.writeFileSync(NOTES_FILE, '[]', 'utf-8');
  if (!fs.existsSync(TASKS_FILE)) fs.writeFileSync(TASKS_FILE, '[]', 'utf-8');
  if (!fs.existsSync(REFLECTIONS_FILE)) fs.writeFileSync(REFLECTIONS_FILE, '[]', 'utf-8');
}
ensureDataFiles();

function readJSON(file) {
  return JSON.parse(fs.readFileSync(file, 'utf-8'));
}
function writeJSON(file, data) {
  fs.writeFileSync(file, JSON.stringify(data, null, 2), 'utf-8');
}

// 月曜始まりの週の開始日(YYYY-MM-DD)を返す
function getWeekStart(date) {
  const d = new Date(date);
  const day = d.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  d.setDate(d.getDate() + diff);
  d.setHours(0, 0, 0, 0);
  return d.toISOString().slice(0, 10);
}

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// ---- Notes API ----

app.get('/api/notes', (req, res) => {
  const notes = readJSON(NOTES_FILE);
  notes.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  res.json(notes);
});

app.post('/api/notes', (req, res) => {
  const { title, body } = req.body || {};
  if (!title || !title.trim()) {
    return res.status(400).json({ error: 'タイトルは必須です' });
  }
  const notes = readJSON(NOTES_FILE);
  const note = {
    id: Date.now().toString(),
    title: title.trim(),
    body: (body || '').trim(),
    createdAt: new Date().toISOString(),
  };
  notes.push(note);
  writeJSON(NOTES_FILE, notes);
  res.status(201).json(note);
});

app.delete('/api/notes/:id', (req, res) => {
  const notes = readJSON(NOTES_FILE);
  const nextNotes = notes.filter((n) => n.id !== req.params.id);
  if (nextNotes.length === notes.length) {
    return res.status(404).json({ error: 'メモが見つかりません' });
  }
  writeJSON(NOTES_FILE, nextNotes);
  res.status(204).end();
});

// ---- Tasks API ----

app.get('/api/tasks', (req, res) => {
  const tasks = readJSON(TASKS_FILE);
  tasks.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  res.json(tasks);
});

app.post('/api/tasks', (req, res) => {
  const { title } = req.body || {};
  if (!title || !title.trim()) {
    return res.status(400).json({ error: 'タスク内容は必須です' });
  }
  const tasks = readJSON(TASKS_FILE);
  const task = {
    id: Date.now().toString(),
    title: title.trim(),
    done: false,
    createdAt: new Date().toISOString(),
  };
  tasks.push(task);
  writeJSON(TASKS_FILE, tasks);
  res.status(201).json(task);
});

app.patch('/api/tasks/:id', (req, res) => {
  const tasks = readJSON(TASKS_FILE);
  const task = tasks.find((t) => t.id === req.params.id);
  if (!task) return res.status(404).json({ error: 'タスクが見つかりません' });
  if (typeof req.body?.done === 'boolean') {
    task.done = req.body.done;
  } else {
    task.done = !task.done;
  }
  writeJSON(TASKS_FILE, tasks);
  res.json(task);
});

app.delete('/api/tasks/:id', (req, res) => {
  const tasks = readJSON(TASKS_FILE);
  const nextTasks = tasks.filter((t) => t.id !== req.params.id);
  if (nextTasks.length === tasks.length) {
    return res.status(404).json({ error: 'タスクが見つかりません' });
  }
  writeJSON(TASKS_FILE, nextTasks);
  res.status(204).end();
});

// ---- Reflections API ----

app.get('/api/reflections', (req, res) => {
  const reflections = readJSON(REFLECTIONS_FILE);
  reflections.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  res.json(reflections);
});

app.post('/api/reflections', (req, res) => {
  const { comment } = req.body || {};
  if (!comment || !comment.trim()) {
    return res.status(400).json({ error: '振り返りコメントは必須です' });
  }
  const reflections = readJSON(REFLECTIONS_FILE);
  const reflection = {
    id: Date.now().toString(),
    weekStart: getWeekStart(new Date()),
    comment: comment.trim(),
    createdAt: new Date().toISOString(),
  };
  reflections.push(reflection);
  writeJSON(REFLECTIONS_FILE, reflections);
  res.status(201).json(reflection);
});

app.listen(PORT, () => {
  console.log(`秘書アプリが起動しました: http://localhost:${PORT}`);
});
