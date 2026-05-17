/**
 * SapiensIA - Core Application Engine
 * Architecture: Vanilla ES6+, Hash-based Router, dynamic i18n
 */

const app = {
    // --- State Management ---
    state: {
        lang: localStorage.getItem('sapiensia_lang') || 'es',
        onboardingComplete: localStorage.getItem('sapiensia_onboarded') === 'true',
        user: JSON.parse(localStorage.getItem('sapiensia_user')) || {
            name: 'Sapiens',
            xp: 0,
            level: 1,
            streak: 0,
            completedModules: [],
            badges: []
        },
        translations: {},
        currentRoute: 'home'
    },

    // --- Initialization ---
    async init() {
        console.log('SapiensIA Initializing...');
        await this.loadTranslations();
        this.initRouter();
        this.applyTranslations();
        this.updateUI();
        this.registerServiceWorker();

        if (this.state.onboardingComplete) {
            document.getElementById('onboarding').classList.add('hidden');
            document.getElementById('app-container').classList.remove('opacity-0');
        }

        // Global click listener
        document.addEventListener('click', (e) => {
            if (e.target.closest('button, a')) {
                // Future audio context could be here
            }
        });
    },

    registerServiceWorker() {
        if ('serviceWorker' in navigator) {
            window.addEventListener('load', () => {
                navigator.serviceWorker.register('sw.js').catch(err => console.log('SW registration failed:', err));
            });
        }
    },

    // --- i18n Engine ---
    async loadTranslations() {
        try {
            const response = await fetch('translations.json');
            this.state.translations = await response.json();
        } catch (error) {
            console.error('Failed to load translations', error);
        }
    },

    setLanguage(lang) {
        this.state.lang = lang;
        localStorage.setItem('sapiensia_lang', lang);
        this.applyTranslations();
        this.updateLangLabel();

        const step1 = document.getElementById('onboarding-step-1');
        const step2 = document.getElementById('onboarding-step-2');
        if (step1 && !step1.classList.contains('hidden')) {
            step1.classList.add('hidden');
            step2.classList.remove('hidden');
        }

        this.showToast(this.t('lang_changed'), 'success');
        this.toggleLangSelector(false);

        // If in a game, reload it to update strings
        if (this.currentGame && !document.getElementById('game-stage').classList.contains('hidden')) {
            this.initMiniGame(this.currentGame);
        }
    },

    applyTranslations() {
        const elements = document.querySelectorAll('[data-i18n]');
        elements.forEach(el => {
            const key = el.getAttribute('data-i18n');
            const translation = this.t(key);
            if (translation) {
                if (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA') {
                    el.placeholder = translation;
                } else {
                    el.innerHTML = translation;
                }
            }
        });
    },

    t(key) {
        return this.state.translations[this.state.lang]?.[key] || this.state.translations['es']?.[key] || key;
    },

    updateLangLabel() {
        const labels = { 'es': 'Español', 'en': 'English', 'pt': 'Português' };
        const labelEl = document.getElementById('current-lang-label');
        if (labelEl) labelEl.textContent = labels[this.state.lang];
    },

    toggleLangSelector(force) {
        const modal = document.getElementById('lang-selector');
        if (force !== undefined) {
            force ? modal.classList.remove('hidden', 'flex') : modal.classList.add('hidden');
            if (force) modal.classList.add('flex');
            return;
        }
        modal.classList.toggle('hidden');
        modal.classList.toggle('flex');
    },

    // --- Router ---
    initRouter() {
        window.addEventListener('hashchange', () => this.route());
        this.route();
    },

    route() {
        const hash = window.location.hash || '#/home';
        const route = hash.replace('#/', '');
        this.state.currentRoute = route;

        // Update View
        document.querySelectorAll('.view').forEach(v => v.classList.add('hidden'));
        const activeView = document.getElementById(`view-${route}`);
        if (activeView) {
            activeView.classList.remove('hidden');
            activeView.classList.add('animate-slide-up');
        } else {
            document.getElementById('view-home').classList.remove('hidden');
        }

        // Update Nav Links
        document.querySelectorAll('.nav-link, nav a').forEach(link => {
            if (link.getAttribute('data-page') === route) {
                link.classList.add('active', 'text-[#06B6D4]');
            } else {
                link.classList.remove('active', 'text-[#06B6D4]');
            }
        });

        // Trigger specific route logic
        if (route === 'dashboard') this.renderDashboard();
        if (route === 'learn') this.renderLearn();
        if (route === 'play') this.renderPlay();

        window.scrollTo(0, 0);
    },

    // --- Onboarding ---
    completeOnboarding(choice) {
        this.state.onboardingComplete = true;
        this.state.user.goal = choice;
        localStorage.setItem('sapiensia_onboarded', 'true');
        this.saveUser();

        const onboard = document.getElementById('onboarding');
        onboard.classList.add('opacity-0');
        setTimeout(() => {
            onboard.classList.add('hidden');
            document.getElementById('app-container').classList.remove('opacity-0');
            this.showToast(this.t('welcome_back'), 'info');
        }, 500);
    },

    // --- User & Progress Logic ---
    addXP(amount) {
        this.state.user.xp += amount;
        const nextLevelXP = this.state.user.level * 500;
        if (this.state.user.xp >= nextLevelXP) {
            this.state.user.level++;
            this.showToast(this.t('level_up') + ' ' + this.state.user.level, 'success');
        }
        this.saveUser();
        this.updateUI();
    },

    saveUser() {
        localStorage.setItem('sapiensia_user', JSON.stringify(this.state.user));
    },

    updateUI() {
        const xpText = document.getElementById('xp-text');
        const userLevel = document.getElementById('user-level');
        const xpRing = document.getElementById('xp-ring');

        if (xpText) xpText.textContent = `${this.state.user.xp} XP`;
        if (userLevel) userLevel.textContent = this.state.user.level;

        if (xpRing) {
            const nextLevelXP = this.state.user.level * 500;
            const prevLevelXP = (this.state.user.level - 1) * 500;
            const progress = ((this.state.user.xp - prevLevelXP) / 500) * 100;
            const offset = 364.4 - (364.4 * progress) / 100;
            xpRing.style.strokeDashoffset = offset;
        }
    },

    showToast(message, type = 'info') {
        const container = document.getElementById('toast-container');
        const toast = document.createElement('div');
        const colors = {
            success: 'bg-emerald-500',
            info: 'bg-[#06B6D4]',
            warning: 'bg-[#F97316]',
            error: 'bg-red-500'
        };

        toast.className = `toast px-6 py-3 rounded-2xl shadow-xl text-white font-bold flex items-center gap-3 mb-3 ${colors[type]}`;
        toast.innerHTML = `<span>${type === 'success' ? '✅' : '🔔'}</span> ${message}`;

        container.appendChild(toast);
        setTimeout(() => {
            toast.style.opacity = '0';
            toast.style.transform = 'translateX(50px)';
            setTimeout(() => toast.remove(), 300);
        }, 3000);
    },

    // --- Renderers ---
    renderLearn() {
        const container = document.getElementById('course-list');
        const courses = [
            { id: 'ai1', title: 'IA para Productividad', category: 'IA', icon: '🤖', xp: 100 },
            { id: 'study1', title: 'Memorización Radical', category: 'Método', icon: '🧠', xp: 150 },
            { id: 'sales1', title: 'Neuroventas 101', category: 'Ventas', icon: '💰', xp: 200 }
        ];

        container.innerHTML = courses.map(c => `
            <div class="group p-6 bg-slate-900/40 border border-slate-800 rounded-3xl hover:border-[#06B6D4] transition-all flex items-center justify-between">
                <div class="flex items-center gap-6">
                    <div class="w-16 h-16 bg-slate-800 rounded-2xl flex items-center justify-center text-3xl group-hover:scale-110 transition-transform">${c.icon}</div>
                    <div>
                        <span class="text-xs font-bold text-[#06B6D4] uppercase tracking-widest">${c.category}</span>
                        <h4 class="text-xl font-bold">${c.title}</h4>
                        <p class="text-slate-400 text-sm">${c.xp} XP • ${this.t('module_ready')}</p>
                    </div>
                </div>
                <button onclick="app.startModule('${c.id}')" class="px-6 py-3 bg-slate-800 hover:bg-[#06B6D4] rounded-xl font-bold transition-colors">
                    ${this.t('btn_start')}
                </button>
            </div>
        `).join('');
    },

    renderPlay() {
        const container = document.getElementById('game-selection');
        const games = [
            { id: 'match', title: 'Match-It', desc: 'Asocia conceptos de IA', icon: '🧩', color: 'from-blue-500 to-cyan-500' },
            { id: 'quiz', title: 'Speed-Quiz', desc: '¿Qué tan rápido eres?', icon: '⚡', color: 'from-orange-500 to-red-500' },
            { id: 'lab', title: 'Scenario Lab', desc: 'Decisiones de negocio', icon: '🧪', color: 'from-purple-500 to-pink-500' }
        ];

        container.innerHTML = games.map(g => `
            <button onclick="app.loadGame('${g.id}')" class="relative overflow-hidden group p-8 rounded-3xl text-left bg-gradient-to-br ${g.color} transition-all hover:scale-[1.02] active:scale-95 shadow-lg">
                <div class="relative z-10">
                    <span class="text-4xl mb-4 block">${g.icon}</span>
                    <h4 class="text-2xl font-black">${g.title}</h4>
                    <p class="text-white/80 font-medium">${g.desc}</p>
                </div>
                <div class="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity">
                    <span class="text-8xl">${g.icon}</span>
                </div>
            </button>
        `).join('');
    },

    renderDashboard() {
        const log = document.getElementById('activity-log');
        log.innerHTML = `
            <div class="flex items-center gap-4 p-4 bg-slate-800/50 rounded-2xl border border-slate-700">
                <div class="w-10 h-10 bg-emerald-500/20 text-emerald-500 rounded-lg flex items-center justify-center">✔</div>
                <div>
                    <p class="text-sm font-bold">${this.t('activity_onboard')}</p>
                    <p class="text-xs text-slate-500">Recién completado</p>
                </div>
            </div>
        `;

        const lib = document.getElementById('library-grid');
        const items = [
            { title: 'Guía IA Básica', type: 'PDF' },
            { title: 'Checklist Ventas', type: 'XLS' }
        ];
        lib.innerHTML = items.map(item => `
            <div class="p-4 bg-slate-800/30 border border-slate-700 rounded-2xl flex flex-col items-center justify-center gap-2 hover:bg-slate-800 transition-colors cursor-pointer">
                <span class="text-2xl">📄</span>
                <span class="text-xs font-bold text-center">${item.title}</span>
            </div>
        `).join('');

        // Add export button if not present
        if (!document.getElementById('export-btn-container')) {
            const btnContainer = document.createElement('div');
            btnContainer.id = 'export-btn-container';
            btnContainer.className = 'pt-6';
            btnContainer.innerHTML = `
                <button onclick="app.exportCertificate()" class="w-full py-4 bg-gradient-to-r from-[#F97316] to-[#F59E0B] hover:from-[#F59E0B] hover:to-[#F97316] rounded-2xl font-bold text-white shadow-lg transition-all transform hover:scale-[1.02] active:scale-95 flex items-center justify-center gap-3">
                    <span>🎓</span> <span data-i18n="btn_export_cert">${this.t('btn_export_cert')}</span>
                </button>
            `;
            document.querySelector('#view-dashboard .lg\\:col-span-1').appendChild(btnContainer);
        }
    },

    exportCertificate() {
        this.showToast(this.t('cert_generating'), 'info');
        setTimeout(() => {
            this.showToast('✅ SapiensIA_Certificate.pdf', 'success');
        }, 2000);
    },

    startModule(id) {
        this.showToast(this.t('module_dev'), 'warning');
    },

    loadGame(type) {
        const stage = document.getElementById('game-stage');
        const selection = document.getElementById('game-selection');
        selection.classList.add('hidden');
        stage.classList.remove('hidden');

        this.currentGame = type;
        this.initMiniGame(type);
    },

    closeGame() {
        document.getElementById('game-stage').classList.add('hidden');
        document.getElementById('game-selection').classList.remove('hidden');
        document.getElementById('game-content').innerHTML = '';
        this.currentGame = null;
    },

    initMiniGame(type) {
        const container = document.getElementById('game-content');
        container.innerHTML = '';

        if (type === 'match') this.gameMatchIt(container);
        if (type === 'quiz') this.gameSpeedQuiz(container);
        if (type === 'lab') this.gameScenarioLab(container);
    },

    gameMatchIt(container) {
        const data = this.t('game_match_data');

        let html = `<div class="space-y-6">
            <h3 class="text-2xl font-bold text-center mb-8">${this.t('game_match_title')}</h3>
            <div class="grid grid-cols-2 gap-8">
                <div class="space-y-4" id="terms">
                    ${[...data].sort(() => Math.random() - 0.5).map(i => `
                        <div draggable="true" data-id="${i.id}" onclick="app.handleMatchClick(this, 'term')" class="match-item p-4 bg-slate-800 rounded-xl border border-slate-700 font-bold text-center select-none touch-none">${i.term}</div>
                    `).join('')}
                </div>
                <div class="space-y-4" id="targets">
                    ${[...data].sort(() => Math.random() - 0.5).map(i => `
                        <div data-target="${i.id}" onclick="app.handleMatchClick(this, 'target')" class="drop-zone p-4 h-16 bg-slate-900/50 rounded-xl flex items-center justify-center text-slate-500 font-medium select-none touch-none">
                            ${i.cat}
                        </div>
                    `).join('')}
                </div>
            </div>
        </div>`;

        container.innerHTML = html;

        // Desktop Drag & Drop
        let draggedId = null;
        const items = container.querySelectorAll('.match-item');
        const zones = container.querySelectorAll('.drop-zone');

        items.forEach(item => {
            item.addEventListener('dragstart', () => {
                draggedId = item.getAttribute('data-id');
                item.classList.add('opacity-50');
            });
            item.addEventListener('dragend', () => item.classList.remove('opacity-50'));
        });

        zones.forEach(zone => {
            zone.addEventListener('dragover', (e) => e.preventDefault());
            zone.addEventListener('drop', (e) => {
                const targetId = zone.getAttribute('data-target');
                if (draggedId === targetId) {
                    this.completeMatch(zone, draggedId);
                } else {
                    this.showToast(this.t('wrong_answer'), 'error');
                }
            });
        });
    },

    // Touch & Click support for Match-It
    handleMatchClick(el, type) {
        if (type === 'term') {
            document.querySelectorAll('.match-item').forEach(i => i.classList.remove('ring-2', 'ring-[#06B6D4]'));
            el.classList.add('ring-2', 'ring-[#06B6D4]');
            this.selectedTermId = el.getAttribute('data-id');
        } else if (type === 'target' && this.selectedTermId) {
            const targetId = el.getAttribute('data-target');
            if (this.selectedTermId === targetId) {
                this.completeMatch(el, this.selectedTermId);
                this.selectedTermId = null;
            } else {
                this.showToast(this.t('wrong_answer'), 'error');
            }
        }
    },

    completeMatch(zone, id) {
        zone.innerHTML = `<span class="text-[#06B6D4] font-bold">✓ Correcto</span>`;
        zone.classList.add('bg-[#06B6D4]/20');
        zone.onclick = null;
        const term = document.querySelector(`.match-item[data-id="${id}"]`);
        if (term) term.style.visibility = 'hidden';
        this.checkMatchWin(document.getElementById('game-content'));
    },

    checkMatchWin(container) {
        const remaining = Array.from(container.querySelectorAll('.drop-zone')).filter(z => !z.classList.contains('bg-[#06B6D4]/20'));
        if (remaining.length === 0) {
            this.addXP(50);
            this.showToast('+50 XP! Expert Matcher', 'success');
            setTimeout(() => this.closeGame(), 1500);
        }
    },

    gameSpeedQuiz(container) {
        const questions = this.t('game_quiz_data');
        let currentQ = 0;

        const renderQ = () => {
            const q = questions[currentQ];
            container.innerHTML = `
                <div class="max-w-md mx-auto text-center space-y-8 animate-pop-in">
                    <div class="text-sm font-bold text-[#F97316] uppercase tracking-widest">${this.t('game_quiz_title')} ${currentQ + 1}/${questions.length}</div>
                    <h3 class="text-3xl font-bold">${q.q}</h3>
                    <div class="grid grid-cols-2 gap-4">
                        <button id="btn-true" class="p-6 bg-emerald-500/20 hover:bg-emerald-500 text-emerald-500 hover:text-white rounded-2xl font-bold transition-all text-xl uppercase">${this.t('game_quiz_true')}</button>
                        <button id="btn-false" class="p-6 bg-red-500/20 hover:bg-red-500 text-red-500 hover:text-white rounded-2xl font-bold transition-all text-xl uppercase">${this.t('game_quiz_false')}</button>
                    </div>
                </div>
            `;

            container.querySelector('#btn-true').onclick = () => check(true);
            container.querySelector('#btn-false').onclick = () => check(false);
        };

        const check = (val) => {
            if (val === questions[currentQ].a) {
                this.showToast('✓', 'success');
                currentQ++;
                if (currentQ < questions.length) renderQ();
                else {
                    this.addXP(40);
                    container.innerHTML = `<div class="text-center space-y-4"><h2 class="text-4xl font-black mb-4 uppercase">${this.t('game_quiz_complete')}</h2><p class="text-2xl font-bold text-[#06B6D4]">+40 XP</p></div>`;
                    setTimeout(() => this.closeGame(), 2000);
                }
            } else {
                this.showToast(questions[currentQ].note, 'error');
            }
        };

        renderQ();
    },

    gameScenarioLab(container) {
        const scenarios = this.t('game_lab_data');
        const s = scenarios[0];

        container.innerHTML = `
            <div class="max-w-2xl mx-auto space-y-6">
                <h3 class="text-2xl font-bold text-[#A855F7]">${s.title}</h3>
                <p class="text-xl leading-relaxed">${s.desc}</p>
                <div class="space-y-3">
                    ${s.options.map((o, i) => `
                        <button onclick="app.solveScenario(${i})" class="w-full p-4 bg-slate-800 hover:bg-purple-600 rounded-xl text-left transition-all border border-slate-700 flex justify-between items-center group">
                            <span>${o.t}</span>
                            <span class="opacity-0 group-hover:opacity-100 transition-opacity">→</span>
                        </button>
                    `).join('')}
                </div>
            </div>
        `;

        this.currentScenario = s;
    },

    solveScenario(idx) {
        const opt = this.currentScenario.options[idx];
        const stage = document.getElementById('game-content');
        stage.innerHTML = `
            <div class="text-center space-y-6 animate-pop-in">
                <div class="text-5xl">${opt.xp > 0 ? '🧠' : '💨'}</div>
                <h3 class="text-2xl font-bold">${opt.xp > 0 ? '✓' : '!'}</h3>
                <p class="text-slate-400 text-lg">${opt.feedback}</p>
                <div class="text-[#A855F7] font-bold text-xl">+${opt.xp} XP</div>
                <button onclick="app.closeGame()" class="px-8 py-3 bg-slate-800 rounded-xl font-bold hover:bg-slate-700 transition-colors">Continuar</button>
            </div>
        `;
        this.addXP(opt.xp);
    }
};

// Start App
document.addEventListener('DOMContentLoaded', () => app.init());
