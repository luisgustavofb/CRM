// CLICKTRELL - CORE APPLICATION LOGIC (COLUNAS DINÂMICAS + DRAG IMPROVED)

// 1. ESTADO DA APLICAÇÃO
let tasks = [];
let activities = [];
let columns = []; // {id, name, color} — colunas dinâmicas
let activeSection = 'dashboard-section';
let activeView = 'kanban';
let collapsedGroups = {};
let currentEditTaskId = null;
let currentModalStatusDefault = 'todo';

// Paleta de cores para colunas (pares bg/color)
const COLUMN_PALETTE = [
    { bg: '#eff6ff', color: '#2563eb', bullet: '#3b82f6' },
    { bg: '#fff7ed', color: '#ea580c', bullet: '#f97316' },
    { bg: '#ecfdf5', color: '#059669', bullet: '#10b981' },
    { bg: '#fdf4ff', color: '#a21caf', bullet: '#c026d3' },
    { bg: '#fef2f2', color: '#dc2626', bullet: '#ef4444' },
    { bg: '#f0f9ff', color: '#0284c7', bullet: '#0ea5e9' },
    { bg: '#fffbeb', color: '#d97706', bullet: '#f59e0b' },
    { bg: '#f5f3ff', color: '#7c3aed', bullet: '#8b5cf6' },
    { bg: '#f0fdfa', color: '#0d9488', bullet: '#14b8a6' },
    { bg: '#fdf2f8', color: '#db2777', bullet: '#ec4899' }
];

const DEFAULT_COLUMNS = [
    { id: 'todo', name: 'A Fazer', colorIdx: 0 },
    { id: 'inprogress', name: 'Em Progresso', colorIdx: 1 },
    { id: 'completed', name: 'Concluído', colorIdx: 2 }
];

const INITIAL_TASKS = [
    { id: 'task-1', title: 'Desenhar Protótipo UI/UX do ClickTrell 🎨', description: 'Criar as telas em alta fidelidade no Figma utilizando a paleta de cores pastéis, definindo o design dos cards, dashboard e sidebar.', status: 'inprogress', priority: 'alta', dueDate: getRelativeDate(1), tag: 'Design', subtasks: [{ id: 'sub-1', text: 'Definir paleta de cores suaves', completed: true }, { id: 'sub-2', text: 'Criar layout do Dashboard', completed: true }, { id: 'sub-3', text: 'Criar views em Kanban e Lista', completed: false }, { id: 'sub-4', text: 'Desenhar modal de tarefas', completed: false }], createdAt: new Date().toISOString() },
    { id: 'task-2', title: 'Refatorar Endpoints da API de Autenticação 🔐', description: 'Revisar a camada de segurança do back-end, aplicar JWT com expiração correta e otimizar queries de login.', status: 'todo', priority: 'alta', dueDate: getRelativeDate(2), tag: 'Backend', subtasks: [{ id: 'sub-5', text: 'Revisar interceptores JWT', completed: false }, { id: 'sub-6', text: 'Adicionar logs de erro avançados', completed: false }], createdAt: new Date().toISOString() },
    { id: 'task-3', title: 'Revisão e Teste do Layout Responsivo 📱', description: 'Garantir que todas as telas se adaptem perfeitamente a dispositivos móveis, tablets e telas widescreen.', status: 'completed', priority: 'media', dueDate: getRelativeDate(-1), tag: 'QA', subtasks: [{ id: 'sub-7', text: 'Testar no Chrome & Safari', completed: true }, { id: 'sub-8', text: 'Ajustar breakpoints CSS do Sidebar', completed: true }, { id: 'sub-9', text: 'Corrigir rolagem lateral no Kanban', completed: true }], createdAt: new Date().toISOString() },
    { id: 'task-4', title: 'Escrever Documentação Técnica do Projeto 📝', description: 'Documentar as diretrizes do sistema de design, funcionamento da SPA e modelo de dados local no README.', status: 'todo', priority: 'media', dueDate: getRelativeDate(5), tag: 'Documentação', subtasks: [{ id: 'sub-10', text: 'Explicar arquitetura CSS', completed: false }, { id: 'sub-11', text: 'Documentar métodos do app.js', completed: false }], createdAt: new Date().toISOString() },
    { id: 'task-5', title: 'Configurar Servidor de Homologação (CI/CD) 🚀', description: 'Configurar rotinas do GitHub Actions para build automático e deploy contínuo em servidor de testes.', status: 'completed', priority: 'alta', dueDate: getRelativeDate(-3), tag: 'DevOps', subtasks: [{ id: 'sub-12', text: 'Escrever arquivo yaml', completed: true }, { id: 'sub-13', text: 'Configurar credenciais da VPS', completed: true }], createdAt: new Date().toISOString() },
    { id: 'task-6', title: 'Planejamento Estratégico da Sprint Q3 📊', description: 'Reunir com os stakeholders para priorizar o roadmap do produto e alinhar as próximas features essenciais.', status: 'inprogress', priority: 'baixa', dueDate: getRelativeDate(10), tag: 'Gestão', subtasks: [{ id: 'sub-14', text: 'Consolidar feedbacks do Q2', completed: true }, { id: 'sub-15', text: 'Estimar esforço com equipe tech', completed: false }], createdAt: new Date().toISOString() }
];

const INITIAL_ACTIVITIES = [
    { id: 'act-1', text: 'Você concluiu a tarefa <strong>"Configurar Servidor de Homologação (CI/CD)"</strong>', time: 'Há 2 horas', type: 'completed' },
    { id: 'act-2', text: 'Você iniciou o desenvolvimento de <strong>"Desenhar Protótipo UI/UX do ClickTrell"</strong>', time: 'Há 3 horas', type: 'inprogress' },
    { id: 'act-3', text: 'Você concluiu a tarefa <strong>"Revisão e Teste do Layout Responsivo"</strong>', time: 'Ontem às 16:45', type: 'completed' }
];

