/* ============================================
   STUDYFLOW AI - COMPLETE JAVASCRIPT
   Premium Study Dashboard Application
   ============================================ */

// ============================================
// APPLICATION STATE & CONFIGURATION
// ============================================

const APP_CONFIG = {
    POMODORO: {
        FOCUS: 25 * 60,
        SHORT_BREAK: 5 * 60,
        LONG_BREAK: 15 * 60,
        SESSIONS_BEFORE_LONG: 4
    },
    STORAGE_KEYS: {
        TASKS: 'studyflow_tasks',
        EXAMS: 'studyflow_exams',
        POMODORO: 'studyflow_pomodoro',
        SETTINGS: 'studyflow_settings',
        THEME: 'studyflow_theme'
    }
};

const state = {
    tasks: [],
    exams: [],
    pomodoro: {
        timeRemaining: APP_CONFIG.POMODORO.FOCUS,
        isRunning: false,
        mode: 'focus',
        sessionsCompleted: 0,
        todaySessions: 0,
        todayMinutes: 0,
        history: [],
        currentTask: null
    },
    settings: {
        theme: 'dark',
        notifications: true,
        sounds: true
    },
    ui: {
        currentSection: 'dashboard',
        sidebarCollapsed: false,
        currentMonth: new Date()
    },
    charts: {}
};

// ============================================
// UTILITY FUNCTIONS
// ============================================

const utils = {
    generateId() {
        return Date.now().toString(36) + Math.random().toString(36).substr(2);
    },

    formatDate(date, format = 'short') {
        const d = new Date(date);
        const options = format === 'short' 
            ? { month: 'short', day: 'numeric' }
            : { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
        return d.toLocaleDateString('en-US', options);
    },

    formatTime(date) {
        return new Date(date).toLocaleTimeString('en-US', { 
            hour: '2-digit', 
            minute: '2-digit' 
        });
    },

    formatTimer(seconds) {
        const mins = Math.floor(seconds / 60);
        const secs = seconds % 60;
        return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
    },

    getTimeAgo(date) {
        const seconds = Math.floor((new Date() - new Date(date)) / 1000);
        const intervals = [
            { label: 'year', seconds: 31536000 },
            { label: 'month', seconds: 2592000 },
            { label: 'week', seconds: 604800 },
            { label: 'day', seconds: 86400 },
            { label: 'hour', seconds: 3600 },
            { label: 'minute', seconds: 60 }
        ];
        
        for (const interval of intervals) {
            const count = Math.floor(seconds / interval.seconds);
            if (count >= 1) {
                return `${count} ${interval.label}${count > 1 ? 's' : ''} ago`;
            }
        }
        return 'just now';
    },

    getGreeting() {
        const hour = new Date().getHours();
        if (hour < 12) return 'Good morning';
        if (hour < 17) return 'Good afternoon';
        return 'Good evening';
    },

    debounce(func, wait) {
        let timeout;
        return function executedFunction(...args) {
            const later = () => {
                clearTimeout(timeout);
                func(...args);
            };
            clearTimeout(timeout);
            timeout = setTimeout(later, wait);
        };
    },

    getCountdown(targetDate) {
        const now = new Date();
        const target = new Date(targetDate);
        const diff = target - now;
        
        if (diff <= 0) {
            return { days: 0, hours: 0, minutes: 0, seconds: 0, expired: true };
        }
        
        return {
            days: Math.floor(diff / (1000 * 60 * 60 * 24)),
            hours: Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60)),
            minutes: Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60)),
            seconds: Math.floor((diff % (1000 * 60)) / 1000),
            expired: false
        };
    },

    getSubjectColor(subject) {
        const colors = {
            'Mathematics': '#6366f1',
            'Physics': '#3b82f6',
            'Chemistry': '#10b981',
            'Biology': '#22c55e',
            'Computer Science': '#8b5cf6',
            'English': '#ec4899',
            'History': '#f59e0b',
            'Other': '#64748b'
        };
        return colors[subject] || colors['Other'];
    }
};

// ============================================
// STORAGE MANAGER
// ============================================

const storage = {
    save(key, data) {
        try {
            localStorage.setItem(key, JSON.stringify(data));
        } catch (e) {
            console.error('Storage save error:', e);
        }
    },

    load(key) {
        try {
            const data = localStorage.getItem(key);
            return data ? JSON.parse(data) : null;
        } catch (e) {
            console.error('Storage load error:', e);
            return null;
        }
    },

    remove(key) {
        try {
            localStorage.removeItem(key);
        } catch (e) {
            console.error('Storage remove error:', e);
        }
    }
};

// ============================================
// DOM ELEMENTS
// ============================================

const DOM = {
    // Loading
    loadingScreen: document.getElementById('loadingScreen'),
    
    // Sidebar
    sidebar: document.getElementById('sidebar'),
    sidebarToggle: document.getElementById('sidebarToggle'),
    mobileMenuBtn: document.getElementById('mobileMenuBtn'),
    navItems: document.querySelectorAll('.nav-item'),
    themeToggle: document.getElementById('themeToggle'),
    
    // Navbar
    welcomeText: document.getElementById('welcomeText'),
    welcomeDate: document.getElementById('welcomeDate'),
    searchInput: document.getElementById('searchInput'),
    notificationBtn: document.getElementById('notificationBtn'),
    quickAddBtn: document.getElementById('quickAddBtn'),
    
    // Sections
    sections: document.querySelectorAll('.content-section'),
    
    // Dashboard Stats
    totalTasks: document.getElementById('totalTasks'),
    completedTasks: document.getElementById('completedTasks'),
    pendingTasks: document.getElementById('pendingTasks'),
    studyHours: document.getElementById('studyHours'),
    focusSessions: document.getElementById('focusSessions'),
    dayStreak: document.getElementById('dayStreak'),
    taskBadge: document.getElementById('taskBadge'),
    
    // Calendar
    currentMonth: document.getElementById('currentMonth'),
    calendarDays: document.getElementById('calendarDays'),
    prevMonth: document.getElementById('prevMonth'),
    nextMonth: document.getElementById('nextMonth'),
    
    // Productivity Score
    productivityRing: document.getElementById('productivityRing'),
    productivityScore: document.getElementById('productivityScore'),
    taskScore: document.getElementById('taskScore'),
    focusScore: document.getElementById('focusScore'),
    streakScore: document.getElementById('streakScore'),
    
    // Recent Tasks
    recentTasksList: document.getElementById('recentTasksList'),
    
    // Exams Preview
    examsPreviewList: document.getElementById('examsPreviewList'),
    
    // Quote
    quoteText: document.getElementById('quoteText'),
    quoteAuthor: document.getElementById('quoteAuthor'),
    refreshQuote: document.getElementById('refreshQuote'),
    
    // Quick Actions
    quickActions: document.querySelectorAll('.quick-action'),
    
    // Tasks Section
    filterSubject: document.getElementById('filterSubject'),
    filterStatus: document.getElementById('filterStatus'),
    filterPriority: document.getElementById('filterPriority'),
    addTaskBtn: document.getElementById('addTaskBtn'),
    highPriorityTasks: document.getElementById('highPriorityTasks'),
    mediumPriorityTasks: document.getElementById('mediumPriorityTasks'),
    lowPriorityTasks: document.getElementById('lowPriorityTasks'),
    highCount: document.getElementById('highCount'),
    mediumCount: document.getElementById('mediumCount'),
    lowCount: document.getElementById('lowCount'),
    
    // Task Modal
    taskModal: document.getElementById('taskModal'),
    taskModalTitle: document.getElementById('taskModalTitle'),
    taskForm: document.getElementById('taskForm'),
    taskId: document.getElementById('taskId'),
    taskTitle: document.getElementById('taskTitle'),
    taskSubject: document.getElementById('taskSubject'),
    taskPriority: document.getElementById('taskPriority'),
    taskDueDate: document.getElementById('taskDueDate'),
    taskDescription: document.getElementById('taskDescription'),
    closeTaskModal: document.getElementById('closeTaskModal'),
    cancelTask: document.getElementById('cancelTask'),
    
    // Pomodoro Section
    modeTabs: document.querySelectorAll('.mode-tab'),
    timerDisplay: document.getElementById('timerDisplay'),
    timerLabel: document.getElementById('timerLabel'),
    timerProgress: document.getElementById('timerProgress'),
    startPauseTimer: document.getElementById('startPauseTimer'),
    resetTimer: document.getElementById('resetTimer'),
    skipTimer: document.getElementById('skipTimer'),
    todaySessions: document.getElementById('todaySessions'),
    todayMinutes: document.getElementById('todayMinutes'),
    sessionDots: document.getElementById('sessionDots'),
    focusTaskSelect: document.getElementById('focusTaskSelect'),
    focusTip: document.getElementById('focusTip'),
    sessionHistory: document.getElementById('sessionHistory'),
    
    // Exams Section
    examsGrid: document.getElementById('examsGrid'),
    addExamBtn: document.getElementById('addExamBtn'),
    addFirstExam: document.getElementById('addFirstExam'),
    
    // Exam Modal
    examModal: document.getElementById('examModal'),
    examModalTitle: document.getElementById('examModalTitle'),
    examForm: document.getElementById('examForm'),
    examId: document.getElementById('examId'),
    examName: document.getElementById('examName'),
    examSubject: document.getElementById('examSubject'),
    examDate: document.getElementById('examDate'),
    examNotes: document.getElementById('examNotes'),
    closeExamModal: document.getElementById('closeExamModal'),
    cancelExam: document.getElementById('cancelExam'),
    
    // AI Section
    aiSuggestions: document.getElementById('aiSuggestions'),
    insightsGrid: document.getElementById('insightsGrid'),
    
    // Notifications
    notificationPanel: document.getElementById('notificationPanel'),
    notificationList: document.getElementById('notificationList'),
    clearNotifications: document.getElementById('clearNotifications'),
    
    // AI Widget
    aiWidget: document.getElementById('aiWidget'),
    aiWidgetBtn: document.getElementById('aiWidgetBtn'),
    aiWidgetPopup: document.getElementById('aiWidgetPopup'),
    aiWidgetContent: document.getElementById('aiWidgetContent'),
    widgetBadge: document.getElementById('widgetBadge'),
    closeAiPopup: document.getElementById('closeAiPopup'),
    
    // Toast
    toastContainer: document.getElementById('toastContainer'),
    
    // Charts
    weeklyChart: document.getElementById('weeklyChart'),
    subjectChart: document.getElementById('subjectChart'),
    completionChart: document.getElementById('completionChart'),
    trendChart: document.getElementById('trendChart'),
    trendPeriod: document.getElementById('trendPeriod')
};

