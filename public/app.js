// Application State
let appData = { projects: [], todayOrder: [] };
let activeProjectId = null;
let isOffline = false;

// DOM Elements
const projectListEl = document.getElementById('project-list');
const activeProjectNameEl = document.getElementById('active-project-name');
const activeProjectMetaEl = document.getElementById('active-project-meta');
const newProjectForm = document.getElementById('new-project-form');
const newProjectInput = document.getElementById('new-project-input');
const newTaskForm = document.getElementById('new-task-form');
const newTaskInput = document.getElementById('new-task-input');
const deleteProjectBtn = document.getElementById('delete-project-btn');
const offlineAlertEl = document.getElementById('offline-alert');
const shortcutsPanelEl = document.getElementById('shortcuts-legend');
const closeShortcutsBtn = document.getElementById('close-shortcuts-btn');

// Today Focus Elements
const navTodayEl = document.getElementById('nav-today');
const todayCountBadgeEl = document.getElementById('today-count-badge');
const todayViewContainerEl = document.getElementById('today-view-container');
const todayTaskListEl = document.getElementById('today-task-list');
const todayListCountEl = document.getElementById('today-list-count');
const taskEntrySectionEl = document.getElementById('task-entry-section');
const boardGridEl = document.getElementById('board-grid');

// Board Column Lists
const columns = {
    todo: document.getElementById('list-todo'),
    in_progress: document.getElementById('list-in_progress'),
    blocked: document.getElementById('list-blocked'),
    done: document.getElementById('list-done')
};

// Board Column Count Badges
const columnCounts = {
    todo: document.getElementById('count-todo'),
    in_progress: document.getElementById('count-in_progress'),
    blocked: document.getElementById('count-blocked'),
    done: document.getElementById('count-done')
};

// -------------------------------------------------------------
// Initialization & API Operations
// -------------------------------------------------------------

async function init() {
    setupEventListeners();
    await fetchState();
    
    // Select Today Focus by default if it contains items, otherwise select first project
    if (appData.todayOrder && appData.todayOrder.length > 0) {
        selectProject('today');
    } else if (appData.projects.length > 0) {
        selectProject(appData.projects[0].id);
    } else {
        renderEmptyState();
    }
}

async function fetchState() {
    try {
        const response = await fetch('/api/data');
        if (!response.ok) throw new Error('API server returned an error');
        appData = await response.json();
        if (!appData.todayOrder) appData.todayOrder = [];
        setOfflineState(false);
    } catch (error) {
        console.error('Error fetching state from API:', error);
        setOfflineState(true);
        // Load fallback from localStorage if server is offline
        const localCache = localStorage.getItem('tuesday_backup_data');
        if (localCache) {
            appData = JSON.parse(localCache);
            if (!appData.todayOrder) appData.todayOrder = [];
        }
    }
}

async function syncState() {
    // Cache to localStorage first for local resilience
    localStorage.setItem('tuesday_backup_data', JSON.stringify(appData));
    
    try {
        const response = await fetch('/api/data', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(appData)
        });
        if (!response.ok) throw new Error('API server write failed');
        setOfflineState(false);
    } catch (error) {
        console.error('Error syncing state with API:', error);
        setOfflineState(true);
    }
}

function setOfflineState(offline) {
    isOffline = offline;
    if (offline) {
        offlineAlertEl.classList.remove('hidden');
    } else {
        offlineAlertEl.classList.add('hidden');
    }
}

// -------------------------------------------------------------
// Rendering Functions
// -------------------------------------------------------------

function renderSidebar() {
    // Render Today Focus Item Active status
    if (activeProjectId === 'today') {
        navTodayEl.classList.add('active');
    } else {
        navTodayEl.classList.remove('active');
    }
    
    const currentCount = parseInt(todayCountBadgeEl.textContent) || 0;
    const newCount = appData.todayOrder.length;
    todayCountBadgeEl.textContent = newCount;
    if (currentCount !== newCount) {
        todayCountBadgeEl.classList.remove('badge-pop');
        void todayCountBadgeEl.offsetWidth; // trigger reflow
        todayCountBadgeEl.classList.add('badge-pop');
    }
    
    projectListEl.innerHTML = '';
    
    appData.projects.forEach(project => {
        const activeTasks = project.tasks.filter(t => t.status !== 'done').length;
        
        const li = document.createElement('li');
        li.className = `project-item ${project.id === activeProjectId ? 'active' : ''}`;
        li.dataset.id = project.id;
        
        li.innerHTML = `
            <span class="project-code">${escapeHtml(project.code)}</span>
            <span class="project-name-text" title="${escapeHtml(project.name)}">${escapeHtml(project.name)}</span>
            <span class="project-badge">${activeTasks}</span>
        `;
        
        li.addEventListener('click', () => selectProject(project.id));
        projectListEl.appendChild(li);
    });
}