function getRelativeDate(daysOffset) {
    const d = new Date();
    d.setDate(d.getDate() + daysOffset);
    return d.toISOString().split('T')[0];
}

function getColumnById(id) {
    return columns.find(c => c.id === id);
}

function getColumnColor(col) {
    if (!col) return COLUMN_PALETTE[0];
    return COLUMN_PALETTE[col.colorIdx % COLUMN_PALETTE.length];
}

// 2. INICIALIZAÇÃO
document.addEventListener('DOMContentLoaded', () => {
    loadData();
    setupEventListeners();
    setupRouting();
    updateThemeUI();
    renderAll();
    lucide.createIcons();
});

function loadData() {
    const savedTasks = localStorage.getItem('clicktrell_tasks');
    const savedActivities = localStorage.getItem('clicktrell_activities');
    const savedTheme = localStorage.getItem('clicktrell_theme');
    const savedColumns = localStorage.getItem('clicktrell_columns');

    if (savedColumns) {
        columns = JSON.parse(savedColumns);
    } else {
        columns = [...DEFAULT_COLUMNS];
        saveColumns();
    }

    if (savedTasks) {
        tasks = JSON.parse(savedTasks);
    } else {
        tasks = [...INITIAL_TASKS];
        saveTasks();
    }

    if (savedActivities) {
        activities = JSON.parse(savedActivities);
    } else {
        activities = [...INITIAL_ACTIVITIES];
        saveActivities();
    }

    // Inicializa estado de colapso para cada coluna
    columns.forEach(c => {
        if (!(c.id in collapsedGroups)) collapsedGroups[c.id] = false;
    });

    if (savedTheme === 'dark') document.body.classList.add('dark-theme');
    updateHeaderDate();
}

function saveTasks() { localStorage.setItem('clicktrell_tasks', JSON.stringify(tasks)); }
function saveActivities() { localStorage.setItem('clicktrell_activities', JSON.stringify(activities)); }
function saveColumns() { localStorage.setItem('clicktrell_columns', JSON.stringify(columns)); }

function addActivity(text, type = 'blue') {
    const newAct = { id: 'act-' + Date.now(), text, time: 'Agora mesmo', type };
    activities.unshift(newAct);
    if (activities.length > 15) activities.pop();
    saveActivities();
    renderActivities();
    lucide.createIcons();
}

function updateHeaderDate() {
    const dateEl = document.getElementById('current-date');
    if (dateEl) {
        const options = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
        const formatted = new Date().toLocaleDateString('pt-BR', options);
        dateEl.textContent = formatted.charAt(0).toUpperCase() + formatted.slice(1);
    }
}

// 3. EVENT LISTENERS
function setupEventListeners() {
    const themeBtn = document.getElementById('theme-toggle');
    if (themeBtn) {
        themeBtn.addEventListener('click', () => {
            document.body.classList.toggle('dark-theme');
            const isDark = document.body.classList.contains('dark-theme');
            localStorage.setItem('clicktrell_theme', isDark ? 'dark' : 'light');
            updateThemeUI();
        });
    }

    const btnCreateHeader = document.getElementById('btn-create-task-header');
    if (btnCreateHeader) {
        btnCreateHeader.addEventListener('click', () => {
            openAddTaskModal(columns[0] ? columns[0].id : 'todo');
        });
    }

    const btnCloseModal = document.getElementById('btn-close-modal');
    const btnCancelTask = document.getElementById('btn-cancel-task');
    const modalOverlay = document.getElementById('task-modal');
    if (btnCloseModal) btnCloseModal.addEventListener('click', closeModal);
    if (btnCancelTask) btnCancelTask.addEventListener('click', closeModal);
    if (modalOverlay) modalOverlay.addEventListener('click', (e) => { if (e.target === modalOverlay) closeModal(); });

    const taskForm = document.getElementById('task-form');
    if (taskForm) taskForm.addEventListener('submit', handleTaskFormSubmit);

    const btnAddSubtask = document.getElementById('btn-add-subtask');
    if (btnAddSubtask) btnAddSubtask.addEventListener('click', addSubtaskFromModalInput);

    const subtaskAddInput = document.getElementById('subtask-add-input');
    if (subtaskAddInput) {
        subtaskAddInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') { e.preventDefault(); addSubtaskFromModalInput(); }
        });
    }

    const btnClearActivities = document.getElementById('btn-clear-activities');
    if (btnClearActivities) {
        btnClearActivities.addEventListener('click', () => {
            activities = [];
            saveActivities();
            renderActivities();
        });
    }

    const switchKanban = document.getElementById('switch-kanban');
    const switchList = document.getElementById('switch-list');
    const switcherContainer = document.querySelector('.view-switcher');
    if (switchKanban && switchList) {
        switchKanban.addEventListener('click', () => {
            activeView = 'kanban';
            switchKanban.classList.add('active');
            switchList.classList.remove('active');
            switcherContainer.classList.remove('list-active');
            document.getElementById('kanban-view').classList.add('active');
            document.getElementById('list-view').classList.remove('active');
            renderAll();
        });
        switchList.addEventListener('click', () => {
            activeView = 'list';
            switchList.classList.add('active');
            switchKanban.classList.remove('active');
            switcherContainer.classList.add('list-active');
            document.getElementById('list-view').classList.add('active');
            document.getElementById('kanban-view').classList.remove('active');
            renderAll();
        });
    }

    const filterPriority = document.getElementById('filter-priority');
    const filterTag = document.getElementById('filter-tag');
    const globalSearch = document.getElementById('global-search');
    if (filterPriority) filterPriority.addEventListener('change', renderAll);
    if (filterTag) filterTag.addEventListener('change', renderAll);
    if (globalSearch) globalSearch.addEventListener('input', renderAll);

    const btnViewAllCrit = document.getElementById('btn-view-all-critical');
    if (btnViewAllCrit) {
        btnViewAllCrit.addEventListener('click', () => {
            const navTasks = document.getElementById('nav-tasks');
            if (navTasks) navTasks.click();
        });
    }
}

