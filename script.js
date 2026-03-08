/**
 * تطبيق منظم الوقت الذكي
 * إدارة المهام اليومية مع تخزين محلي وساعة حية
 */

// كلاس المهمة (Task)
class Task {
    constructor(id, title, time = '', priority = 'عادية', completed = false) {
        this.id = id;
        this.title = title;
        this.time = time; // تنسيق HH:MM
        this.priority = priority;
        this.completed = completed;
        this.createdAt = new Date().toISOString();
    }
}

// كلاس مدير المهام (TaskManager)
class TaskManager {
    constructor() {
        this.tasks = [];
        this.currentFilter = 'all'; // all, active, completed
        this.loadFromStorage();
    }

    // إضافة مهمة جديدة
    addTask(title, time, priority) {
        if (!title.trim()) return null;
        
        const newTask = new Task(
            Date.now().toString(), // id فريد
            title.trim(),
            time,
            priority,
            false
        );
        
        this.tasks.push(newTask);
        this.saveToStorage();
        return newTask;
    }

    // حذف مهمة
    deleteTask(id) {
        this.tasks = this.tasks.filter(task => task.id !== id);
        this.saveToStorage();
    }

    // تبديل حالة الإنجاز
    toggleComplete(id) {
        const task = this.tasks.find(task => task.id === id);
        if (task) {
            task.completed = !task.completed;
            this.saveToStorage();
        }
    }

    // تصفية المهام حسب الفلتر الحالي
    getFilteredTasks() {
        switch (this.currentFilter) {
            case 'active':
                return this.tasks.filter(task => !task.completed);
            case 'completed':
                return this.tasks.filter(task => task.completed);
            default:
                return this.tasks;
        }
    }

    // تغيير الفلتر
    setFilter(filter) {
        this.currentFilter = filter;
    }

    // حفظ المهام في LocalStorage
    saveToStorage() {
        localStorage.setItem('smartPlannerTasks', JSON.stringify(this.tasks));
    }

    // تحميل المهام من LocalStorage
    loadFromStorage() {
        const stored = localStorage.getItem('smartPlannerTasks');
        if (stored) {
            try {
                this.tasks = JSON.parse(stored);
            } catch (e) {
                console.error('خطأ في تحميل المهام:', e);
                this.tasks = [];
            }
        } else {
            this.tasks = [];
        }
    }
}

// كلاس واجهة المستخدم (UI)
class UI {
    constructor(taskManager) {
        this.taskManager = taskManager;
        this.initElements();
        this.initEventListeners();
        this.initClock();
        this.render();
    }

    // ربط عناصر الصفحة
    initElements() {
        this.taskForm = document.getElementById('taskForm');
        this.taskTitle = document.getElementById('taskTitle');
        this.taskTime = document.getElementById('taskTime');
        this.taskPriority = document.getElementById('taskPriority');
        this.tasksContainer = document.getElementById('tasksContainer');
        this.emptyMessage = document.getElementById('emptyMessage');
        this.filterButtons = document.querySelectorAll('.filter-btn');
        this.clockElement = document.getElementById('liveClock');
        this.dateElement = document.getElementById('liveDate');
    }

    // إعداد مستمعات الأحداث
    initEventListeners() {
        // إضافة مهمة
        this.taskForm.addEventListener('submit', (e) => {
            e.preventDefault();
            this.handleAddTask();
        });

        // أزرار الفلتر
        this.filterButtons.forEach(btn => {
            btn.addEventListener('click', () => {
                const filter = btn.dataset.filter;
                this.taskManager.setFilter(filter);
                this.updateActiveFilter();
                this.render();
            });
        });
    }

    // تحديث الزر النشط للفلتر
    updateActiveFilter() {
        this.filterButtons.forEach(btn => {
            btn.classList.toggle('active', btn.dataset.filter === this.taskManager.currentFilter);
        });
    }

    // معالجة إضافة مهمة
    handleAddTask() {
        const title = this.taskTitle.value;
        const time = this.taskTime.value;
        const priority = this.taskPriority.value;

        if (title) {
            this.taskManager.addTask(title, time, priority);
            this.taskForm.reset();
            this.render();
            this.taskTitle.focus();
        }
    }

    // حذف مهمة
    handleDeleteTask(id) {
        if (confirm('هل أنت متأكد من حذف هذه المهمة؟')) {
            this.taskManager.deleteTask(id);
            this.render();
        }
    }

    // تبديل حالة الإنجاز
    handleToggleComplete(id) {
        this.taskManager.toggleComplete(id);
        this.render();
    }

    // عرض المهام في الصفحة
    renderTasks() {
        const tasks = this.taskManager.getFilteredTasks();
        
        if (tasks.length === 0) {
            this.tasksContainer.innerHTML = '';
            this.emptyMessage.style.display = 'block';
            return;
        }

        this.emptyMessage.style.display = 'none';
        
        let html = '';
        tasks.forEach(task => {
            const priorityClass = `priority-${task.priority}`;
            const completedClass = task.completed ? 'completed' : '';
            
            html += `
                <div class="task-item ${completedClass}" data-id="${task.id}">
                    <div class="task-content">
                        <div class="task-title">${this.escapeHtml(task.title)}</div>
                        <div class="task-meta">
                            ${task.time ? `<span class="task-time">${task.time}</span>` : ''}
                            <span class="task-priority ${priorityClass}">${task.priority}</span>
                        </div>
                    </div>
                    <div class="task-actions">
                        <button class="btn-complete" title="${task.completed ? 'إلغاء الإنجاز' : 'تحديد كمنجز'}">
                            ${task.completed ? '↩️' : '✅'}
                        </button>
                        <button class="btn-delete" title="حذف المهمة">🗑️</button>
                    </div>
                </div>
            `;
        });

        this.tasksContainer.innerHTML = html;

        // إضافة مستمعات الأحداث للأزرار
        document.querySelectorAll('.task-item').forEach(item => {
            const id = item.dataset.id;
            const completeBtn = item.querySelector('.btn-complete');
            const deleteBtn = item.querySelector('.btn-delete');

            completeBtn.addEventListener('click', () => this.handleToggleComplete(id));
            deleteBtn.addEventListener('click', () => this.handleDeleteTask(id));
        });
    }

    // دالة أمان للنصوص (منع XSS)
    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    // تحديث الساعة والتاريخ
    updateClock() {
        const now = new Date();
        
        // الوقت بصيغة 24 ساعة
        const hours = now.getHours().toString().padStart(2, '0');
        const minutes = now.getMinutes().toString().padStart(2, '0');
        const seconds = now.getSeconds().toString().padStart(2, '0');
        this.clockElement.textContent = `${hours}:${minutes}:${seconds}`;
        
        // التاريخ بالعربية
        const options = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
        this.dateElement.textContent = now.toLocaleDateString('ar-EG', options);
    }

    // بدء تشغيل الساعة
    initClock() {
        this.updateClock();
        setInterval(() => this.updateClock(), 1000);
    }

    // العرض الرئيسي
    render() {
        this.renderTasks();
    }
}

// تهيئة التطبيق عند تحميل الصفحة
document.addEventListener('DOMContentLoaded', () => {
    const taskManager = new TaskManager();
    new UI(taskManager);
});