function renderBoard() {
    if (activeProjectId === 'today') {
        renderTodayFocusView();
        return;
    }
    
    const project = appData.projects.find(p => p.id === activeProjectId);
    if (!project) {
        renderEmptyState();
        return;
    }
    
    // Toggle containers: show board grid, hide today view
    boardGridEl.classList.remove('hidden');
    taskEntrySectionEl.classList.remove('hidden');
    todayViewContainerEl.classList.add('hidden');
    
    // Update active project labels
    activeProjectNameEl.textContent = project.name;
    activeProjectMetaEl.textContent = `[${project.code}] — ${project.tasks.length} total tasks`;
    deleteProjectBtn.classList.remove('hidden');
    
    // Clear columns
    Object.keys(columns).forEach(status => {
        columns[status].innerHTML = '';
    });
    
    // Populate columns
    const counts = { todo: 0, in_progress: 0, blocked: 0, done: 0 };
    
    project.tasks.forEach(task => {
        const taskCard = createTaskCard(task, project);
        if (columns[task.status]) {
            columns[task.status].appendChild(taskCard);
            counts[task.status]++;
        }
    });
    
    // Update count badges
    Object.keys(columnCounts).forEach(status => {
        columnCounts[status].textContent = counts[status];
    });
}

function renderTodayFocusView() {
    // Toggle containers: hide board grid, show today view
    boardGridEl.classList.add('hidden');
    taskEntrySectionEl.classList.add('hidden');
    todayViewContainerEl.classList.remove('hidden');
    
    activeProjectNameEl.textContent = "Today's Focus";
    activeProjectMetaEl.textContent = `⚡ Cross-project prioritized tasks`;
    deleteProjectBtn.classList.add('hidden');
    
    todayTaskListEl.innerHTML = '';
    
    // Gather all active tasks mapped in todayOrder
    const todayTasks = [];
    appData.todayOrder.forEach(taskId => {
        // Search across all projects for this task ID
        for (const project of appData.projects) {
            const task = project.tasks.find(t => t.id === taskId);
            if (task) {
                todayTasks.push({ task, project });
                break;
            }
        }
    });
    
    todayListCountEl.textContent = todayTasks.length;
    
    if (todayTasks.length === 0) {
        todayTaskListEl.innerHTML = `
            <div class="empty-column-state" style="padding: var(--space-xl); text-align: center;">
                <span>No tasks flagged for Today. Star a card from your project boards to list them here.</span>
            </div>
        `;
        return;
    }
    
    todayTasks.forEach(({ task, project }) => {
        const card = createTaskCard(task, project, true);
        todayTaskListEl.appendChild(card);
    });
}

function renderEmptyState() {
    activeProjectNameEl.textContent = 'No active project';
    activeProjectMetaEl.textContent = 'Use the input at the bottom left to create one.';
    deleteProjectBtn.classList.add('hidden');
    
    boardGridEl.classList.remove('hidden');
    taskEntrySectionEl.classList.remove('hidden');
    todayViewContainerEl.classList.add('hidden');
    
    Object.keys(columns).forEach(status => {
        columns[status].innerHTML = `
            <div class="empty-column-state">
                <span>No active project context</span>
            </div>
        `;
        columnCounts[status].textContent = '0';
    });
}

// -------------------------------------------------------------
// Component Creation (Task Card Elements)
// -------------------------------------------------------------