// 4. ROUTING
function setupRouting() {
    const navItems = document.querySelectorAll('.nav-item');
    const sections = document.querySelectorAll('.content-section');
    navItems.forEach(item => {
        item.addEventListener('click', () => {
            navItems.forEach(nav => nav.classList.remove('active'));
            sections.forEach(sec => sec.classList.remove('active'));
            item.classList.add('active');
            const targetSectionId = item.getAttribute('data-target');
            document.getElementById(targetSectionId).classList.add('active');
            activeSection = targetSectionId;
            const greetingTitle = document.getElementById('greeting-title');
            if (greetingTitle) {
                if (targetSectionId === 'dashboard-section') greetingTitle.innerHTML = 'Olá, Alex! 🚀';
                else greetingTitle.innerHTML = 'Minhas Tarefas 📋';
            }
            renderAll();
        });
    });
}

function updateThemeUI() {
    const themeBtn = document.getElementById('theme-toggle');
    if (themeBtn) {
        const isDark = document.body.classList.contains('dark-theme');
        themeBtn.innerHTML = isDark ? '<i data-lucide="moon"></i>' : '<i data-lucide="sun"></i>';
        lucide.createIcons();
    }
}

// 5. RENDER MASTER
function renderAll() {
    populateTagsFilter();
    if (activeSection === 'dashboard-section') {
        renderDashboard();
    } else if (activeSection === 'tasks-section') {
        if (activeView === 'kanban') renderKanbanView();
        else renderListView();
    }
}

function populateTagsFilter() {
    const filterTag = document.getElementById('filter-tag');
    if (!filterTag) return;
    const selectedVal = filterTag.value;
    const allTags = new Set();
    tasks.forEach(t => { if (t.tag && t.tag.trim() !== '') allTags.add(t.tag.trim()); });
    let html = '<option value="all">Todas as Tags</option>';
    allTags.forEach(tag => { html += `<option value="${escapeHtml(tag)}">${escapeHtml(tag)}</option>`; });
    filterTag.innerHTML = html;
    if ([...allTags].includes(selectedVal)) filterTag.value = selectedVal;
    else filterTag.value = 'all';
}