// ============================================
// QUOTES DATA
// ============================================

const quotes = [
    { text: "The secret of getting ahead is getting started.", author: "Mark Twain" },
    { text: "Success is not final, failure is not fatal: it is the courage to continue that counts.", author: "Winston Churchill" },
    { text: "The only way to do great work is to love what you do.", author: "Steve Jobs" },
    { text: "Education is the most powerful weapon which you can use to change the world.", author: "Nelson Mandela" },
    { text: "The beautiful thing about learning is that nobody can take it away from you.", author: "B.B. King" },
    { text: "The expert in anything was once a beginner.", author: "Helen Hayes" },
    { text: "Don't let what you cannot do interfere with what you can do.", author: "John Wooden" },
    { text: "The mind is not a vessel to be filled, but a fire to be kindled.", author: "Plutarch" },
    { text: "Success is the sum of small efforts repeated day in and day out.", author: "Robert Collier" },
    { text: "The only limit to our realization of tomorrow is our doubts of today.", author: "Franklin D. Roosevelt" },
    { text: "Learning never exhausts the mind.", author: "Leonardo da Vinci" },
    { text: "The future belongs to those who believe in the beauty of their dreams.", author: "Eleanor Roosevelt" },
    { text: "Discipline is the bridge between goals and accomplishment.", author: "Jim Rohn" },
    { text: "An investment in knowledge pays the best interest.", author: "Benjamin Franklin" },
    { text: "The harder you work for something, the greater you'll feel when you achieve it.", author: "Unknown" }
];

// ============================================
// THEME MANAGER
// ============================================

const themeManager = {
    init() {
        const savedTheme = storage.load(APP_CONFIG.STORAGE_KEYS.THEME) || 'dark';
        this.setTheme(savedTheme);
    },

    setTheme(theme) {
        document.documentElement.setAttribute('data-theme', theme);
        state.settings.theme = theme;
        storage.save(APP_CONFIG.STORAGE_KEYS.THEME, theme);
    },

    toggle() {
        const newTheme = state.settings.theme === 'dark' ? 'light' : 'dark';
        this.setTheme(newTheme);
    }
};

// ============================================
// NAVIGATION MANAGER
// ============================================

const navigation = {
    init() {
        this.bindEvents();
        this.updateWelcome();
    },

    bindEvents() {
        // Sidebar toggle
        DOM.sidebarToggle?.addEventListener('click', () => this.toggleSidebar());
        DOM.mobileMenuBtn?.addEventListener('click', () => this.toggleMobileSidebar());
        
        // Navigation items
        DOM.navItems.forEach(item => {
            item.addEventListener('click', (e) => {
                e.preventDefault();
                const section = item.dataset.section;
                this.navigateTo(section);
            });
        });
        
        // Quick actions
        DOM.quickActions.forEach(action => {
            action.addEventListener('click', () => this.handleQuickAction(action.dataset.action));
        });
        
        // View all links
        document.querySelectorAll('.view-all').forEach(link => {
            link.addEventListener('click', (e) => {
                e.preventDefault();
                const section = link.getAttribute('href').replace('#', '');
                this.navigateTo(section);
            });
        });
    },

    navigateTo(section) {
        // Update nav items
        DOM.navItems.forEach(item => {
            item.classList.toggle('active', item.dataset.section === section);
        });
        
        // Update sections
        DOM.sections.forEach(sec => {
            sec.classList.toggle('active', sec.id === section);
        });
        
        state.ui.currentSection = section;
        
        // Close mobile sidebar
        DOM.sidebar.classList.remove('mobile-open');
        
        // Refresh section data
        this.refreshSection(section);
    },

    refreshSection(section) {
        switch (section) {
            case 'dashboard':
                dashboard.refresh();
                break;
            case 'tasks':
                taskManager.renderTasks();
                break;
            case 'pomodoro':
                pomodoro.updateFocusTaskSelect();
                break;
            case 'analytics':
                analytics.initCharts();
                break;
            case 'exams':
                examManager.renderExams();
                break;
            case 'ai-assistant':
                aiAssistant.generateSuggestions();
                break;
        }
    },

    toggleSidebar() {
        DOM.sidebar.classList.toggle('collapsed');
        state.ui.sidebarCollapsed = DOM.sidebar.classList.contains('collapsed');
    },

    toggleMobileSidebar() {
        DOM.sidebar.classList.toggle('mobile-open');
    },

    handleQuickAction(action) {
        switch (action) {
            case 'add-task':
                taskManager.openModal();
                break;
            case 'start-focus':
                this.navigateTo('pomodoro');
                break;
            case 'add-exam':
                this.navigateTo('exams');
                examManager.openModal();
                break;
            case 'view-analytics':
                this.navigateTo('analytics');
                break;
        }
    },

    updateWelcome() {
        const greeting = utils.getGreeting();
        DOM.welcomeText.textContent = `${greeting}! 👋`;
        
        const today = new Date();
        const options = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
        DOM.welcomeDate.textContent = today.toLocaleDateString('en-US', options);
    }
};

// ============================================
// TASK MANAGER
// ============================================