function createTaskCard(task, project, isTodayView = false) {
    const card = document.createElement('article');
    card.className = 'task-card';
    card.dataset.id = task.id;
    card.draggable = true;
    
    const isFlaggedToday = appData.todayOrder.includes(task.id);
    const timeLabel = formatRelativeTime(task.updatedAt);
    
    // Build card contents with accessibility roles and labels
    card.innerHTML = `
        <button class="delete-task-btn" title="Delete Task" aria-label="Delete task: ${escapeHtml(task.title)}">&times;</button>
        <button class="today-toggle-btn ${isFlaggedToday ? 'active' : ''}" title="${isFlaggedToday ? 'Remove from Today' : 'Add to Today'}" aria-label="${isFlaggedToday ? 'Remove from Today' : 'Add to Today'}">⚡</button>
        <div class="task-title" title="Click to edit task title" tabindex="0" role="button" aria-label="Rename task: ${escapeHtml(task.title)}">${escapeHtml(task.title)}</div>
        <div class="task-meta">
            <span class="task-date">${timeLabel}</span>
            <span class="status-indicator" title="Click to cycle status" tabindex="0" role="button" aria-label="Cycle status, current status is ${formatStatusLabel(task.status)}">${formatStatusLabel(task.status)}</span>
        </div>
    `;
    
    const titleEl = card.querySelector('.task-title');
    
    // In Today's Focus view, prepend project code badge
    if (isTodayView && project) {
        const badge = document.createElement('span');
        badge.className = 'task-project-badge';
        badge.textContent = project.code;
        titleEl.prepend(badge);
    }
    
    // Key helper for Space/Enter
    const handleKey = (e, callback) => {
        if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            e.stopPropagation();
            callback();
        }
    };
    
    // Add block reason container if blocked
    if (task.status === 'blocked') {
        const reason = task.blockedReason || 'No reason specified. Click to edit.';
        const reasonDiv = document.createElement('div');
        reasonDiv.className = 'blocked-reason-container';
        reasonDiv.title = 'Click to edit blocked reason';
        reasonDiv.tabIndex = 0;
        reasonDiv.role = "button";
        reasonDiv.setAttribute('aria-label', `Edit blocked reason: ${escapeHtml(reason)}`);
        reasonDiv.innerHTML = `<strong>Blocked:</strong> <span class="reason-text">${escapeHtml(reason)}</span>`;
        
        const triggerEditReason = () => editBlockedReason(task.id, reasonDiv, reason);
        reasonDiv.addEventListener('click', (e) => {
            e.stopPropagation();
            triggerEditReason();
        });
        reasonDiv.addEventListener('keydown', (e) => handleKey(e, triggerEditReason));
        card.insertBefore(reasonDiv, card.querySelector('.task-meta'));
    }
    
    // Bind inline editing to title click & keyboard
    const triggerEditTitle = () => editTaskTitle(task.id, titleEl, task.title);
    titleEl.addEventListener('click', (e) => {
        e.stopPropagation();
        triggerEditTitle();
    });
    titleEl.addEventListener('keydown', (e) => handleKey(e, triggerEditTitle));
    
    // Bind Today toggler button
    const todayToggle = card.querySelector('.today-toggle-btn');
    todayToggle.addEventListener('click', (e) => {
        e.stopPropagation();
        toggleTodayStatus(task.id);
    });
    
    // Bind single-click status cycling & keyboard
    const statusIndicator = card.querySelector('.status-indicator');
    const triggerCycleStatus = () => cycleTaskStatus(task.id);
    statusIndicator.addEventListener('click', (e) => {
        e.stopPropagation();
        triggerCycleStatus();
    });
    statusIndicator.addEventListener('keydown', (e) => handleKey(e, triggerCycleStatus));
    
    // Bind delete task button
    const deleteBtn = card.querySelector('.delete-task-btn');
    deleteBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        deleteTask(task.id);
    });
    
    // Drag and drop event listeners
    card.addEventListener('dragstart', (e) => {
        card.classList.add('dragging');
        e.dataTransfer.setData('text/plain', task.id);
    });
    
    card.addEventListener('dragend', () => {
        card.classList.remove('dragging');
        card.classList.remove('drag-target-above');
        card.classList.remove('drag-target-below');
    });
    
    // Today-specific drag over & drop handlers for vertical reordering
    if (activeProjectId === 'today') {
        card.addEventListener('dragover', (e) => {
            e.preventDefault();
            const draggedId = e.dataTransfer.getData('text/plain') || document.querySelector('.dragging')?.dataset.id;
            if (draggedId === task.id) return;
            
            const rect = card.getBoundingClientRect();
            const relativeY = e.clientY - rect.top;
            const isAbove = relativeY < (rect.height / 2);
            
            if (isAbove) {
                card.classList.add('drag-target-above');
                card.classList.remove('drag-target-below');
            } else {
                card.classList.add('drag-target-below');
                card.classList.remove('drag-target-above');
            }
        });
        
        card.addEventListener('dragleave', () => {
            card.classList.remove('drag-target-above');
            card.classList.remove('drag-target-below');
        });
        
        card.addEventListener('drop', (e) => {
            e.preventDefault();
            card.classList.remove('drag-target-above');
            card.classList.remove('drag-target-below');
            
            const draggedId = e.dataTransfer.getData('text/plain');
            if (!draggedId || draggedId === task.id) return;
            
            const rect = card.getBoundingClientRect();
            const relativeY = e.clientY - rect.top;
            const isAbove = relativeY < (rect.height / 2);
            
            reorderTodayTasks(draggedId, task.id, isAbove);
        });
    }
    
    return card;
}

