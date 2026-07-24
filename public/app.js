const TRASH_ICON = `<svg viewBox="0 0 24 24" fill="none"><path d="M4 7h16M9 7V4.5A1.5 1.5 0 0 1 10.5 3h3A1.5 1.5 0 0 1 15 4.5V7m2 0v12.5A1.5 1.5 0 0 1 15.5 21h-7A1.5 1.5 0 0 1 7 19.5V7h10Z" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/><path d="M10 11v6M14 11v6" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>`;

function formatDate(iso) {
  const d = new Date(iso);
  return d.toLocaleString('ja-JP', {
    year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit',
  });
}

function formatWeekLabel(weekStart) {
  const start = new Date(`${weekStart}T00:00:00`);
  const end = new Date(start);
  end.setDate(start.getDate() + 6);
  const fmt = (d) => `${d.getMonth() + 1}/${d.getDate()}`;
  return `${fmt(start)}〜${fmt(end)}の週`;
}

async function fetchJSON(url, options) {
  const res = await fetch(url, options);
  if (!res.ok && res.status !== 204) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || 'リクエストに失敗しました');
  }
  return res.status === 204 ? null : res.json();
}

async function loadAll() {
  const [notes, tasks, reflections] = await Promise.all([
    fetchJSON('/api/notes'),
    fetchJSON('/api/tasks'),
    fetchJSON('/api/reflections'),
  ]);
  renderDashboard(notes, tasks);
  renderNotes(notes);
  renderTasks(tasks);
  renderLatestReflection(reflections);
  renderReflections(reflections);
}

function renderDashboard(notes, tasks) {
  document.getElementById('stat-notes').textContent = notes.length;
  document.getElementById('stat-tasks').textContent = tasks.length;
  document.getElementById('stat-open-tasks').textContent = tasks.filter((t) => !t.done).length;
}

function renderNotes(notes) {
  const list = document.getElementById('note-list');
  list.innerHTML = '';
  if (notes.length === 0) {
    list.innerHTML = '<li class="empty">まだメモがありません</li>';
    return;
  }
  for (const note of notes) {
    const li = document.createElement('li');
    li.className = 'item note-item';
    li.innerHTML = `
      <div class="note-header">
        <div class="item-title"></div>
        <button class="delete-btn" title="削除" aria-label="削除">${TRASH_ICON}</button>
      </div>
      <div class="item-body"></div>
      <div class="item-meta"></div>
    `;
    li.querySelector('.item-title').textContent = note.title;
    li.querySelector('.item-body').textContent = note.body;
    li.querySelector('.item-meta').textContent = formatDate(note.createdAt);
    if (!note.body) li.querySelector('.item-body').remove();

    li.querySelector('.delete-btn').addEventListener('click', async () => {
      await fetchJSON(`/api/notes/${note.id}`, { method: 'DELETE' });
      loadAll();
    });

    list.appendChild(li);
  }
}

function renderTasks(tasks) {
  const list = document.getElementById('task-list');
  list.innerHTML = '';
  if (tasks.length === 0) {
    list.innerHTML = '<li class="empty">まだタスクがありません</li>';
    return;
  }
  for (const task of tasks) {
    const li = document.createElement('li');
    li.className = 'item task-item';
    li.innerHTML = `
      <div class="task-main">
        <label class="checkbox">
          <input type="checkbox" class="task-check">
          <span class="checkbox-box"></span>
        </label>
        <div>
          <div class="item-title task-title"></div>
          <div class="item-meta">
            <span class="task-date"></span>
            <span class="status-pill"></span>
          </div>
        </div>
      </div>
      <button class="delete-btn" title="削除" aria-label="削除">${TRASH_ICON}</button>
    `;
    const checkbox = li.querySelector('.task-check');
    const titleEl = li.querySelector('.task-title');
    checkbox.checked = task.done;
    titleEl.textContent = task.title;
    titleEl.classList.toggle('done', task.done);
    li.querySelector('.task-date').textContent = formatDate(task.createdAt);
    const pill = li.querySelector('.status-pill');
    pill.textContent = task.done ? '完了' : '未完了';
    pill.classList.toggle('done', task.done);

    checkbox.addEventListener('change', async () => {
      await fetchJSON(`/api/tasks/${task.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ done: checkbox.checked }),
      });
      loadAll();
    });

    li.querySelector('.delete-btn').addEventListener('click', async () => {
      await fetchJSON(`/api/tasks/${task.id}`, { method: 'DELETE' });
      loadAll();
    });

    list.appendChild(li);
  }
}

function renderLatestReflection(reflections) {
  const weekEl = document.getElementById('latest-reflection-week');
  const commentEl = document.getElementById('latest-reflection-comment');
  if (reflections.length === 0) {
    weekEl.textContent = '';
    commentEl.textContent = 'まだ振り返りが記録されていません';
    commentEl.classList.add('empty-text');
    return;
  }
  const latest = reflections[0];
  weekEl.textContent = formatWeekLabel(latest.weekStart);
  commentEl.textContent = latest.comment;
  commentEl.classList.remove('empty-text');
}

function renderReflections(reflections) {
  const list = document.getElementById('reflection-list');
  list.innerHTML = '';
  if (reflections.length === 0) {
    list.innerHTML = '<li class="empty">まだ振り返りがありません</li>';
    return;
  }
  for (const reflection of reflections) {
    const li = document.createElement('li');
    li.className = 'item';
    li.innerHTML = `
      <div class="item-title"></div>
      <div class="item-body"></div>
      <div class="item-meta"></div>
    `;
    li.querySelector('.item-title').textContent = formatWeekLabel(reflection.weekStart);
    li.querySelector('.item-body').textContent = reflection.comment;
    li.querySelector('.item-meta').textContent = formatDate(reflection.createdAt);
    list.appendChild(li);
  }
}

document.getElementById('note-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const titleInput = document.getElementById('note-title');
  const bodyInput = document.getElementById('note-body');
  try {
    await fetchJSON('/api/notes', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: titleInput.value, body: bodyInput.value }),
    });
    titleInput.value = '';
    bodyInput.value = '';
    loadAll();
  } catch (err) {
    alert(err.message);
  }
});

document.getElementById('task-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const titleInput = document.getElementById('task-title');
  try {
    await fetchJSON('/api/tasks', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: titleInput.value }),
    });
    titleInput.value = '';
    loadAll();
  } catch (err) {
    alert(err.message);
  }
});

document.getElementById('reflection-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const commentInput = document.getElementById('reflection-comment');
  try {
    await fetchJSON('/api/reflections', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ comment: commentInput.value }),
    });
    commentInput.value = '';
    loadAll();
  } catch (err) {
    alert(err.message);
  }
});

loadAll();