const taskManager = {
    init() {
        this.loadTasks();
        this.bindEvents();
        this.renderTasks();
    },

    bindEvents() {
        DOM.addTaskBtn?.addEventListener('click', () => this.openModal());
        DOM.quickAddBtn?.addEventListener('click', () => this.openModal());
        DOM.closeTaskModal?.addEventListener('click', () => this.closeModal());
        DOM.cancelTask?.addEventListener('click', () => this.closeModal());
        DOM.taskForm?.addEventListener('submit', (e) => this.handleSubmit(e));
        
        // Filters
        DOM.filterSubject?.addEventListener('change', () => this.renderTasks());
        DOM.filterStatus?.addEventListener('change', () => this.renderTasks());
        DOM.filterPriority?.addEventListener('change', () => this.renderTasks());
        
        // Modal overlay click
        DOM.taskModal?.addEventListener('click', (e) => {
            if (e.target === DOM.taskModal) this.closeModal();
        });
        
        // Drag and drop
        this.initDragDrop();
    },

    loadTasks() {
        const savedTasks = storage.load(APP_CONFIG.STORAGE_KEYS.TASKS);
        state.tasks = savedTasks || this.getSampleTasks();
        this.saveTasks();
    },

    saveTasks() {
        storage.save(APP_CONFIG.STORAGE_KEYS.TASKS, state.tasks);
        this.updateStats();
    },

    getSampleTasks() {
        const now = new Date();
        return [
            {
                id: utils.generateId(),
                title: 'Complete Calculus Assignment',
                subject: 'Mathematics',
                priority: 'high',
                dueDate: new Date(now.getTime() + 24 * 60 * 60 * 1000).toISOString(),
                description: 'Chapter 5 problems 1-20',
                completed: false,
                createdAt: now.toISOString()
            },
            {
                id: utils.generateId(),
                title: 'Read Physics Chapter 8',
                subject: 'Physics',
                priority: 'medium',
                dueDate: new Date(now.getTime() + 48 * 60 * 60 * 1000).toISOString(),
                description: 'Focus on electromagnetic waves',
                completed: false,
                createdAt: now.toISOString()
            },
            {
                id: utils.generateId(),
                title: 'Practice Python Coding',
                subject: 'Computer Science',
                priority: 'medium',
                dueDate: new Date(now.getTime() + 72 * 60 * 60 * 1000).toISOString(),
                description: 'Complete 5 LeetCode problems',
                completed: false,
                createdAt: now.toISOString()
            },
            {
                id: utils.generateId(),
                title: 'Review History Notes',
                subject: 'History',
                priority: 'low',
                dueDate: new Date(now.getTime() + 96 * 60 * 60 * 1000).toISOString(),
                description: 'World War II chapter',
                completed: true,
                createdAt: now.toISOString()
            }
        ];
    },

    openModal(taskId = null) {
        DOM.taskModal.classList.add('active');
        
        if (taskId) {
            const task = state.tasks.find(t => t.id === taskId);
            if (task) {
                DOM.taskModalTitle.textContent = 'Edit Task';
                DOM.taskId.value = task.id;
                DOM.taskTitle.value = task.title;
                DOM.taskSubject.value = task.subject;
                DOM.taskPriority.value = task.priority;
                DOM.taskDueDate.value = task.dueDate.slice(0, 16);
                DOM.taskDescription.value = task.description || '';
            }
        } else {
            DOM.taskModalTitle.textContent = 'Add New Task';
            DOM.taskForm.reset();
            DOM.taskId.value = '';
            // Set default due date to tomorrow
            const tomorrow = new Date();
            tomorrow.setDate(tomorrow.getDate() + 1);
            tomorrow.setHours(23, 59, 0, 0);
            DOM.taskDueDate.value = tomorrow.toISOString().slice(0, 16);
        }
        
        DOM.taskTitle.focus();
    },

    closeModal() {
        DOM.taskModal.classList.remove('active');
        DOM.taskForm.reset();
    },

    handleSubmit(e) {
        e.preventDefault();
        
        const taskData = {
            id: DOM.taskId.value || utils.generateId(),
            title: DOM.taskTitle.value.trim(),
            subject: DOM.taskSubject.value,
            priority: DOM.taskPriority.value,
            dueDate: new Date(DOM.taskDueDate.value).toISOString(),
            description: DOM.taskDescription.value.trim(),
            completed: false,
            createdAt: new Date().toISOString()
        };
        
        if (DOM.taskId.value) {
            // Update existing task
            const index = state.tasks.findIndex(t => t.id === DOM.taskId.value);
            if (index !== -1) {
                taskData.completed = state.tasks[index].completed;
                taskData.createdAt = state.tasks[index].createdAt;
                state.tasks[index] = taskData;
                toast.show('Task updated successfully!', 'success');
            }
        } else {
            // Add new task
            state.tasks.unshift(taskData);
            toast.show('Task added successfully!', 'success');
        }
        
        this.saveTasks();
        this.renderTasks();
        this.closeModal();
        dashboard.refresh();
    },

    toggleComplete(taskId) {
        const task = state.tasks.find(t => t.id === taskId);
        if (task) {
            task.completed = !task.completed;
            this.saveTasks();
            this.renderTasks();
            dashboard.refresh();
            
            if (task.completed) {
                confetti({
                    particleCount: 50,
                    spread: 60,
                    origin: { y: 0.7 }
                });
                toast.show('Task completed! 🎉', 'success');
            }
        }
    },

    deleteTask(taskId) {
        state.tasks = state.tasks.filter(t => t.id !== taskId);
        this.saveTasks();
        this.renderTasks();
        dashboard.refresh();
        toast.show('Task deleted', 'info');
    },

    getFilteredTasks() {
        let filtered = [...state.tasks];
        
        const subject = DOM.filterSubject?.value;
        const status = DOM.filterStatus?.value;
        const priority = DOM.filterPriority?.value;
        
        if (subject && subject !== 'all') {
            filtered = filtered.filter(t => t.subject === subject);
        }
        
        if (status && status !== 'all') {
            filtered = filtered.filter(t => 
                status === 'completed' ? t.completed : !t.completed
            );
        }
        
        if (priority && priority !== 'all') {
            filtered = filtered.filter(t => t.priority === priority);
        }
        
        return filtered;
    },

    renderTasks() {
        const filtered = this.getFilteredTasks();
        
        const high = filtered.filter(t => t.priority === 'high');
        const medium = filtered.filter(t => t.priority === 'medium');
        const low = filtered.filter(t => t.priority === 'low');
        
        DOM.highPriorityTasks.innerHTML = this.renderTaskList(high);
        DOM.mediumPriorityTasks.innerHTML = this.renderTaskList(medium);
        DOM.lowPriorityTasks.innerHTML = this.renderTaskList(low);
        
        DOM.highCount.textContent = high.length;
        DOM.mediumCount.textContent = medium.length;
        DOM.lowCount.textContent = low.length;
    },

    renderTaskList(tasks) {
        if (tasks.length === 0) {
            return '<div class="empty-state small"><span>No tasks</span></div>';
        }
        
        return tasks.map(task => this.createTaskCard(task)).join('');
    },

    createTaskCard(task) {
        const isOverdue = new Date(task.dueDate) < new Date() && !task.completed;
        
        return `
            <div class="task-card ${task.completed ? 'completed' : ''}" data-id="${task.id}" draggable="true">
                <div class="task-card-header">
                    <div class="task-card-checkbox ${task.completed ? 'checked' : ''}" 
                         onclick="taskManager.toggleComplete('${task.id}')"></div>
                    <span class="task-card-title">${task.title}</span>
                </div>
                <span class="task-card-subject" style="background: ${utils.getSubjectColor(task.subject)}20; color: ${utils.getSubjectColor(task.subject)}">${task.subject}</span>
                <div class="task-card-footer">
                    <span class="task-card-due ${isOverdue ? 'overdue' : ''}">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                            <circle cx="12" cy="12" r="10"/>
                            <polyline points="12 6 12 12 16 14"/>
                        </svg>
                        ${utils.formatDate(task.dueDate)}
                    </span>
                    <div class="task-card-actions">
                        <button class="task-action-btn" onclick="taskManager.openModal('${task.id}')">
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                                <path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7"/>
                                <path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z"/>
                            </svg>
                        </button>
                        <button class="task-action-btn delete" onclick="taskManager.deleteTask('${task.id}')">
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                                <polyline points="3 6 5 6 21 6"/>
                                <path d="M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a2 2 0 012-2h4a2 2 0 012 2v2"/>
                            </svg>
                        </button>
                    </div>
                </div>
            </div>
        `;
    },

    initDragDrop() {
        const lists = document.querySelectorAll('.tasks-list');
        
        lists.forEach(list => {
            list.addEventListener('dragover', (e) => {
                e.preventDefault();
                const dragging = document.querySelector('.dragging');
                if (dragging) {
                    list.appendChild(dragging);
                }
            });
        });
        
        document.addEventListener('dragstart', (e) => {
            if (e.target.classList.contains('task-card')) {
                e.target.classList.add('dragging');
            }
        });
        
        document.addEventListener('dragend', (e) => {
            if (e.target.classList.contains('task-card')) {
                e.target.classList.remove('dragging');
                const taskId = e.target.dataset.id;
                const newPriority = e.target.closest('.tasks-list').dataset.priority;
                this.updateTaskPriority(taskId, newPriority);
            }
        });
    },

    updateTaskPriority(taskId, priority) {
        const task = state.tasks.find(t => t.id === taskId);
        if (task && task.priority !== priority) {
            task.priority = priority;
            this.saveTasks();
            toast.show('Task priority updated', 'info');
        }
    },

    updateStats() {
        const total = state.tasks.length;
        const completed = state.tasks.filter(t => t.completed).length;
        const pending = total - completed;
        
        DOM.totalTasks.textContent = total;
        DOM.completedTasks.textContent = completed;
        DOM.pendingTasks.textContent = pending;
        DOM.taskBadge.textContent = pending;
    }
};

// ============================================
// POMODORO TIMER
// ============================================

