// script.js
(function() {
    // ─── State ───────────────────────────────────────────
    const STORAGE_KEY = 'taskflow_todos';
    const THEME_KEY = 'taskflow_theme';
    let todos = loadTodos();
    let currentFilter = 'all';
    let editingId = null;

    // ─── DOM Elements ────────────────────────────────────
    const todoInput = document.getElementById('todoInput');
    const addBtn = document.getElementById('addBtn');
    const todoList = document.getElementById('todoList');
    const filtersContainer = document.getElementById('filters');
    const clearCompletedBtn = document.getElementById('clearCompletedBtn');
    const themeToggle = document.getElementById('themeToggle');
    const ringFg = document.getElementById('ringFg');
    const ringText = document.getElementById('ringText');
    const totalCount = document.getElementById('totalCount');
    const activeCount = document.getElementById('activeCount');
    const doneCount = document.getElementById('doneCount');
    const countAll = document.getElementById('countAll');
    const countActive = document.getElementById('countActive');
    const countCompleted = document.getElementById('countCompleted');

    // ─── Theme ───────────────────────────────────────────
    function initTheme() {
        const saved = localStorage.getItem(THEME_KEY);
        if (saved === 'dark') {
            document.documentElement.setAttribute('data-theme', 'dark');
            themeToggle.textContent = '☀️';
        } else {
            document.documentElement.removeAttribute('data-theme');
            themeToggle.textContent = '🌙';
        }
    }

    function toggleTheme() {
        const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
        if (isDark) {
            document.documentElement.removeAttribute('data-theme');
            localStorage.setItem(THEME_KEY, 'light');
            themeToggle.textContent = '🌙';
        } else {
            document.documentElement.setAttribute('data-theme', 'dark');
            localStorage.setItem(THEME_KEY, 'dark');
            themeToggle.textContent = '☀️';
        }
    }

    // ─── Storage ─────────────────────────────────────────
    function loadTodos() {
        try {
            const stored = localStorage.getItem(STORAGE_KEY);
            if (stored) {
                const parsed = JSON.parse(stored);
                if (Array.isArray(parsed)) return parsed;
            }
        } catch (e) { /* ignore */ }
        return [];
    }

    function saveTodos() {
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(todos));
        } catch (e) { /* ignore */ }
    }

    // ─── Helpers ─────────────────────────────────────────
    function generateId() {
        return Date.now().toString(36) + Math.random().toString(36).substring(2, 7);
    }

    function formatDate(timestamp) {
        const date = new Date(timestamp);
        const now = new Date();
        const diff = now - date;
        const mins = Math.floor(diff / 60000);
        const hours = Math.floor(diff / 3600000);
        const days = Math.floor(diff / 86400000);

        if (mins < 1) return 'Just now';
        if (mins < 60) return `${mins}m ago`;
        if (hours < 24) return `${hours}h ago`;
        if (days === 1) return 'Yesterday';
        if (days < 7) return `${days}d ago`;
        return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
    }

    function getFilteredTodos() {
        if (currentFilter === 'active') return todos.filter(t => !t.completed);
        if (currentFilter === 'completed') return todos.filter(t => t.completed);
        return todos;
    }

    function getStats() {
        const total = todos.length;
        const active = todos.filter(t => !t.completed).length;
        const done = todos.filter(t => t.completed).length;
        return { total, active, done };
    }

    function updateProgressRing() {
        const { total, done } = getStats();
        const pct = total === 0 ? 0 : Math.round((done / total) * 100);
        const circumference = 2 * Math.PI * 19; // ≈ 119.38
        const offset = circumference - (pct / 100) * circumference;
        ringFg.style.strokeDashoffset = offset;
        ringText.textContent = pct + '%';
    }

    function updateStats() {
        const { total, active, done } = getStats();
        totalCount.textContent = total;
        activeCount.textContent = active;
        doneCount.textContent = done;
        countAll.textContent = total;
        countActive.textContent = active;
        countCompleted.textContent = done;
        updateProgressRing();

        if (done > 0) {
            clearCompletedBtn.classList.add('visible');
        } else {
            clearCompletedBtn.classList.remove('visible');
        }
    }

    // ─── Render ──────────────────────────────────────────
    function render() {
        const filtered = getFilteredTodos();
        todoList.innerHTML = '';

        if (filtered.length === 0) {
            // The :empty pseudo-element will show the empty state
        }

        filtered.forEach(todo => {
            const li = document.createElement('li');
            li.className = 'todo-item' + (todo.completed ? ' completed' : '');
            li.dataset.id = todo.id;

            const checkbox = document.createElement('div');
            checkbox.className = 'todo-checkbox' + (todo.completed ? ' checked' : '');
            checkbox.textContent = todo.completed ? '✓' : '';
            checkbox.title = todo.completed ? 'Mark as active' : 'Mark as completed';
            checkbox.addEventListener('click', () => toggleTodo(todo.id));

            const contentDiv = document.createElement('div');
            contentDiv.className = 'todo-content';

            const textSpan = document.createElement('span');
            textSpan.className = 'todo-text';
            textSpan.textContent = todo.text;
            textSpan.title = 'Click to edit';

            const metaDiv = document.createElement('div');
            metaDiv.className = 'todo-meta';
            const tag = document.createElement('span');
            tag.className = 'todo-tag ' + (todo.completed ? 'tag-done' : 'tag-pending');
            tag.textContent = todo.completed ? 'Done' : 'Active';
            metaDiv.appendChild(tag);
            metaDiv.appendChild(document.createTextNode(' · ' + formatDate(todo.createdAt)));
            if (todo.completed && todo.completedAt) {
                metaDiv.appendChild(document.createTextNode(' · ✓ ' + formatDate(todo.completedAt)));
            }

            contentDiv.appendChild(textSpan);
            contentDiv.appendChild(metaDiv);

            textSpan.addEventListener('dblclick', () => startEdit(todo.id, textSpan));

            const actionsDiv = document.createElement('div');
            actionsDiv.className = 'todo-actions';

            const editBtn = document.createElement('button');
            editBtn.className = 'edit-btn';
            editBtn.innerHTML = '✏️';
            editBtn.title = 'Edit task';
            editBtn.addEventListener('click', () => startEdit(todo.id, textSpan));

            const deleteBtn = document.createElement('button');
            deleteBtn.className = 'delete-btn';
            deleteBtn.innerHTML = '🗑️';
            deleteBtn.title = 'Delete task';
            deleteBtn.addEventListener('click', () => deleteTodo(todo.id, li));

            actionsDiv.appendChild(editBtn);
            actionsDiv.appendChild(deleteBtn);

            li.appendChild(checkbox);
            li.appendChild(contentDiv);
            li.appendChild(actionsDiv);
            todoList.appendChild(li);
        });

        updateStats();
    }

    // ─── Actions ─────────────────────────────────────────
    function addTodo() {
        const text = todoInput.value.trim();
        if (!text) {
            todoInput.focus();
            todoInput.style.borderColor = 'var(--danger)';
            setTimeout(() => {
                todoInput.style.borderColor = '';
            }, 800);
            return;
        }
        todos.unshift({
            id: generateId(),
            text: text,
            completed: false,
            createdAt: Date.now(),
            completedAt: null,
        });
        saveTodos();
        todoInput.value = '';
        todoInput.focus();
        render();
    }

    function toggleTodo(id) {
        const todo = todos.find(t => t.id === id);
        if (!todo) return;
        todo.completed = !todo.completed;
        todo.completedAt = todo.completed ? Date.now() : null;
        saveTodos();
        render();
    }

    function deleteTodo(id, liElement) {
        if (liElement) {
            liElement.classList.add('removing');
            setTimeout(() => {
                todos = todos.filter(t => t.id !== id);
                saveTodos();
                render();
            }, 300);
        } else {
            todos = todos.filter(t => t.id !== id);
            saveTodos();
            render();
        }
    }

    function startEdit(id, textSpan) {
        if (editingId === id) return;
        cancelEdit();

        editingId = id;
        const todo = todos.find(t => t.id === id);
        if (!todo) return;

        const originalText = todo.text;
        const li = textSpan.closest('.todo-item');

        const editInput = document.createElement('input');
        editInput.type = 'text';
        editInput.className = 'todo-edit-input';
        editInput.value = originalText;
        editInput.maxLength = 200;

        textSpan.replaceWith(editInput);
        editInput.focus();
        editInput.setSelectionRange(editInput.value.length, editInput.value.length);

        let finished = false;

        const finish = (save) => {
            if (finished) return;
            finished = true;
            const newText = editInput.value.trim();
            if (save && newText && newText !== originalText) {
                todo.text = newText;
                saveTodos();
            }
            editingId = null;
            render();
        };

        editInput.addEventListener('blur', () => finish(true));
        editInput.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') {
                e.preventDefault();
                finish(true);
            } else if (e.key === 'Escape') {
                e.preventDefault();
                finish(false);
            }
        });
        editInput.addEventListener('click', (e) => e.stopPropagation());

        const clickOutsideHandler = (e) => {
            if (!editInput.contains(e.target) && e.target !== editInput) {
                finish(true);
                document.removeEventListener('click', clickOutsideHandler);
            }
        };
        setTimeout(() => document.addEventListener('click', clickOutsideHandler), 50);
    }

    function cancelEdit() {
        editingId = null;
        render();
    }

    function clearCompleted() {
        const completedCount = todos.filter(t => t.completed).length;
        if (completedCount === 0) return;
        todos = todos.filter(t => !t.completed);
        saveTodos();
        render();
    }

    function setFilter(filter) {
        currentFilter = filter;
        document.querySelectorAll('.filter-btn').forEach(btn => {
            btn.classList.toggle('active', btn.dataset.filter === filter);
        });
        render();
    }

    // ─── Event Listeners ─────────────────────────────────
    addBtn.addEventListener('click', addTodo);
    todoInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
            e.preventDefault();
            addTodo();
        }
    });

    filtersContainer.addEventListener('click', (e) => {
        const btn = e.target.closest('.filter-btn');
        if (btn) {
            setFilter(btn.dataset.filter);
        }
    });

    clearCompletedBtn.addEventListener('click', clearCompleted);
    themeToggle.addEventListener('click', toggleTheme);

    document.addEventListener('keydown', (e) => {
        if (e.key === '/' && !['INPUT', 'TEXTAREA'].includes(document.activeElement.tagName)) {
            e.preventDefault();
            todoInput.focus();
        }
    });

    // ─── Initialize ──────────────────────────────────────
    initTheme();
    render();
    setTimeout(() => todoInput.focus(), 300);

    console.log('✅ TaskFlow loaded successfully');
    console.log('💡 Tip: Double-click a task to edit it');
    console.log('⌨️  Press "/" to focus the input');
})();