function escapeHtml(str) {
    if (str == null) return '';
    return String(str).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

// 6. DASHBOARD
function renderDashboard() {
    const total = tasks.length;
    // Para dashboard, consideramos a última coluna como "completed" e a do meio como "in progress" se existirem
    const completedColId = columns.length > 0 ? columns[columns.length - 1].id : null;
    const inprogressColId = columns.length > 1 ? columns[Math.floor(columns.length / 2)].id : null;

    const completed = tasks.filter(t => t.status === completedColId).length;
    const pending = tasks.filter(t => t.status === inprogressColId).length;

    document.getElementById('stat-total-tasks').textContent = total;
    document.getElementById('stat-pending-tasks').textContent = pending;
    document.getElementById('stat-completed-tasks').textContent = completed;

    const rate = total > 0 ? Math.round((completed / total) * 100) : 0;
    document.getElementById('stat-productivity-rate').textContent = `${rate}%`;
    document.getElementById('productivity-donut-text').textContent = `${rate}%`;
    const donutSegment = document.getElementById('productivity-donut-segment');
    if (donutSegment) donutSegment.setAttribute('stroke-dasharray', `${rate} ${100 - rate}`);

    const highCount = tasks.filter(t => t.priority === 'alta').length;
    const mediumCount = tasks.filter(t => t.priority === 'media').length;
    const lowCount = tasks.filter(t => t.priority === 'baixa').length;
    document.getElementById('priority-high-count').textContent = `${highCount} ${highCount === 1 ? 'Tarefa' : 'Tarefas'}`;
    document.getElementById('priority-medium-count').textContent = `${mediumCount} ${mediumCount === 1 ? 'Tarefa' : 'Tarefas'}`;
    document.getElementById('priority-low-count').textContent = `${lowCount} ${lowCount === 1 ? 'Tarefa' : 'Tarefas'}`;

    const priorityTotal = highCount + mediumCount + lowCount;
    document.getElementById('priority-high-bar').style.width = `${priorityTotal > 0 ? Math.round((highCount / priorityTotal) * 100) : 0}%`;
    document.getElementById('priority-medium-bar').style.width = `${priorityTotal > 0 ? Math.round((mediumCount / priorityTotal) * 100) : 0}%`;
    document.getElementById('priority-low-bar').style.width = `${priorityTotal > 0 ? Math.round((lowCount / priorityTotal) * 100) : 0}%`;

    renderCriticalTasks();
    renderActivities();
    lucide.createIcons();
}

function renderCriticalTasks() {
    const listEl = document.getElementById('critical-tasks-list');
    if (!listEl) return;
    const completedColId = columns.length > 0 ? columns[columns.length - 1].id : null;
    const todayStr = new Date().toISOString().split('T')[0];
    const critical = tasks.filter(t => {
        if (t.status === completedColId) return false;
        const isOverdue = t.dueDate && t.dueDate < todayStr;
        return t.priority === 'alta' || isOverdue;
    });

    if (critical.length === 0) {
        listEl.innerHTML = `<div class="empty-state"><i data-lucide="sparkles" style="width: 32px; height: 32px; color: var(--text-light); margin-bottom: 8px;"></i><p>Nenhuma tarefa crítica pendente!</p><span>Bom trabalho de organização.</span></div>`;
        return;
    }

    critical.sort((a, b) => (a.dueDate || '').localeCompare(b.dueDate || ''));
    let html = '';
    critical.forEach(task => {
        const isOverdue = task.dueDate && task.dueDate < todayStr;
        const formattedDate = formatDateBR(task.dueDate);
        html += `<div class="critical-task-item">
            <div class="crit-left">
                <span class="crit-title" title="${escapeHtml(task.title)}">${escapeHtml(task.title)}</span>
                <div class="crit-meta">
                    <span class="crit-badge high">Alta</span>
                    ${task.tag ? `<span class="crit-badge tag">${escapeHtml(task.tag)}</span>` : ''}
                    <span class="crit-date ${isOverdue ? 'overdue' : ''}"><i data-lucide="calendar"></i>${formattedDate} ${isOverdue ? '(Atrasada)' : ''}</span>
                </div>
            </div>
            <div class="crit-actions">
                <button class="btn-icon-sm" onclick="quickCompleteTask('${task.id}')" title="Marcar como Concluída"><i data-lucide="check" style="color: var(--completed-bullet);"></i></button>
                <button class="btn-icon-sm" onclick="editTask('${task.id}')" title="Editar Tarefa"><i data-lucide="edit-3"></i></button>
            </div>
        </div>`;
    });
    listEl.innerHTML = html;
}

function renderActivities() {
    const listEl = document.getElementById('recent-activities');
    if (!listEl) return;
    if (activities.length === 0) {
        listEl.innerHTML = `<div class="empty-state"><p>Sem atividades registradas.</p></div>`;
        return;
    }
    let html = '';
    activities.forEach(act => {
        let iconClass = 'blue', iconName = 'info';
        if (act.type === 'completed') { iconClass = 'green'; iconName = 'check'; }
        else if (act.type === 'inprogress') { iconClass = 'orange'; iconName = 'play'; }
        else if (act.type === 'deleted') { iconClass = 'red'; iconName = 'trash-2'; }
        html += `<div class="timeline-item">
            <div class="timeline-icon ${iconClass}"><i data-lucide="${iconName}"></i></div>
            <div class="timeline-content"><p class="timeline-text">${act.text}</p><span class="timeline-time">${act.time}</span></div>
        </div>`;
    });
    listEl.innerHTML = html;
}

// 7. KANBAN VIEW (COLUNAS DINÂMICAS)
function renderKanbanView() {
    const board = document.getElementById('kanban-board');
    if (!board) return;

    const filteredTasks = getFilteredTasks();
    const tasksByCol = {};
    columns.forEach(c => { tasksByCol[c.id] = []; });
    filteredTasks.forEach(t => {
        if (tasksByCol[t.status]) tasksByCol[t.status].push(t);
        else {
            // Tarefa órfã — joga na primeira coluna
            if (columns[0]) {
                t.status = columns[0].id;
                tasksByCol[columns[0].id].push(t);
            }
        }
    });

    let html = '';
    columns.forEach(col => {
        const color = getColumnColor(col);
        const colTasks = tasksByCol[col.id] || [];
        const cardsHtml = colTasks.length > 0
            ? colTasks.map(t => createKanbanCard(t)).join('')
            : `<div class="empty-state empty-col" style="padding: 20px 8px;"><i data-lucide="inbox" style="width: 24px; height: 24px; color: var(--text-light); margin-bottom: 4px;"></i><p style="font-size:11.5px;">Vazia</p><span style="font-size:10px;">Arraste cards ou clique em +</span></div>`;

        html += `<div class="kanban-column" data-column-id="${col.id}">
            <div class="column-header">
                <div class="column-title-wrapper">
                    <h3 class="column-title editable-title" style="background-color: ${color.bg}; color: ${color.color};" ondblclick="startRenameColumn('${col.id}')" title="Duplo-clique para renomear">${escapeHtml(col.name)}</h3>
                    <span class="column-badge">${colTasks.length}</span>
                </div>
                <div class="column-actions">
                    <button class="btn-icon-sm" onclick="toggleColumnMenu(event, '${col.id}')" title="Mais opções"><i data-lucide="more-horizontal"></i></button>
                    <button class="btn-icon-sm" onclick="openAddTaskModal('${col.id}')" title="Nova tarefa"><i data-lucide="plus"></i></button>
                    <div class="column-menu" id="col-menu-${col.id}">
                        <button onclick="startRenameColumn('${col.id}')"><i data-lucide="edit-3"></i> Renomear</button>
                        <button onclick="cycleColumnColor('${col.id}')"><i data-lucide="palette"></i> Mudar cor</button>
                        <button onclick="moveColumnLeft('${col.id}')"><i data-lucide="arrow-left"></i> Mover esquerda</button>
                        <button onclick="moveColumnRight('${col.id}')"><i data-lucide="arrow-right"></i> Mover direita</button>
                        <button onclick="deleteColumn('${col.id}')" class="danger"><i data-lucide="trash-2"></i> Excluir</button>
                    </div>
                </div>
            </div>
            <div class="column-cards" data-column-id="${col.id}">${cardsHtml}</div>
        </div>`;
    });

    // Botão "Adicionar Coluna"
    html += `<div class="kanban-column add-column-wrapper">
        <button class="add-column-btn" onclick="addNewColumn()">
            <i data-lucide="plus"></i>
            <span>Adicionar Coluna</span>
        </button>
    </div>`;

    board.innerHTML = html;
    setupKanbanDragAndDrop();
    setupColumnMenuClose();
    lucide.createIcons();
}

function createKanbanCard(task) {
    const todayStr = new Date().toISOString().split('T')[0];
    const completedColId = columns.length > 0 ? columns[columns.length - 1].id : null;
    const isOverdue = task.dueDate && task.dueDate < todayStr && task.status !== completedColId;
    const formattedDate = formatDateBR(task.dueDate);
    const totalSub = task.subtasks ? task.subtasks.length : 0;
    const completedSub = task.subtasks ? task.subtasks.filter(s => s.completed).length : 0;
    const pctSub = totalSub > 0 ? Math.round((completedSub / totalSub) * 100) : 0;

    let subtaskProgressHtml = '';
    if (totalSub > 0) {
        subtaskProgressHtml = `<div class="card-progress-wrapper" onclick="editTask('${task.id}')">
            <div class="progress-header"><span>Subtarefas</span><span>${completedSub}/${totalSub} (${pctSub}%)</span></div>
            <div class="progress-bar-bg"><div class="progress-bar-fill" style="width: ${pctSub}%;"></div></div>
        </div>`;
    }

    // Card "ativo" se estiver em coluna do meio (não primeira nem última)
    const colIndex = columns.findIndex(c => c.id === task.status);
    const isMiddleCol = colIndex > 0 && colIndex < columns.length - 1;
    const activeClass = isMiddleCol ? 'active-card' : '';
    const isCompleted = task.status === completedColId;
    const avatarUrl = `https://api.dicebear.com/7.x/adventurer/svg?seed=${task.id}`;

    return `<div class="task-card ${activeClass}" draggable="true" data-id="${task.id}" id="card-${task.id}">
        <div class="card-header-row" onclick="editTask('${task.id}')">
            <div class="card-avatar-name">
                <div class="card-avatar"><img src="${avatarUrl}" alt="Avatar"></div>
                <span class="card-name-text" title="${escapeHtml(task.title)}">${escapeHtml(task.title)}</span>
            </div>
            <div class="card-checkbox-wrapper" onclick="event.stopPropagation();">
                <div class="card-checkbox-circle ${isCompleted ? 'checked' : ''}" onclick="toggleTaskStatusDirect('${task.id}')" title="${isCompleted ? 'Reabrir tarefa' : 'Concluir tarefa'}">
                    ${isCompleted ? '<i data-lucide="check"></i>' : ''}
                </div>
            </div>
        </div>
        <div class="card-details-rows" onclick="editTask('${task.id}')">
            <div class="card-detail-item"><i data-lucide="mail"></i><span title="${escapeHtml(task.description || 'Sem descrição')}">${escapeHtml(task.description || 'Nenhuma descrição detalhada.')}</span></div>
            <div class="card-detail-item"><i data-lucide="phone"></i><span class="${isOverdue ? 'overdue' : ''}">Prazo: ${formattedDate} ${isOverdue ? '(Atrasada!)' : ''}</span></div>
            <div class="card-detail-item"><i data-lucide="briefcase"></i><span>Categoria: ${escapeHtml(task.tag || 'Geral')}</span></div>
        </div>
        ${subtaskProgressHtml}
        <div class="card-footer-stats">
            <div class="stat-pill" title="4 comentários"><i data-lucide="message-square"></i><span>4</span></div>
            <div class="stat-pill" title="2 anexos"><i data-lucide="paperclip"></i><span>2</span></div>
            <div class="stat-pill ${isOverdue ? 'overdue' : ''}" title="Prazo Limite"><i data-lucide="calendar"></i><span>${formattedDate}</span></div>
            ${totalSub > 0 ? `<div class="stat-pill" title="Checklist" style="margin-left: auto;"><i data-lucide="check-square"></i><span>${completedSub}/${totalSub}</span></div>` : ''}
        </div>
        <div class="card-actions-row">
            <button class="btn-secondary btn-sm" onclick="editTask('${task.id}')"><i data-lucide="edit-3" style="width: 12px; height: 12px;"></i><span>Editar</span></button>
            <button class="btn-secondary btn-sm" style="color: #ef4444; border-color: rgba(239,68,68,0.2);" onclick="deleteTask('${task.id}')"><i data-lucide="trash-2" style="width: 12px; height: 12px;"></i><span>Excluir</span></button>
        </div>
    </div>`;
}

// 8. LIST VIEW (DINÂMICA)
function renderListView() {
    const wrapper = document.getElementById('list-wrapper');
    if (!wrapper) return;

    const filteredTasks = getFilteredTasks();
    const tasksByCol = {};
    columns.forEach(c => { tasksByCol[c.id] = []; });
    filteredTasks.forEach(t => {
        if (tasksByCol[t.status]) tasksByCol[t.status].push(t);
    });

    let html = '';
    columns.forEach(col => {
        const color = getColumnColor(col);
        const colTasks = tasksByCol[col.id] || [];
        const isCollapsed = collapsedGroups[col.id];
        const rowsHtml = colTasks.length > 0
            ? colTasks.map(t => createListRow(t)).join('')
            : `<div class="empty-state" style="padding:16px;">Nenhuma tarefa nesta coluna.</div>`;

        html += `<div class="list-group ${isCollapsed ? 'collapsed' : ''}" data-column-id="${col.id}">
            <div class="list-group-header" onclick="toggleListGroup('${col.id}')">
                <div class="list-group-title">
                    <i data-lucide="chevron-down" class="group-chevron"></i>
                    <span class="column-title" style="background-color: ${color.bg}; color: ${color.color}; padding: 2px 8px; border-radius: 99px;">${escapeHtml(col.name)}</span>
                    <span class="group-count">${colTasks.length}</span>
                </div>
                <div class="list-group-line"></div>
            </div>
            <div class="list-group-items">${rowsHtml}</div>
        </div>`;
    });
    wrapper.innerHTML = html;
    lucide.createIcons();
}

function toggleListGroup(colId) {
    collapsedGroups[colId] = !collapsedGroups[colId];
    renderListView();
}

function createListRow(task) {
    const todayStr = new Date().toISOString().split('T')[0];
    const completedColId = columns.length > 0 ? columns[columns.length - 1].id : null;
    const isOverdue = task.dueDate && task.dueDate < todayStr && task.status !== completedColId;
    const formattedDate = formatDateBR(task.dueDate);
    const totalSub = task.subtasks ? task.subtasks.length : 0;
    const completedSub = task.subtasks ? task.subtasks.filter(s => s.completed).length : 0;
    const pctSub = totalSub > 0 ? Math.round((completedSub / totalSub) * 100) : 0;
    const isTaskCompleted = task.status === completedColId;

    return `<div class="list-row ${isTaskCompleted ? 'completed' : ''}">
        <div class="list-col-title">
            <div class="list-checkbox ${isTaskCompleted ? 'checked' : ''}" onclick="toggleTaskStatusDirect('${task.id}')">${isTaskCompleted ? '<i data-lucide="check"></i>' : ''}</div>
            <span onclick="editTask('${task.id}')" style="cursor:pointer;" title="${escapeHtml(task.title)}">${escapeHtml(task.title)}</span>
            ${task.tag ? `<span class="tag-pill category" style="margin-left: 6px;">${escapeHtml(task.tag)}</span>` : ''}
        </div>
        <div class="list-col-priority"><span class="tag-pill priority ${task.priority}">${task.priority.toUpperCase()}</span></div>
        <div class="list-col-date ${isOverdue ? 'overdue' : ''}"><i data-lucide="calendar"></i><span>${formattedDate} ${isOverdue ? '(Atrasada)' : ''}</span></div>
        <div class="list-col-progress">
            ${totalSub > 0 ? `<span style="font-size:10.5px; font-weight:700; color:var(--text-muted);">${completedSub}/${totalSub} subtarefas</span><div class="progress-bar-bg" style="width: 100px;"><div class="progress-bar-fill" style="width: ${pctSub}%;"></div></div>` : '<span style="font-size:11px; color:var(--text-light);">-</span>'}
        </div>
        <div class="list-col-actions">
            <button class="btn-icon-sm" onclick="editTask('${task.id}')" title="Editar"><i data-lucide="edit-3" style="width: 14px; height: 14px;"></i></button>
            <button class="btn-icon-sm" onclick="deleteTask('${task.id}')" title="Deletar"><i data-lucide="trash-2" style="width: 14px; height: 14px; color:#ef4444;"></i></button>
        </div>
    </div>`;
}

// 9. DRAG AND DROP (APRIMORADO — POSICIONAMENTO PRECISO)
let draggedCardId = null;
let draggedColumnId = null;

function setupKanbanDragAndDrop() {
    const cards = document.querySelectorAll('.task-card');
    const columnsEls = document.querySelectorAll('.column-cards');

    cards.forEach(card => {
        card.addEventListener('dragstart', (e) => {
            draggedCardId = card.getAttribute('data-id');
            card.classList.add('dragging');
            e.dataTransfer.effectAllowed = 'move';
            e.dataTransfer.setData('text/plain', draggedCardId);
        });
        card.addEventListener('dragend', () => {
            card.classList.remove('dragging');
            document.querySelectorAll('.column-cards').forEach(c => c.classList.remove('drag-over'));
            document.querySelectorAll('.drop-indicator').forEach(d => d.remove());
            draggedCardId = null;
        });
    });

    columnsEls.forEach(colEl => {
        colEl.addEventListener('dragover', (e) => {
            e.preventDefault();
            e.dataTransfer.dropEffect = 'move';
            colEl.classList.add('drag-over');
            showDropIndicator(colEl, e.clientY);
        });
        colEl.addEventListener('dragleave', (e) => {
            // Só remove se realmente saiu (não para um filho)
            if (!colEl.contains(e.relatedTarget)) {
                colEl.classList.remove('drag-over');
                colEl.querySelectorAll('.drop-indicator').forEach(d => d.remove());
            }
        });
        colEl.addEventListener('drop', (e) => {
            e.preventDefault();
            const targetColId = colEl.getAttribute('data-column-id');
            const cardId = draggedCardId || e.dataTransfer.getData('text/plain');
            if (!cardId || !targetColId) return;

            const afterEl = getDragAfterElement(colEl, e.clientY);
            moveTaskWithPosition(cardId, targetColId, afterEl ? afterEl.getAttribute('data-id') : null);
            colEl.classList.remove('drag-over');
            colEl.querySelectorAll('.drop-indicator').forEach(d => d.remove());
        });
    });
}

function getDragAfterElement(container, y) {
    const draggableEls = [...container.querySelectorAll('.task-card:not(.dragging)')];
    return draggableEls.reduce((closest, child) => {
        const box = child.getBoundingClientRect();
        const offset = y - box.top - box.height / 2;
        if (offset < 0 && offset > closest.offset) {
            return { offset, element: child };
        }
        return closest;
    }, { offset: Number.NEGATIVE_INFINITY }).element;
}

function showDropIndicator(container, y) {
    container.querySelectorAll('.drop-indicator').forEach(d => d.remove());
    const afterEl = getDragAfterElement(container, y);
    const indicator = document.createElement('div');
    indicator.className = 'drop-indicator';
    if (afterEl) container.insertBefore(indicator, afterEl);
    else container.appendChild(indicator);
}

function moveTaskWithPosition(taskId, newStatus, beforeTaskId) {
    const task = tasks.find(t => t.id === taskId);
    if (!task) return;
    const oldStatus = task.status;
    task.status = newStatus;

    // Reordena: remove e re-insere na posição correta
    tasks = tasks.filter(t => t.id !== taskId);
    if (beforeTaskId) {
        const idx = tasks.findIndex(t => t.id === beforeTaskId);
        if (idx >= 0) tasks.splice(idx, 0, task);
        else tasks.push(task);
    } else {
        // Inserir ao final dentro da nova coluna — encontra o último com mesmo status
        let lastIdx = -1;
        tasks.forEach((t, i) => { if (t.status === newStatus) lastIdx = i; });
        if (lastIdx >= 0) tasks.splice(lastIdx + 1, 0, task);
        else tasks.push(task);
    }

    saveTasks();

    if (oldStatus !== newStatus) {
        const newCol = getColumnById(newStatus);
        const label = newCol ? newCol.name : newStatus;
        const lastColId = columns.length > 0 ? columns[columns.length - 1].id : null;
        let actType = 'blue';
        if (newStatus === lastColId) actType = 'completed';
        else if (columns.findIndex(c => c.id === newStatus) > 0) actType = 'inprogress';
        addActivity(`Você moveu a tarefa <strong>"${escapeHtml(task.title)}"</strong> para <strong>"${escapeHtml(label)}"</strong>`, actType);
    }
    renderAll();
}

// 10. GESTÃO DE COLUNAS (CRIAR, RENOMEAR, EXCLUIR, REORDENAR, COR)
function addNewColumn() {
    const name = prompt('Nome da nova coluna:', 'Nova Coluna');
    if (!name || !name.trim()) return;
    const id = 'col-' + Date.now();
    const colorIdx = columns.length % COLUMN_PALETTE.length;
    columns.push({ id, name: name.trim(), colorIdx });
    collapsedGroups[id] = false;
    saveColumns();
    addActivity(`Nova coluna criada: <strong>"${escapeHtml(name.trim())}"</strong>`, 'blue');
    renderAll();
}

function startRenameColumn(colId) {
    const col = getColumnById(colId);
    if (!col) return;
    const newName = prompt('Renomear coluna:', col.name);
    if (!newName || !newName.trim()) return;
    const oldName = col.name;
    col.name = newName.trim();
    saveColumns();
    addActivity(`Coluna renomeada: <strong>"${escapeHtml(oldName)}"</strong> → <strong>"${escapeHtml(col.name)}"</strong>`, 'blue');
    renderAll();
}

function deleteColumn(colId) {
    if (columns.length <= 1) {
        alert('Você precisa ter pelo menos uma coluna.');
        return;
    }
    const col = getColumnById(colId);
    if (!col) return;
    const taskCount = tasks.filter(t => t.status === colId).length;
    const msg = taskCount > 0
        ? `Excluir coluna "${col.name}"? As ${taskCount} tarefa(s) serão movidas para "${columns.find(c => c.id !== colId).name}".`
        : `Excluir coluna "${col.name}"?`;
    if (!confirm(msg)) return;

    const fallbackCol = columns.find(c => c.id !== colId);
    tasks.forEach(t => { if (t.status === colId) t.status = fallbackCol.id; });
    columns = columns.filter(c => c.id !== colId);
    delete collapsedGroups[colId];
    saveColumns();
    saveTasks();
    addActivity(`Coluna excluída: <strong>"${escapeHtml(col.name)}"</strong>`, 'deleted');
    renderAll();
}

function cycleColumnColor(colId) {
    const col = getColumnById(colId);
    if (!col) return;
    col.colorIdx = (col.colorIdx + 1) % COLUMN_PALETTE.length;
    saveColumns();
    renderAll();
}

function moveColumnLeft(colId) {
    const idx = columns.findIndex(c => c.id === colId);
    if (idx <= 0) return;
    [columns[idx - 1], columns[idx]] = [columns[idx], columns[idx - 1]];
    saveColumns();
    renderAll();
}

function moveColumnRight(colId) {
    const idx = columns.findIndex(c => c.id === colId);
    if (idx === -1 || idx >= columns.length - 1) return;
    [columns[idx + 1], columns[idx]] = [columns[idx], columns[idx + 1]];
    saveColumns();
    renderAll();
}

function toggleColumnMenu(ev, colId) {
    ev.stopPropagation();
    document.querySelectorAll('.column-menu.open').forEach(m => {
        if (m.id !== `col-menu-${colId}`) m.classList.remove('open');
    });
    const menu = document.getElementById(`col-menu-${colId}`);
    if (menu) menu.classList.toggle('open');
}

function setupColumnMenuClose() {
    document.addEventListener('click', closeColumnMenus, { once: true });
}

function closeColumnMenus() {
    document.querySelectorAll('.column-menu.open').forEach(m => m.classList.remove('open'));
    setupColumnMenuClose();
}

// 11. FILTROS
function getFilteredTasks() {
    const filterPriority = document.getElementById('filter-priority');
    const filterTag = document.getElementById('filter-tag');
    const globalSearch = document.getElementById('global-search');
    const priorityVal = filterPriority ? filterPriority.value : 'all';
    const tagVal = filterTag ? filterTag.value : 'all';
    const searchVal = globalSearch ? globalSearch.value.trim().toLowerCase() : '';

    return tasks.filter(task => {
        if (priorityVal !== 'all' && task.priority !== priorityVal) return false;
        if (tagVal !== 'all' && task.tag !== tagVal) return false;
        if (searchVal !== '') {
            const inTitle = task.title.toLowerCase().includes(searchVal);
            const inDesc = task.description && task.description.toLowerCase().includes(searchVal);
            const inTag = task.tag && task.tag.toLowerCase().includes(searchVal);
            if (!inTitle && !inDesc && !inTag) return false;
        }
        return true;
    });
}

// 12. MODAL CRUD
function populateStatusSelect(selectedStatus) {
    const sel = document.getElementById('task-status-input');
    if (!sel) return;
    sel.innerHTML = columns.map(c => `<option value="${c.id}" ${c.id === selectedStatus ? 'selected' : ''}>${escapeHtml(c.name)}</option>`).join('');
}

function openAddTaskModal(status) {
    if (!status || !getColumnById(status)) {
        status = columns[0] ? columns[0].id : 'todo';
    }
    currentEditTaskId = null;
    currentModalStatusDefault = status;
    document.getElementById('task-id').value = '';
    document.getElementById('task-title-input').value = '';
    document.getElementById('task-desc-input').value = '';
    populateStatusSelect(status);
    document.getElementById('task-priority-input').value = 'media';
    document.getElementById('task-tag-input').value = '';
    document.getElementById('subtask-add-input').value = '';
    const defaultDate = new Date();
    defaultDate.setDate(defaultDate.getDate() + 2);
    document.getElementById('task-date-input').value = defaultDate.toISOString().split('T')[0];
    document.getElementById('modal-task-title').textContent = 'Nova Tarefa';
    document.getElementById('btn-save-task').textContent = 'Salvar Tarefa';
    document.getElementById('modal-subtask-list').innerHTML = '';
    tempSubtasks = [];
    openModal();
}

function editTask(taskId) {
    const task = tasks.find(t => t.id === taskId);
    if (!task) return;
    currentEditTaskId = taskId;
    document.getElementById('task-id').value = task.id;
    document.getElementById('task-title-input').value = task.title;
    document.getElementById('task-desc-input').value = task.description || '';
    populateStatusSelect(task.status);
    document.getElementById('task-priority-input').value = task.priority;
    document.getElementById('task-date-input').value = task.dueDate || '';
    document.getElementById('task-tag-input').value = task.tag || '';
    document.getElementById('subtask-add-input').value = '';
    document.getElementById('modal-task-title').textContent = 'Editar Tarefa';
    document.getElementById('btn-save-task').textContent = 'Salvar Alterações';
    renderModalSubtasks(task.subtasks || []);
    openModal();
}

function openModal() { document.getElementById('task-modal').classList.add('active'); }
function closeModal() {
    document.getElementById('task-modal').classList.remove('active');
    currentEditTaskId = null;
}

let tempSubtasks = [];
function renderModalSubtasks(subtaskList) { tempSubtasks = [...subtaskList]; updateModalSubtaskListUI(); }
function updateModalSubtaskListUI() {
    const listEl = document.getElementById('modal-subtask-list');
    if (!listEl) return;
    listEl.innerHTML = '';
    tempSubtasks.forEach((sub, index) => {
        listEl.innerHTML += `<li class="subtask-item ${sub.completed ? 'checked' : ''}">
            <div class="subtask-item-left">
                <input type="checkbox" ${sub.completed ? 'checked' : ''} onchange="toggleModalSubtaskCheckbox(${index})">
                <span class="subtask-text">${escapeHtml(sub.text)}</span>
            </div>
            <button type="button" class="btn-icon-sm" onclick="removeModalSubtask(${index})" title="Remover"><i data-lucide="x" style="width:13px; height:13px; color:#ef4444;"></i></button>
        </li>`;
    });
    lucide.createIcons();
}

function addSubtaskFromModalInput() {
    const input = document.getElementById('subtask-add-input');
    const text = input.value.trim();
    if (text === '') return;
    tempSubtasks.push({ id: 'sub-' + Date.now() + Math.random().toString(36).substring(2, 6), text, completed: false });
    input.value = '';
    updateModalSubtaskListUI();
}

function toggleModalSubtaskCheckbox(index) {
    if (tempSubtasks[index]) { tempSubtasks[index].completed = !tempSubtasks[index].completed; updateModalSubtaskListUI(); }
}

function removeModalSubtask(index) { tempSubtasks.splice(index, 1); updateModalSubtaskListUI(); }

function handleTaskFormSubmit(e) {
    e.preventDefault();
    const idVal = document.getElementById('task-id').value;
    const titleVal = document.getElementById('task-title-input').value.trim();
    const descVal = document.getElementById('task-desc-input').value.trim();
    const statusVal = document.getElementById('task-status-input').value;
    const priorityVal = document.getElementById('task-priority-input').value;
    const dateVal = document.getElementById('task-date-input').value;
    const tagVal = document.getElementById('task-tag-input').value.trim();
    if (titleVal === '') return;

    const completedColId = columns.length > 0 ? columns[columns.length - 1].id : null;
    let logType = 'blue';
    if (statusVal === completedColId) logType = 'completed';
    else if (columns.findIndex(c => c.id === statusVal) > 0) logType = 'inprogress';

    if (idVal) {
        const index = tasks.findIndex(t => t.id === idVal);
        if (index !== -1) {
            tasks[index].title = titleVal;
            tasks[index].description = descVal;
            tasks[index].status = statusVal;
            tasks[index].priority = priorityVal;
            tasks[index].dueDate = dateVal;
            tasks[index].tag = tagVal;
            tasks[index].subtasks = [...tempSubtasks];
            saveTasks();
            addActivity(`Tarefa editada: <strong>"${escapeHtml(titleVal)}"</strong>`, logType);
        }
    } else {
        const newTask = {
            id: 'task-' + Date.now(),
            title: titleVal, description: descVal, status: statusVal, priority: priorityVal,
            dueDate: dateVal, tag: tagVal, subtasks: [...tempSubtasks], createdAt: new Date().toISOString()
        };
        tasks.unshift(newTask);
        saveTasks();
        addActivity(`Nova tarefa criada: <strong>"${escapeHtml(titleVal)}"</strong>`, logType);
    }
    closeModal();
    renderAll();
}

function deleteTask(taskId) {
    const task = tasks.find(t => t.id === taskId);
    if (!task) return;
    if (confirm(`Tem certeza de que deseja excluir a tarefa "${task.title}"?`)) {
        tasks = tasks.filter(t => t.id !== taskId);
        saveTasks();
        addActivity(`Tarefa excluída: <strong>"${escapeHtml(task.title)}"</strong>`, 'deleted');
        renderAll();
    }
}

function toggleTaskStatusDirect(taskId) {
    const task = tasks.find(t => t.id === taskId);
    if (!task) return;
    const completedColId = columns.length > 0 ? columns[columns.length - 1].id : null;
    const firstColId = columns[0] ? columns[0].id : 'todo';
    if (task.status === completedColId) {
        task.status = firstColId;
        addActivity(`Você reabriu a tarefa <strong>"${escapeHtml(task.title)}"</strong>`, 'blue');
    } else {
        task.status = completedColId;
        if (task.subtasks) task.subtasks.forEach(s => s.completed = true);
        addActivity(`Você concluiu a tarefa <strong>"${escapeHtml(task.title)}"</strong>`, 'completed');
    }
    saveTasks();
    renderAll();
}

function quickCompleteTask(taskId) { toggleTaskStatusDirect(taskId); }

// 13. HELPERS
function formatDateBR(dateString) {
    if (!dateString) return 'Sem prazo';
    const parts = dateString.split('-');
    if (parts.length !== 3) return dateString;
    return `${parts[2]}/${parts[1]}/${parts[0]}`;
}