const pomodoro = {
    interval: null,
    circumference: 2 * Math.PI * 170,

    init() {
        this.loadState();
        this.bindEvents();
        this.updateDisplay();
        this.updateSessionDots();
    },

    bindEvents() {
        DOM.startPauseTimer?.addEventListener('click', () => this.toggleTimer());
        DOM.resetTimer?.addEventListener('click', () => this.resetTimer());
        DOM.skipTimer?.addEventListener('click', () => this.skipSession());
        
        DOM.modeTabs.forEach(tab => {
            tab.addEventListener('click', () => this.setMode(tab.dataset.mode));
        });
        
        DOM.focusTaskSelect?.addEventListener('change', () => {
            state.pomodoro.currentTask = DOM.focusTaskSelect.value;
            this.updateFocusTip();
        });
    },

    loadState() {
        const savedState = storage.load(APP_CONFIG.STORAGE_KEYS.POMODORO);
        if (savedState) {
            // Check if it's a new day
            const lastDate = new Date(savedState.lastUpdated || 0).toDateString();
            const today = new Date().toDateString();
            
            if (lastDate === today) {
                state.pomodoro.todaySessions = savedState.todaySessions || 0;
                state.pomodoro.todayMinutes = savedState.todayMinutes || 0;
                state.pomodoro.sessionsCompleted = savedState.sessionsCompleted || 0;
                state.pomodoro.history = savedState.history || [];
            }
        }
        this.updateFocusTaskSelect();
    },

    saveState() {
        storage.save(APP_CONFIG.STORAGE_KEYS.POMODORO, {
            todaySessions: state.pomodoro.todaySessions,
            todayMinutes: state.pomodoro.todayMinutes,
            sessionsCompleted: state.pomodoro.sessionsCompleted,
            history: state.pomodoro.history,
            lastUpdated: new Date().toISOString()
        });
    },

    setMode(mode) {
        state.pomodoro.mode = mode;
        
        DOM.modeTabs.forEach(tab => {
            tab.classList.toggle('active', tab.dataset.mode === mode);
        });
        
        switch (mode) {
            case 'focus':
                state.pomodoro.timeRemaining = APP_CONFIG.POMODORO.FOCUS;
                DOM.timerLabel.textContent = 'Focus Time';
                break;
            case 'short-break':
                state.pomodoro.timeRemaining = APP_CONFIG.POMODORO.SHORT_BREAK;
                DOM.timerLabel.textContent = 'Short Break';
                break;
            case 'long-break':
                state.pomodoro.timeRemaining = APP_CONFIG.POMODORO.LONG_BREAK;
                DOM.timerLabel.textContent = 'Long Break';
                break;
        }
        
        this.stopTimer();
        this.updateDisplay();
    },

    toggleTimer() {
        if (state.pomodoro.isRunning) {
            this.stopTimer();
        } else {
            this.startTimer();
        }
    },

    startTimer() {
        state.pomodoro.isRunning = true;
        this.updatePlayPauseButton();
        
        this.interval = setInterval(() => {
            state.pomodoro.timeRemaining--;
            this.updateDisplay();
            
            if (state.pomodoro.timeRemaining <= 0) {
                this.completeSession();
            }
        }, 1000);
    },

    stopTimer() {
        state.pomodoro.isRunning = false;
        this.updatePlayPauseButton();
        
        if (this.interval) {
            clearInterval(this.interval);
            this.interval = null;
        }
    },

    resetTimer() {
        this.stopTimer();
        this.setMode(state.pomodoro.mode);
    },

    skipSession() {
        this.completeSession();
    },

    completeSession() {
        this.stopTimer();
        
        if (state.pomodoro.mode === 'focus') {
            state.pomodoro.sessionsCompleted++;
            state.pomodoro.todaySessions++;
            state.pomodoro.todayMinutes += 25;
            
            // Add to history
            const task = state.tasks.find(t => t.id === state.pomodoro.currentTask);
            state.pomodoro.history.unshift({
                id: utils.generateId(),
                task: task ? task.title : 'General Focus',
                duration: 25,
                completedAt: new Date().toISOString()
            });
            
            // Keep only last 10 sessions
            if (state.pomodoro.history.length > 10) {
                state.pomodoro.history = state.pomodoro.history.slice(0, 10);
            }
            
            this.saveState();
            this.updateStats();
            this.updateSessionDots();
            this.renderHistory();
            
            // Confetti celebration
            confetti({
                particleCount: 100,
                spread: 70,
                origin: { y: 0.6 }
            });
            
            toast.show('Focus session completed! 🎯', 'success');
            
            // Auto switch to break
            const nextMode = state.pomodoro.sessionsCompleted % APP_CONFIG.POMODORO.SESSIONS_BEFORE_LONG === 0
                ? 'long-break'
                : 'short-break';
            this.setMode(nextMode);
        } else {
            toast.show('Break time over! Ready to focus? 💪', 'info');
            this.setMode('focus');
        }
        
        // Play notification sound (browser notification)
        this.notify();
    },

    notify() {
        if ('Notification' in window && Notification.permission === 'granted') {
            new Notification('StudyFlow', {
                body: state.pomodoro.mode === 'focus' 
                    ? 'Focus session completed!' 
                    : 'Break is over!',
                icon: '/favicon.ico'
            });
        }
    },

    updateDisplay() {
        DOM.timerDisplay.textContent = utils.formatTimer(state.pomodoro.timeRemaining);
        
        // Update progress ring
        const totalTime = state.pomodoro.mode === 'focus' 
            ? APP_CONFIG.POMODORO.FOCUS
            : state.pomodoro.mode === 'short-break'
                ? APP_CONFIG.POMODORO.SHORT_BREAK
                : APP_CONFIG.POMODORO.LONG_BREAK;
        
        const progress = (totalTime - state.pomodoro.timeRemaining) / totalTime;
        const offset = this.circumference * (1 - progress);
        
        if (DOM.timerProgress) {
            DOM.timerProgress.style.strokeDasharray = this.circumference;
            DOM.timerProgress.style.strokeDashoffset = offset;
        }
    },

    updatePlayPauseButton() {
        const playIcon = DOM.startPauseTimer?.querySelector('.play-icon');
        const pauseIcon = DOM.startPauseTimer?.querySelector('.pause-icon');
        
        if (playIcon && pauseIcon) {
            playIcon.classList.toggle('hidden', state.pomodoro.isRunning);
            pauseIcon.classList.toggle('hidden', !state.pomodoro.isRunning);
        }
    },

    updateStats() {
        DOM.todaySessions.textContent = state.pomodoro.todaySessions;
        DOM.todayMinutes.textContent = state.pomodoro.todayMinutes;
        DOM.focusSessions.textContent = state.pomodoro.todaySessions;
        
        // Update study hours
        const hours = Math.floor(state.pomodoro.todayMinutes / 60);
        const mins = state.pomodoro.todayMinutes % 60;
        DOM.studyHours.textContent = hours > 0 ? `${hours}h ${mins}m` : `${mins}m`;
    },

    updateSessionDots() {
        const dots = DOM.sessionDots?.querySelectorAll('.session-dot');
        const sessionsInCycle = state.pomodoro.sessionsCompleted % 4;
        
        dots?.forEach((dot, index) => {
            dot.classList.toggle('completed', index < sessionsInCycle);
        });
    },

    updateFocusTaskSelect() {
        const pendingTasks = state.tasks.filter(t => !t.completed);
        
        if (DOM.focusTaskSelect) {
            DOM.focusTaskSelect.innerHTML = '<option value="">Select a task...</option>';
            pendingTasks.forEach(task => {
                DOM.focusTaskSelect.innerHTML += `
                    <option value="${task.id}">${task.title}</option>
                `;
            });
        }
    },

    updateFocusTip() {
        if (DOM.focusTip) {
            if (state.pomodoro.currentTask) {
                const task = state.tasks.find(t => t.id === state.pomodoro.currentTask);
                DOM.focusTip.textContent = task 
                    ? `Focus on: ${task.title}` 
                    : 'Select a task to focus on during your session';
            } else {
                DOM.focusTip.textContent = 'Select a task to focus on during your session';
            }
        }
    },

    renderHistory() {
        if (!DOM.sessionHistory) return;
        
        if (state.pomodoro.history.length === 0) {
            DOM.sessionHistory.innerHTML = '<li class="empty-state small">No sessions today</li>';
            return;
        }
        
        DOM.sessionHistory.innerHTML = state.pomodoro.history.slice(0, 5).map(session => `
            <li class="history-item">
                <div class="history-icon">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <polyline points="20 6 9 17 4 12"/>
                    </svg>
                </div>
                <div class="history-info">
                    <span class="history-task">${session.task}</span>
                    <span class="history-time">${utils.getTimeAgo(session.completedAt)}</span>
                </div>
            </li>
        `).join('');
    }
};

// ============================================
// EXAM MANAGER
// ============================================