// -------------------------------------------------------------
// Interactive Feature Workflows
// -------------------------------------------------------------

function selectProject(projectId) {
    activeProjectId = projectId;
    renderSidebar();
    renderBoard();
}

function createProject(rawInput) {
    // Parse format "CODE: Project Name" or auto-generate code
    let code = '';
    let name = '';
    
    const colonIndex = rawInput.indexOf(':');
    if (colonIndex !== -1) {
        code = rawInput.substring(0, colonIndex).trim().toUpperCase();
        name = rawInput.substring(colonIndex + 1).trim();
    } else {
        name = rawInput.trim();
        // Generate abbreviation (e.g. Nike Running Model -> NRM)
        const words = name.split(/\s+/);
        if (words.length > 1) {
            code = words.map(w => w.charAt(0)).join('').toUpperCase().substring(0, 4);
        } else {
            code = name.substring(0, 3).toUpperCase();
        }
    }
    
    if (!name || !code) return;
    
    const newId = code.toLowerCase().replace(/[^a-z0-9]/g, '-');
    
    // Check if project code already exists
    if (appData.projects.some(p => p.code === code)) {
        alert(`A project with code "${code}" already exists.`);
        return;
    }
    
    const newProject = {
        id: newId,
        code: code,
        name: name,
        tasks: []
    };
    
    appData.projects.push(newProject);
    selectProject(newId);
    syncState();
}

function deleteActiveProject() {
    const project = appData.projects.find(p => p.id === activeProjectId);
    if (!project) return;
    
    if (confirm(`Are you sure you want to delete project [${project.code}] "${project.name}" and all its tasks?`)) {
        // Filter out deleted task IDs from today's list
        const deletedTaskIds = project.tasks.map(t => t.id);
        appData.todayOrder = appData.todayOrder.filter(id => !deletedTaskIds.includes(id));
        
        appData.projects = appData.projects.filter(p => p.id !== activeProjectId);
        
        if (appData.projects.length > 0) {
            selectProject(appData.projects[0].id);
        } else {
            selectProject('today');
        }
        syncState();
    }
}

function createTask(titleText) {
    const project = appData.projects.find(p => p.id === activeProjectId);
    if (!project) return;
    
    const newTask = {
        id: `task-${Date.now()}`,
        title: titleText.trim(),
        status: 'todo',
        updatedAt: new Date().toISOString()
    };
    
    project.tasks.push(newTask);
    renderSidebar(); // Update counts in sidebar
    renderBoard();
    syncState();
}

function deleteTask(taskId) {
    // Delete task from project structure
    appData.projects.forEach(project => {
        project.tasks = project.tasks.filter(t => t.id !== taskId);
    });
    
    // Remove from todayOrder
    appData.todayOrder = appData.todayOrder.filter(id => id !== taskId);
    
    renderSidebar();
    renderBoard();
    syncState();
}

function editTaskTitle(taskId, titleEl, currentTitle) {
    const input = document.createElement('input');
    input.type = 'text';
    input.className = 'task-title-input';
    input.value = currentTitle;
    
    // Replace text element with input
    titleEl.replaceWith(input);
    input.focus();
    
    const save = () => {
        const val = input.value.trim();
        if (val && val !== currentTitle) {
            // Find task across all projects
            for (const project of appData.projects) {
                const task = project.tasks.find(t => t.id === taskId);
                if (task) {
                    task.title = val;
                    task.updatedAt = new Date().toISOString();
                    syncState();
                    break;
                }
            }
        }
        renderBoard();
    };
    
    input.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') save();
        if (e.key === 'Escape') renderBoard();
    });
    
    input.addEventListener('blur', save);
}