const examManager = {
    countdownIntervals: [],

    init() {
        this.loadExams();
        this.bindEvents();
        this.renderExams();
        this.startCountdowns();
    },

    bindEvents() {
        DOM.addExamBtn?.addEventListener('click', () => this.openModal());
        DOM.addFirstExam?.addEventListener('click', () => this.openModal());
        DOM.closeExamModal?.addEventListener('click', () => this.closeModal());
        DOM.cancelExam?.addEventListener('click', () => this.closeModal());
        DOM.examForm?.addEventListener('submit', (e) => this.handleSubmit(e));
        
        DOM.examModal?.addEventListener('click', (e) => {
            if (e.target === DOM.examModal) this.closeModal();
        });
    },

    loadExams() {
        const savedExams = storage.load(APP_CONFIG.STORAGE_KEYS.EXAMS);
        state.exams = savedExams || this.getSampleExams();
        this.saveExams();
    },

    saveExams() {
        storage.save(APP_CONFIG.STORAGE_KEYS.EXAMS, state.exams);
    },

    getSampleExams() {
        const now = new Date();
        return [
            {
                id: utils.generateId(),
                name: 'Calculus Final Exam',
                subject: 'Mathematics',
                date: new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000).toISOString(),
                notes: 'Chapters 1-10, focus on integration techniques',
                createdAt: now.toISOString()
            },
            {
                id: utils.generateId(),
                name: 'Physics Midterm',
                subject: 'Physics',
                date: new Date(now.getTime() + 3 * 24 * 60 * 60 * 1000).toISOString(),
                notes: 'Mechanics and Thermodynamics',
                createdAt: now.toISOString()
            },
            {
                id: utils.generateId(),
                name: 'Programming Assessment',
                subject: 'Computer Science',
                date: new Date(now.getTime() + 14 * 24 * 60 * 60 * 1000).toISOString(),
                notes: 'Data structures and algorithms',
                createdAt: now.toISOString()
            }
        ];
    },

    openModal(examId = null) {
        DOM.examModal.classList.add('active');
        
        if (examId) {
            const exam = state.exams.find(e => e.id === examId);
            if (exam) {
                DOM.examModalTitle.textContent = 'Edit Exam';
                DOM.examId.value = exam.id;
                DOM.examName.value = exam.name;
                DOM.examSubject.value = exam.subject;
                DOM.examDate.value = exam.date.slice(0, 16);
                DOM.examNotes.value = exam.notes || '';
            }
        } else {
            DOM.examModalTitle.textContent = 'Add New Exam';
            DOM.examForm.reset();
            DOM.examId.value = '';
        }
        
        DOM.examName.focus();
    },

    closeModal() {
        DOM.examModal.classList.remove('active');
        DOM.examForm.reset();
    },

    handleSubmit(e) {
        e.preventDefault();
        
        const examData = {
            id: DOM.examId.value || utils.generateId(),
            name: DOM.examName.value.trim(),
            subject: DOM.examSubject.value,
            date: new Date(DOM.examDate.value).toISOString(),
            notes: DOM.examNotes.value.trim(),
            createdAt: new Date().toISOString()
        };
        
        if (DOM.examId.value) {
            const index = state.exams.findIndex(e => e.id === DOM.examId.value);
            if (index !== -1) {
                examData.createdAt = state.exams[index].createdAt;
                state.exams[index] = examData;
                toast.show('Exam updated successfully!', 'success');
            }
        } else {
            state.exams.push(examData);
            toast.show('Exam added successfully!', 'success');
        }
        
        this.saveExams();
        this.renderExams();
        this.closeModal();
        dashboard.refresh();
    },

    deleteExam(examId) {
        state.exams = state.exams.filter(e => e.id !== examId);
        this.saveExams();
        this.renderExams();
        dashboard.refresh();
        toast.show('Exam deleted', 'info');
    },

    renderExams() {
        // Clear existing intervals
        this.countdownIntervals.forEach(i => clearInterval(i));
        this.countdownIntervals = [];
        
        // Sort by date
        const sortedExams = [...state.exams].sort((a, b) => 
            new Date(a.date) - new Date(b.date)
        );
        
        // Filter out past exams
        const upcomingExams = sortedExams.filter(e => new Date(e.date) > new Date());
        
        if (upcomingExams.length === 0) {
            DOM.examsGrid.innerHTML = `
                <div class="empty-state-card">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <rect x="3" y="4" width="18" height="18" rx="2"/>
                        <line x1="16" y1="2" x2="16" y2="6"/>
                        <line x1="8" y1="2" x2="8" y2="6"/>
                        <line x1="3" y1="10" x2="21" y2="10"/>
                    </svg>
                    <h3>No Exams Scheduled</h3>
                    <p>Add your upcoming exams to track countdowns and stay prepared.</p>
                    <button class="btn-primary" onclick="examManager.openModal()">Add Your First Exam</button>
                </div>
            `;
            return;
        }
        
        DOM.examsGrid.innerHTML = upcomingExams.map(exam => 
            this.createExamCard(exam)
        ).join('');
        
        this.startCountdowns();
    },

    createExamCard(exam) {
        const countdown = utils.getCountdown(exam.date);
        const urgencyClass = countdown.days <= 3 ? 'critical' : countdown.days <= 7 ? 'soon' : 'upcoming';
        const urgencyText = countdown.days <= 3 ? 'Critical' : countdown.days <= 7 ? 'Coming Soon' : 'Upcoming';
        
        return `
            <div class="exam-card ${countdown.days <= 3 ? 'urgent' : ''}" data-id="${exam.id}">
                <div class="exam-header">
                    <span class="exam-subject-tag" style="background: ${utils.getSubjectColor(exam.subject)}20; color: ${utils.getSubjectColor(exam.subject)}">${exam.subject}</span>
                    <div class="exam-actions">
                        <button class="exam-action-btn" onclick="examManager.openModal('${exam.id}')">
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                                <path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7"/>
                                <path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z"/>
                            </svg>
                        </button>
                        <button class="exam-action-btn delete" onclick="examManager.deleteExam('${exam.id}')">
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                                <polyline points="3 6 5 6 21 6"/>
                                <path d="M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a2 2 0 012-2h4a2 2 0 012 2v2"/>
                            </svg>
                        </button>
                    </div>
                </div>
                <h3 class="exam-name">${exam.name}</h3>
                <p class="exam-date">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <rect x="3" y="4" width="18" height="18" rx="2"/>
                        <line x1="16" y1="2" x2="16" y2="6"/>
                        <line x1="8" y1="2" x2="8" y2="6"/>
                        <line x1="3" y1="10" x2="21" y2="10"/>
                    </svg>
                    ${utils.formatDate(exam.date, 'long')} at ${utils.formatTime(exam.date)}
                </p>
                <div class="exam-countdown" data-exam-id="${exam.id}">
                    <div class="countdown-item">
                        <span class="countdown-value" data-days>${countdown.days}</span>
                        <span class="countdown-label">Days</span>
                    </div>
                    <div class="countdown-item">
                        <span class="countdown-value" data-hours>${countdown.hours}</span>
                        <span class="countdown-label">Hours</span>
                    </div>
                    <div class="countdown-item">
                        <span class="countdown-value" data-minutes>${countdown.minutes}</span>
                        <span class="countdown-label">Mins</span>
                    </div>
                    <div class="countdown-item">
                        <span class="countdown-value" data-seconds>${countdown.seconds}</span>
                        <span class="countdown-label">Secs</span>
                    </div>
                </div>
                <div class="exam-urgency">
                    <span class="urgency-indicator ${urgencyClass}"></span>
                    <span>${urgencyText}</span>
                </div>
            </div>
        `;
    },

    startCountdowns() {
        state.exams.forEach(exam => {
            const interval = setInterval(() => {
                const countdownEl = document.querySelector(`[data-exam-id="${exam.id}"]`);
                if (!countdownEl) {
                    clearInterval(interval);
                    return;
                }
                
                const countdown = utils.getCountdown(exam.date);
                
                if (countdown.expired) {
                    clearInterval(interval);
                    return;
                }
                
                countdownEl.querySelector('[data-days]').textContent = countdown.days;
                countdownEl.querySelector('[data-hours]').textContent = countdown.hours;
                countdownEl.querySelector('[data-minutes]').textContent = countdown.minutes;
                countdownEl.querySelector('[data-seconds]').textContent = countdown.seconds;
            }, 1000);
            
            this.countdownIntervals.push(interval);
        });
    }
};

// ============================================
// DASHBOARD
// ============================================

const dashboard = {
    init() {
        this.initCalendar();
        this.refresh();
        this.loadQuote();
    },

    refresh() {
        this.updateStats();
        this.updateProductivityScore();
        this.renderRecentTasks();
        this.renderExamsPreview();
        this.updateCalendar();
    },

    updateStats() {
        taskManager.updateStats();
        pomodoro.updateStats();
        
        // Calculate streak (simplified)
        const streak = this.calculateStreak();
        DOM.dayStreak.textContent = streak;
    },

    calculateStreak() {
        // Simplified streak calculation
        const savedStreak = storage.load('studyflow_streak') || { count: 0, lastActive: null };
        const today = new Date().toDateString();
        const yesterday = new Date(Date.now() - 86400000).toDateString();
        
        if (savedStreak.lastActive === today) {
            return savedStreak.count;
        } else if (savedStreak.lastActive === yesterday) {
            const newStreak = { count: savedStreak.count + 1, lastActive: today };
            storage.save('studyflow_streak', newStreak);
            return newStreak.count;
        } else if (state.pomodoro.todaySessions > 0 || state.tasks.some(t => t.completed)) {
            const newStreak = { count: 1, lastActive: today };
            storage.save('studyflow_streak', newStreak);
            return 1;
        }
        return 0;
    },

    updateProductivityScore() {
        const total = state.tasks.length;
        const completed = state.tasks.filter(t => t.completed).length;
        const taskScore = total > 0 ? Math.round((completed / total) * 100) : 0;
        
        const focusGoal = 4; // Daily focus session goal
        const focusScore = Math.min(100, Math.round((state.pomodoro.todaySessions / focusGoal) * 100));
        
        const streakGoal = 7;
        const streak = this.calculateStreak();
        const streakScoreVal = Math.min(100, Math.round((streak / streakGoal) * 100));
        
        const overallScore = Math.round((taskScore + focusScore + streakScoreVal) / 3);
        
        // Update UI
        DOM.productivityScore.textContent = overallScore;
        DOM.taskScore.textContent = `${taskScore}%`;
        DOM.focusScore.textContent = `${focusScore}%`;
        DOM.streakScore.textContent = `${streakScoreVal}%`;
        
        // Update ring
        const circumference = 2 * Math.PI * 80;
        const offset = circumference - (overallScore / 100) * circumference;
        
        if (DOM.productivityRing) {
            DOM.productivityRing.style.strokeDasharray = circumference;
            DOM.productivityRing.style.strokeDashoffset = offset;
        }
    },

    renderRecentTasks() {
        const recentTasks = state.tasks
            .filter(t => !t.completed)
            .sort((a, b) => new Date(a.dueDate) - new Date(b.dueDate))
            .slice(0, 5);
        
        if (recentTasks.length === 0) {
            DOM.recentTasksList.innerHTML = `
                <li class="empty-state">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/>
                        <polyline points="14 2 14 8 20 8"/>
                        <line x1="12" y1="18" x2="12" y2="12"/>
                        <line x1="9" y1="15" x2="15" y2="15"/>
                    </svg>
                    <span>No tasks yet. Add your first task!</span>
                </li>
            `;
            return;
        }
        
        DOM.recentTasksList.innerHTML = recentTasks.map(task => `
            <li class="recent-task-item">
                <div class="task-checkbox ${task.completed ? 'checked' : ''}" 
                     onclick="taskManager.toggleComplete('${task.id}')"></div>
                <div class="task-info">
                    <span class="task-title">${task.title}</span>
                    <div class="task-meta">
                        <span class="task-subject">${task.subject}</span>
                        <span class="task-due">
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                                <circle cx="12" cy="12" r="10"/>
                                <polyline points="12 6 12 12 16 14"/>
                            </svg>
                            ${utils.formatDate(task.dueDate)}
                        </span>
                    </div>
                </div>
                <span class="task-priority-indicator ${task.priority}"></span>
            </li>
        `).join('');
    },

    renderExamsPreview() {
        const upcomingExams = state.exams
            .filter(e => new Date(e.date) > new Date())
            .sort((a, b) => new Date(a.date) - new Date(b.date))
            .slice(0, 3);
        
        if (upcomingExams.length === 0) {
            DOM.examsPreviewList.innerHTML = `
                <div class="empty-state">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <rect x="3" y="4" width="18" height="18" rx="2"/>
                        <line x1="16" y1="2" x2="16" y2="6"/>
                        <line x1="8" y1="2" x2="8" y2="6"/>
                        <line x1="3" y1="10" x2="21" y2="10"/>
                    </svg>
                    <span>No upcoming exams</span>
                </div>
            `;
            return;
        }
        
        DOM.examsPreviewList.innerHTML = upcomingExams.map(exam => {
            const countdown = utils.getCountdown(exam.date);
            const isUrgent = countdown.days <= 3;
            
            return `
                <div class="exam-preview-item ${isUrgent ? 'urgent' : ''}">
                    <span class="exam-preview-name">${exam.name}</span>
                    <span class="exam-preview-countdown">
                        ${countdown.days} days, ${countdown.hours} hours left
                    </span>
                </div>
            `;
        }).join('');
    },

    initCalendar() {
        DOM.prevMonth?.addEventListener('click', () => {
            state.ui.currentMonth.setMonth(state.ui.currentMonth.getMonth() - 1);
            this.updateCalendar();
        });
        
        DOM.nextMonth?.addEventListener('click', () => {
            state.ui.currentMonth.setMonth(state.ui.currentMonth.getMonth() + 1);
            this.updateCalendar();
        });
    },

    updateCalendar() {
        const current = state.ui.currentMonth;
        const year = current.getFullYear();
        const month = current.getMonth();
        
        // Update month display
        DOM.currentMonth.textContent = current.toLocaleDateString('en-US', { 
            month: 'long', 
            year: 'numeric' 
        });
        
        // Get first day of month and total days
        const firstDay = new Date(year, month, 1).getDay();
        const daysInMonth = new Date(year, month + 1, 0).getDate();
        const daysInPrevMonth = new Date(year, month, 0).getDate();
        
        // Get task dates for this month
        const taskDates = state.tasks.map(t => 
            new Date(t.dueDate).toDateString()
        );
        
        const today = new Date();
        let html = '';
        
        // Previous month days
        for (let i = firstDay - 1; i >= 0; i--) {
            html += `<span class="calendar-day other-month">${daysInPrevMonth - i}</span>`;
        }
        
        // Current month days
        for (let day = 1; day <= daysInMonth; day++) {
            const date = new Date(year, month, day);
            const isToday = date.toDateString() === today.toDateString();
            const hasTasks = taskDates.includes(date.toDateString());
            
            html += `<span class="calendar-day ${isToday ? 'today' : ''} ${hasTasks ? 'has-tasks' : ''}">${day}</span>`;
        }
        
        // Next month days
        const totalCells = 42;
        const remainingCells = totalCells - (firstDay + daysInMonth);
        for (let day = 1; day <= remainingCells; day++) {
            html += `<span class="calendar-day other-month">${day}</span>`;
        }
        
        DOM.calendarDays.innerHTML = html;
    },

    loadQuote() {
        const randomQuote = quotes[Math.floor(Math.random() * quotes.length)];
        this.displayQuote(randomQuote);
        
        DOM.refreshQuote?.addEventListener('click', () => {
            const newQuote = quotes[Math.floor(Math.random() * quotes.length)];
            this.displayQuote(newQuote);
        });
    },

    displayQuote(quote) {
        DOM.quoteText.style.opacity = '0';
        DOM.quoteAuthor.style.opacity = '0';
        
        setTimeout(() => {
            DOM.quoteText.textContent = `"${quote.text}"`;
            DOM.quoteAuthor.textContent = `— ${quote.author}`;
            DOM.quoteText.style.opacity = '1';
            DOM.quoteAuthor.style.opacity = '1';
        }, 300);
    }
};

// ============================================
// ANALYTICS
// ============================================