function editBlockedReason(taskId, reasonDiv, currentReason) {
    const input = document.createElement('input');
    input.type = 'text';
    input.className = 'blocked-reason-input';
    input.value = currentReason === 'No reason specified. Click to edit.' ? '' : currentReason;
    
    reasonDiv.replaceWith(input);
    input.focus();
    
    const save = () => {
        const val = input.value.trim();
        // Find task across all projects
        for (const project of appData.projects) {
            const task = project.tasks.find(t => t.id === taskId);
            if (task) {
                task.blockedReason = val || 'No reason specified.';
                task.updatedAt = new Date().toISOString();
                syncState();
                break;
            }
        }
        renderBoard();
    };
    
    input.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') save();
        if (e.key === 'Escape') renderBoard();
    });
    
    input.addEventListener('blur', save);
}

function cycleTaskStatus(taskId) {
    let targetTask = null;
    for (const project of appData.projects) {
        targetTask = project.tasks.find(t => t.id === taskId);
        if (targetTask) break;
    }
    if (!targetTask) return;
    
    const statusCycle = ['todo', 'in_progress', 'blocked', 'done'];
    const currentIndex = statusCycle.indexOf(targetTask.status);
    const nextStatus = statusCycle[(currentIndex + 1) % statusCycle.length];
    
    targetTask.status = nextStatus;
    targetTask.updatedAt = new Date().toISOString();
    
    if (nextStatus === 'blocked') {
        targetTask.blockedReason = 'Awaiting inputs. Click to edit.';
    } else {
        delete targetTask.blockedReason; // Clean up
    }
    
    renderSidebar();
    renderBoard();
    syncState();
}

function updateTaskStatus(taskId, newStatus) {
    let targetTask = null;
    for (const project of appData.projects) {
        targetTask = project.tasks.find(t => t.id === taskId);
        if (targetTask) break;
    }
    if (!targetTask) return;
    
    if (targetTask.status !== newStatus) {
        targetTask.status = newStatus;
        targetTask.updatedAt = new Date().toISOString();
        
        if (newStatus === 'blocked' && !targetTask.blockedReason) {
            targetTask.blockedReason = 'Awaiting inputs. Click to edit.';
        } else if (newStatus !== 'blocked') {
            delete targetTask.blockedReason;
        }
        
        renderSidebar();
        renderBoard();
        syncState();
    }
}

function toggleTodayStatus(taskId) {
    const index = appData.todayOrder.indexOf(taskId);
    const isAdding = (index === -1);
    
    if (!isAdding) {
        appData.todayOrder.splice(index, 1);
        showToast("Removed from Today's Focus");
    } else {
        appData.todayOrder.push(taskId);
        showToast("Added to Today's Focus");
        
        // Flash the task card if visible in DOM
        const cardEl = document.querySelector(`.task-card[data-id="${taskId}"]`);
        if (cardEl) {
            cardEl.classList.remove('flash-accent');
            void cardEl.offsetWidth; // Trigger reflow
            cardEl.classList.add('flash-accent');
        }
    }
    renderSidebar();
    renderBoard();
    syncState();
}

function reorderTodayTasks(draggedId, targetId, isAbove) {
    const draggedIndex = appData.todayOrder.indexOf(draggedId);
    if (draggedIndex === -1) return;
    
    // Remove dragged task
    appData.todayOrder.splice(draggedIndex, 1);
    
    // Find target index
    let targetIndex = appData.todayOrder.indexOf(targetId);
    if (targetIndex === -1) return;
    
    // Insert relative to target
    const insertIndex = isAbove ? targetIndex : targetIndex + 1;
    appData.todayOrder.splice(insertIndex, 0, draggedId);
    
    renderBoard();
    syncState();
}

// -------------------------------------------------------------
// Drag & Drop Board Handlers
// -------------------------------------------------------------