const analytics = {
    init() {
        this.initCharts();
        DOM.trendPeriod?.addEventListener('change', () => this.updateTrendChart());
    },

    initCharts() {
        this.createWeeklyChart();
        this.createSubjectChart();
        this.createCompletionChart();
        this.createTrendChart();
    },

    createWeeklyChart() {
        const ctx = DOM.weeklyChart?.getContext('2d');
        if (!ctx) return;
        
        if (state.charts.weekly) {
            state.charts.weekly.destroy();
        }
        
        const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
        const data = this.generateWeeklyData();
        
        state.charts.weekly = new Chart(ctx, {
            type: 'bar',
            data: {
                labels: days,
                datasets: [{
                    label: 'Study Hours',
                    data: data,
                    backgroundColor: 'rgba(99, 102, 241, 0.5)',
                    borderColor: 'rgba(99, 102, 241, 1)',
                    borderWidth: 2,
                    borderRadius: 8,
                    borderSkipped: false
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: { display: false }
                },
                scales: {
                    y: {
                        beginAtZero: true,
                        grid: { color: 'rgba(255, 255, 255, 0.1)' },
                        ticks: { color: 'rgba(255, 255, 255, 0.7)' }
                    },
                    x: {
                        grid: { display: false },
                        ticks: { color: 'rgba(255, 255, 255, 0.7)' }
                    }
                }
            }
        });
    },

    createSubjectChart() {
        const ctx = DOM.subjectChart?.getContext('2d');
        if (!ctx) return;
        
        if (state.charts.subject) {
            state.charts.subject.destroy();
        }
        
        const subjectData = this.calculateSubjectDistribution();
        
        state.charts.subject = new Chart(ctx, {
            type: 'doughnut',
            data: {
                labels: Object.keys(subjectData),
                datasets: [{
                    data: Object.values(subjectData),
                    backgroundColor: [
                        '#6366f1', '#3b82f6', '#10b981', 
                        '#22c55e', '#8b5cf6', '#ec4899', 
                        '#f59e0b', '#64748b'
                    ],
                    borderWidth: 0
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        position: 'bottom',
                        labels: { color: 'rgba(255, 255, 255, 0.7)' }
                    }
                },
                cutout: '70%'
            }
        });
    },

    createCompletionChart() {
        const ctx = DOM.completionChart?.getContext('2d');
        if (!ctx) return;
        
        if (state.charts.completion) {
            state.charts.completion.destroy();
        }
        
        const completed = state.tasks.filter(t => t.completed).length;
        const pending = state.tasks.filter(t => !t.completed).length;
        
        state.charts.completion = new Chart(ctx, {
            type: 'doughnut',
            data: {
                labels: ['Completed', 'Pending'],
                datasets: [{
                    data: [completed, pending],
                    backgroundColor: ['#10b981', '#f59e0b'],
                    borderWidth: 0
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        position: 'bottom',
                        labels: { color: 'rgba(255, 255, 255, 0.7)' }
                    }
                },
                cutout: '70%'
            }
        });
    },

    createTrendChart() {
        const ctx = DOM.trendChart?.getContext('2d');
        if (!ctx) return;
        
        if (state.charts.trend) {
            state.charts.trend.destroy();
        }
        
        const days = 7;
        const labels = this.generateDateLabels(days);
        const data = this.generateTrendData(days);
        
        state.charts.trend = new Chart(ctx, {
            type: 'line',
            data: {
                labels: labels,
                datasets: [{
                    label: 'Productivity Score',
                    data: data,
                    borderColor: '#6366f1',
                    backgroundColor: 'rgba(99, 102, 241, 0.1)',
                    fill: true,
                    tension: 0.4,
                    pointBackgroundColor: '#6366f1',
                    pointBorderColor: '#fff',
                    pointBorderWidth: 2
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: { display: false }
                },
                scales: {
                    y: {
                        beginAtZero: true,
                        max: 100,
                        grid: { color: 'rgba(255, 255, 255, 0.1)' },
                        ticks: { color: 'rgba(255, 255, 255, 0.7)' }
                    },
                    x: {
                        grid: { display: false },
                        ticks: { color: 'rgba(255, 255, 255, 0.7)' }
                    }
                }
            }
        });
    },

    updateTrendChart() {
        const days = parseInt(DOM.trendPeriod?.value) || 7;
        const labels = this.generateDateLabels(days);
        const data = this.generateTrendData(days);
        
        if (state.charts.trend) {
            state.charts.trend.data.labels = labels;
            state.charts.trend.data.datasets[0].data = data;
            state.charts.trend.update();
        }
    },

    generateWeeklyData() {
        // Generate realistic sample data based on pomodoro sessions
        const baseHours = state.pomodoro.todayMinutes / 60;
        return [
            Math.round((baseHours * 0.8 + Math.random() * 2) * 10) / 10,
            Math.round((baseHours * 1.2 + Math.random() * 2) * 10) / 10,
            Math.round((baseHours * 0.9 + Math.random() * 2) * 10) / 10,
            Math.round((baseHours * 1.1 + Math.random() * 2) * 10) / 10,
            Math.round((baseHours * 1.3 + Math.random() * 2) * 10) / 10,
            Math.round((baseHours * 0.6 + Math.random() * 1.5) * 10) / 10,
            Math.round((baseHours * 0.5 + Math.random() * 1) * 10) / 10
        ];
    },

    calculateSubjectDistribution() {
        const distribution = {};
        state.tasks.forEach(task => {
            distribution[task.subject] = (distribution[task.subject] || 0) + 1;
        });
        
        if (Object.keys(distribution).length === 0) {
            distribution['No Tasks'] = 1;
        }
        
        return distribution;
    },

    generateDateLabels(days) {
        const labels = [];
        for (let i = days - 1; i >= 0; i--) {
            const date = new Date();
            date.setDate(date.getDate() - i);
            labels.push(date.toLocaleDateString('en-US', { weekday: 'short' }));
        }
        return labels;
    },

    generateTrendData(days) {
        const data = [];
        for (let i = 0; i < days; i++) {
            data.push(Math.floor(40 + Math.random() * 50));
        }
        return data;
    }
};

// ============================================
// AI ASSISTANT
// ============================================

const aiAssistant = {
    init() {
        this.generateSuggestions();
        this.generateInsights();
        this.initWidget();
    },

    generateSuggestions() {
        const suggestions = [];
        
        // Check for overdue tasks
        const overdueTasks = state.tasks.filter(t => 
            !t.completed && new Date(t.dueDate) < new Date()
        );
        if (overdueTasks.length > 0) {
            suggestions.push({
                type: 'danger',
                icon: 'alert',
                title: `${overdueTasks.length} Overdue Task${overdueTasks.length > 1 ? 's' : ''}`,
                text: `You have ${overdueTasks.length} task${overdueTasks.length > 1 ? 's' : ''} past their due date. Consider prioritizing these immediately.`,
                action: 'View Tasks'
            });
        }
        
        // Check for upcoming exams
        const upcomingExams = state.exams.filter(e => {
            const daysUntil = utils.getCountdown(e.date).days;
            return daysUntil <= 7 && daysUntil > 0;
        });
        if (upcomingExams.length > 0) {
            suggestions.push({
                type: 'warning',
                icon: 'calendar',
                title: 'Upcoming Exams This Week',
                text: `You have ${upcomingExams.length} exam${upcomingExams.length > 1 ? 's' : ''} this week. Make sure to allocate study time for: ${upcomingExams.map(e => e.name).join(', ')}.`,
                action: 'View Exams'
            });
        }
        
        // Suggest break if many sessions completed
        if (state.pomodoro.todaySessions >= 4) {
            suggestions.push({
                type: 'info',
                icon: 'coffee',
                title: 'Great Progress Today!',
                text: `You've completed ${state.pomodoro.todaySessions} focus sessions. Consider taking a longer break to recharge.`,
                action: null
            });
        }
        
        // Suggest starting study if no sessions
        if (state.pomodoro.todaySessions === 0 && new Date().getHours() >= 9) {
            suggestions.push({
                type: 'info',
                icon: 'clock',
                title: 'Ready to Start Studying?',
                text: 'You haven\'t started any focus sessions today. Now might be a great time to begin!',
                action: 'Start Focus'
            });
        }
        
        // Check for weak subjects
        const subjectCompletion = {};
        state.tasks.forEach(task => {
            if (!subjectCompletion[task.subject]) {
                subjectCompletion[task.subject] = { total: 0, completed: 0 };
            }
            subjectCompletion[task.subject].total++;
            if (task.completed) {
                subjectCompletion[task.subject].completed++;
            }
        });
        
        const weakSubjects = Object.entries(subjectCompletion)
            .filter(([_, data]) => data.total >= 2 && (data.completed / data.total) < 0.3)
            .map(([subject]) => subject);
        
        if (weakSubjects.length > 0) {
            suggestions.push({
                type: 'warning',
                icon: 'book',
                title: 'Focus Areas Detected',
                text: `Your completion rate is lower in: ${weakSubjects.join(', ')}. Consider allocating more study time to these subjects.`,
                action: null
            });
        }
        
        // Motivational message
        const completedToday = state.tasks.filter(t => {
            const createdDate = new Date(t.createdAt).toDateString();
            const today = new Date().toDateString();
            return t.completed && createdDate === today;
        }).length;
        
        if (completedToday >= 3) {
            suggestions.push({
                type: 'success',
                icon: 'star',
                title: 'You\'re On Fire! 🔥',
                text: `You've completed ${completedToday} tasks today. Keep up the amazing work!`,
                action: null
            });
        }
        
        // Default suggestion if none
        if (suggestions.length === 0) {
            suggestions.push({
                type: 'success',
                icon: 'check',
                title: 'You\'re All Caught Up!',
                text: 'Great job staying on top of your tasks. Keep maintaining this momentum!',
                action: null
            });
        }
        
        this.renderSuggestions(suggestions);
        this.updateWidget(suggestions);
    },

    renderSuggestions(suggestions) {
        if (!DOM.aiSuggestions) return;
        
        DOM.aiSuggestions.innerHTML = suggestions.map(suggestion => `
            <div class="ai-suggestion">
                <div class="suggestion-icon ${suggestion.type}">
                    ${this.getIcon(suggestion.icon)}
                </div>
                <div class="suggestion-content">
                    <h4 class="suggestion-title">${suggestion.title}</h4>
                    <p class="suggestion-text">${suggestion.text}</p>
                    ${suggestion.action ? `<button class="suggestion-action" onclick="aiAssistant.handleAction('${suggestion.action}')">${suggestion.action}</button>` : ''}
                </div>
            </div>
        `).join('');
    },

    generateInsights() {
        if (!DOM.insightsGrid) return;
        
        const totalTasks = state.tasks.length;
        const completedTasks = state.tasks.filter(t => t.completed).length;
        const completionRate = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;
        
        const avgSessionsPerDay = state.pomodoro.todaySessions;
        const totalFocusTime = state.pomodoro.todayMinutes;
        
        const insights = [
            {
                icon: 'target',
                title: 'Task Completion',
                value: `${completionRate}%`,
                label: 'completion rate',
                color: '#10b981'
            },
            {
                icon: 'clock',
                title: 'Focus Time',
                value: totalFocusTime > 60 ? `${Math.floor(totalFocusTime / 60)}h` : `${totalFocusTime}m`,
                label: 'today',
                color: '#6366f1'
            },
            {
                icon: 'zap',
                title: 'Sessions',
                value: avgSessionsPerDay,
                label: 'completed today',
                color: '#f59e0b'
            },
            {
                icon: 'trending',
                title: 'Productivity',
                value: this.calculateProductivityTrend(),
                label: 'vs yesterday',
                color: '#ec4899'
            }
        ];
        
        DOM.insightsGrid.innerHTML = insights.map(insight => `
            <div class="insight-card">
                <div class="insight-header">
                    <div class="insight-icon" style="background: ${insight.color}20; color: ${insight.color}">
                        ${this.getIcon(insight.icon)}
                    </div>
                    <span class="insight-title">${insight.title}</span>
                </div>
                <div class="insight-value" style="color: ${insight.color}">${insight.value}</div>
                <div class="insight-label">${insight.label}</div>
            </div>
        `).join('');
    },

    calculateProductivityTrend() {
        // Simplified trend calculation
        const random = Math.floor(Math.random() * 30) - 10;
        return random >= 0 ? `+${random}%` : `${random}%`;
    },

    initWidget() {
        DOM.aiWidgetBtn?.addEventListener('click', () => {
            DOM.aiWidgetPopup?.classList.toggle('active');
        });
        
        DOM.closeAiPopup?.addEventListener('click', () => {
            DOM.aiWidgetPopup?.classList.remove('active');
        });
        
        // Close on outside click
        document.addEventListener('click', (e) => {
            if (!DOM.aiWidget?.contains(e.target)) {
                DOM.aiWidgetPopup?.classList.remove('active');
            }
        });
    },

    updateWidget(suggestions) {
        if (!DOM.aiWidgetContent) return;
        
        DOM.widgetBadge.textContent = suggestions.length;
        
        DOM.aiWidgetContent.innerHTML = suggestions.slice(0, 3).map(s => `
            <div class="popup-suggestion">
                <strong>${s.title}</strong><br>
                <small>${s.text.substring(0, 80)}...</small>
            </div>
        `).join('');
    },

    handleAction(action) {
        switch (action) {
            case 'View Tasks':
                navigation.navigateTo('tasks');
                break;
            case 'View Exams':
                navigation.navigateTo('exams');
                break;
            case 'Start Focus':
                navigation.navigateTo('pomodoro');
                break;
        }
    },

    getIcon(name) {
        const icons = {
            alert: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>',
            calendar: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>',
            coffee: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 8h1a4 4 0 010 8h-1"/><path d="M2 8h16v9a4 4 0 01-4 4H6a4 4 0 01-4-4V8z"/><line x1="6" y1="1" x2="6" y2="4"/><line x1="10" y1="1" x2="10" y2="4"/><line x1="14" y1="1" x2="14" y2="4"/></svg>',
            clock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>',
            book: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 19.5A2.5 2.5 0 016.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 014 19.5v-15A2.5 2.5 0 016.5 2z"/></svg>',
            star: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>',
            check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="20 6 9 17 4 12"/></svg>',
            target: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/></svg>',
            zap: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>',
            trending: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="23 6 13.5 15.5 8.5 10.5 1 18"/><polyline points="17 6 23 6 23 12"/></svg>'
        };
        return icons[name] || icons.check;
    }
};

// ============================================
// TOAST NOTIFICATIONS
// ============================================

const toast = {
    show(message, type = 'info') {
        const toastEl = document.createElement('div');
        toastEl.className = `toast ${type}`;
        toastEl.innerHTML = `
            <div class="toast-icon">
                ${this.getIcon(type)}
            </div>
            <span class="toast-message">${message}</span>
        `;
        
        DOM.toastContainer?.appendChild(toastEl);
        
        setTimeout(() => {
            toastEl.classList.add('hiding');
            setTimeout(() => toastEl.remove(), 300);
        }, 3000);
    },

    getIcon(type) {
        const icons = {
            success: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="20 6 9 17 4 12"/></svg>',
            error: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg>',
            warning: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>',
            info: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>'
        };
        return icons[type] || icons.info;
    }
};

// ============================================
// NOTIFICATIONS
// ============================================

const notifications = {
    init() {
        this.bindEvents();
        this.requestPermission();
    },

    bindEvents() {
        DOM.notificationBtn?.addEventListener('click', () => {
            DOM.notificationPanel?.classList.toggle('active');
        });
        
        DOM.clearNotifications?.addEventListener('click', () => {
            DOM.notificationList.innerHTML = '<div class="empty-state small">No new notifications</div>';
            DOM.notificationPanel?.classList.remove('active');
        });
        
        // Close on outside click
        document.addEventListener('click', (e) => {
            if (!DOM.notificationPanel?.contains(e.target) && 
                !DOM.notificationBtn?.contains(e.target)) {
                DOM.notificationPanel?.classList.remove('active');
            }
        });
    },

    requestPermission() {
        if ('Notification' in window && Notification.permission === 'default') {
            Notification.requestPermission();
        }
    },

    add(title, text, type = 'info') {
        const notification = {
            id: utils.generateId(),
            title,
            text,
            type,
            time: new Date().toISOString(),
            read: false
        };
        
        this.render(notification);
    },

    render(notification) {
        const existing = DOM.notificationList?.querySelector('.empty-state');
        if (existing) {
            existing.remove();
        }
        
        const html = `
            <div class="notification-item unread" data-id="${notification.id}">
                <div class="notification-icon" style="background: ${this.getColor(notification.type)}20; color: ${this.getColor(notification.type)}">
                    ${aiAssistant.getIcon(notification.type === 'success' ? 'check' : notification.type === 'warning' ? 'alert' : 'clock')}
                </div>
                <div class="notification-content">
                    <span class="notification-title">${notification.title}</span>
                    <span class="notification-text">${notification.text}</span>
                    <span class="notification-time">${utils.getTimeAgo(notification.time)}</span>
                </div>
            </div>
        `;
        
        DOM.notificationList?.insertAdjacentHTML('afterbegin', html);
    },

    getColor(type) {
        const colors = {
            success: '#10b981',
            warning: '#f59e0b',
            error: '#ef4444',
            info: '#3b82f6'
        };
        return colors[type] || colors.info;
    }
};

// ============================================
// KEYBOARD SHORTCUTS
// ============================================

const shortcuts = {
    init() {
        document.addEventListener('keydown', (e) => {
            // Check if user is typing in an input
            if (['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement.tagName)) {
                return;
            }
            
            // Cmd/Ctrl + K - Focus search
            if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
                e.preventDefault();
                DOM.searchInput?.focus();
            }
            
            // Cmd/Ctrl + N - New task
            if ((e.metaKey || e.ctrlKey) && e.key === 'n') {
                e.preventDefault();
                taskManager.openModal();
            }
            
            // Escape - Close modals
            if (e.key === 'Escape') {
                DOM.taskModal?.classList.remove('active');
                DOM.examModal?.classList.remove('active');
                DOM.notificationPanel?.classList.remove('active');
                DOM.aiWidgetPopup?.classList.remove('active');
            }
            
            // Numbers 1-5 for navigation
            if (e.key >= '1' && e.key <= '5' && !e.metaKey && !e.ctrlKey) {
                const sections = ['dashboard', 'tasks', 'pomodoro', 'analytics', 'exams'];
                const index = parseInt(e.key) - 1;
                if (sections[index]) {
                    navigation.navigateTo(sections[index]);
                }
            }
            
            // Space to start/pause timer (when in pomodoro section)
            if (e.key === ' ' && state.ui.currentSection === 'pomodoro') {
                e.preventDefault();
                pomodoro.toggleTimer();
            }
        });
    }
};

// ============================================
// SEARCH FUNCTIONALITY
// ============================================

const search = {
    init() {
        DOM.searchInput?.addEventListener('input', utils.debounce((e) => {
            this.handleSearch(e.target.value);
        }, 300));
    },

    handleSearch(query) {
        if (!query.trim()) {
            taskManager.renderTasks();
            return;
        }
        
        const filtered = state.tasks.filter(task => 
            task.title.toLowerCase().includes(query.toLowerCase()) ||
            task.subject.toLowerCase().includes(query.toLowerCase()) ||
            (task.description && task.description.toLowerCase().includes(query.toLowerCase()))
        );
        
        // Navigate to tasks and show results
        navigation.navigateTo('tasks');
        
        // Render filtered tasks
        const high = filtered.filter(t => t.priority === 'high');
        const medium = filtered.filter(t => t.priority === 'medium');
        const low = filtered.filter(t => t.priority === 'low');
        
        DOM.highPriorityTasks.innerHTML = taskManager.renderTaskList(high);
        DOM.mediumPriorityTasks.innerHTML = taskManager.renderTaskList(medium);
        DOM.lowPriorityTasks.innerHTML = taskManager.renderTaskList(low);
        
        DOM.highCount.textContent = high.length;
        DOM.mediumCount.textContent = medium.length;
        DOM.lowCount.textContent = low.length;
        
        toast.show(`Found ${filtered.length} task${filtered.length !== 1 ? 's' : ''}`, 'info');
    }
};

// ============================================
// APP INITIALIZATION
// ============================================

const app = {
    init() {
        // Show loading screen
        setTimeout(() => {
            DOM.loadingScreen?.classList.add('hidden');
        }, 1500);
        
        // Initialize all modules
        themeManager.init();
        navigation.init();
        taskManager.init();
        pomodoro.init();
        examManager.init();
        dashboard.init();
        analytics.init();
        aiAssistant.init();
        notifications.init();
        shortcuts.init();
        search.init();
        
        // Add SVG gradients for charts
        this.addSVGDefs();
        
        console.log('🎓 StudyFlow AI initialized successfully!');
    },

    addSVGDefs() {
        const svg = document.createElementNS('[w3.org](http://www.w3.org/2000/svg)', 'svg');
        svg.setAttribute('width', '0');
        svg.setAttribute('height', '0');
        svg.innerHTML = `
            <defs>
                <linearGradient id="progressGradient" x1="0%" y1="0%" x2="100%" y2="0%">
                    <stop offset="0%" style="stop-color:#6366f1"/>
                    <stop offset="100%" style="stop-color:#ec4899"/>
                </linearGradient>
                <linearGradient id="timerGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" style="stop-color:#6366f1"/>
                    <stop offset="50%" style="stop-color:#8b5cf6"/>
                    <stop offset="100%" style="stop-color:#ec4899"/>
                </linearGradient>
            </defs>
        `;
        document.body.appendChild(svg);
    }
};

// Initialize app when DOM is ready
document.addEventListener('DOMContentLoaded', () => app.init());

// Make functions globally accessible for inline handlers
window.taskManager = taskManager;
window.examManager = examManager;
window.aiAssistant = aiAssistant;
window.navigation = navigation;