function setupDragAndDrop() {
    const boardColumns = document.querySelectorAll('.board-column');
    
    boardColumns.forEach(column => {
        column.addEventListener('dragover', (e) => {
            e.preventDefault();
            column.classList.add('drag-over');
        });
        
        column.addEventListener('dragleave', () => {
            column.classList.remove('drag-over');
        });
        
        column.addEventListener('drop', (e) => {
            e.preventDefault();
            column.classList.remove('drag-over');
            const taskId = e.dataTransfer.getData('text/plain');
            const targetStatus = column.dataset.status;
            
            if (taskId && targetStatus) {
                updateTaskStatus(taskId, targetStatus);
            }
        });
    });
    
    // Drop listener on the Today container itself, for dropping at the end of the list
    todayTaskListEl.addEventListener('dragover', (e) => {
        e.preventDefault();
        todayTaskListEl.classList.add('drag-over');
    });
    
    todayTaskListEl.addEventListener('dragleave', () => {
        todayTaskListEl.classList.remove('drag-over');
    });
    
    todayTaskListEl.addEventListener('drop', (e) => {
        e.preventDefault();
        todayTaskListEl.classList.remove('drag-over');
        
        const draggedId = e.dataTransfer.getData('text/plain');
        if (!draggedId) return;
        
        // If dropped directly on the container (and not over a specific card), append to the end
        if (e.target === todayTaskListEl || e.target.classList.contains('empty-column-state')) {
            const index = appData.todayOrder.indexOf(draggedId);
            if (index !== -1) {
                appData.todayOrder.splice(index, 1);
                appData.todayOrder.push(draggedId);
                renderBoard();
                syncState();
            }
        }
    });
}

// -------------------------------------------------------------
// Global Event Listeners & Shortcuts
// -------------------------------------------------------------

function setupEventListeners() {
    // Today Sidebar Toggle click listener
    navTodayEl.addEventListener('click', () => selectProject('today'));
    
    // Project Form Submission
    newProjectForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const val = newProjectInput.value.trim();
        if (val) {
            createProject(val);
            newProjectInput.value = '';
            newProjectInput.blur();
        }
    });
    
    // Task Form Submission
    newTaskForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const val = newTaskInput.value.trim();
        if (val) {
            createTask(val);
            newTaskInput.value = '';
            newTaskInput.blur();
        }
    });
    
    // Delete Project Button
    deleteProjectBtn.addEventListener('click', deleteActiveProject);
    
    // Keyboard listener for shortcuts
    window.addEventListener('keydown', (e) => {
        // Ignore keybinds if currently editing inside an input, text area or edit field
        if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA' || e.target.isContentEditable) {
            // Escape key escapes input focus
            if (e.key === 'Escape') {
                e.target.blur();
            }
            return;
        }
        
        const key = e.key.toLowerCase();
        
        if (key === 'n') {
            e.preventDefault();
            newTaskInput.focus();
        } else if (key === 'p') {
            e.preventDefault();
            newProjectInput.focus();
        } else if (e.key === '?') {
            e.preventDefault();
            toggleShortcuts();
        } else if (e.key === 'Escape') {
            shortcutsPanelEl.classList.add('hidden');
        }
    });
    
    // Shortcuts Modal Dismissal
    closeShortcutsBtn.addEventListener('click', () => {
        shortcutsPanelEl.classList.add('hidden');
    });
    
    setupDragAndDrop();
}

function toggleShortcuts() {
    shortcutsPanelEl.classList.toggle('hidden');
}

// -------------------------------------------------------------
// Formatting & Utilities Helper Functions
// -------------------------------------------------------------

function formatStatusLabel(status) {
    if (status === 'in_progress') return 'In Progress';
    return status; // 'todo', 'blocked', 'done'
}

function formatRelativeTime(isoString) {
    if (!isoString) return 'unknown';
    
    const date = new Date(isoString);
    const now = new Date();
    const diffMs = now - date;
    const diffSec = Math.floor(diffMs / 1000);
    const diffMin = Math.floor(diffSec / 60);
    const diffHr = Math.floor(diffMin / 60);
    const diffDays = Math.floor(diffHr / 24);
    
    if (diffSec < 60) return 'just now';
    if (diffMin < 60) return `${diffMin}m ago`;
    if (diffHr < 24) return `${diffHr}h ago`;
    if (diffDays === 1) return 'yesterday';
    
    return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

function escapeHtml(str) {
    if (!str) return '';
    return str
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#039;');
}

function showToast(message) {
    const container = document.getElementById('toast-container');
    if (!container) return;
    
    const toast = document.createElement('div');
    toast.className = 'toast';
    toast.innerHTML = `<span class="toast-icon">⚡</span><span class="toast-message">${escapeHtml(message)}</span>`;
    
    container.appendChild(toast);
    
    // Animate out and remove
    setTimeout(() => {
        toast.classList.add('fade-out');
        toast.addEventListener('animationend', () => {
            toast.remove();
        });
    }, 2200);
}

// Start application
window.addEventListener('DOMContentLoaded', init);
