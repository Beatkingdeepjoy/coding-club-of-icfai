/* ==========================================================================
   0. USER SETTINGS (LOCAL STORAGE HELPERS)
   ========================================================================== */
const Settings = {
    KEY: 'algorac_prefs',
    load() {
        try {
            const raw = localStorage.getItem(this.KEY);
            return raw ? JSON.parse(raw) : {};
        } catch {
            return {};
        }
    },
    save(prefs) {
        try {
            localStorage.setItem(this.KEY, JSON.stringify(prefs));
        } catch {
            // ignore
        }
    }
};

const prefs = Settings.load();

/* ==========================================================================
   1. AUDIO ENGINE (ENHANCED)
   ========================================================================== */
const AudioSys = {
    ctx: null,
    bgMusic: document.getElementById('bg-music'),
    glitchSound: document.getElementById('glitch-sound'),
    navSound: document.getElementById('nav-sound'),
    successSound: document.getElementById('success-sound'),
    musicEnabled: prefs.musicEnabled ?? false,
    sfxEnabled: prefs.sfxEnabled ?? true,

    init() {
        window.AudioContext = window.AudioContext || window.webkitAudioContext;
        this.ctx = new AudioContext();

        document.addEventListener('click', () => {
            if (this.ctx.state === 'suspended') {
                this.ctx.resume();
            }
        });
    },

    updatePrefs() {
        prefs.musicEnabled = this.musicEnabled;
        prefs.sfxEnabled = this.sfxEnabled;
        Settings.save(prefs);
    },

    toggleMusic() {
        if (!this.ctx) this.init();
        const btn = document.getElementById('music-toggle');

        if (this.musicEnabled) {
            this.bgMusic.pause();
            btn.innerHTML = '<i class="fas fa-music"></i>';
        } else {
            this.bgMusic.volume = 0.3;
            this.bgMusic.play();
            btn.innerHTML = '<i class="fas fa-pause"></i>';
        }
        this.musicEnabled = !this.musicEnabled;
        this.updatePrefs();
        this.playClick();
    },

    setInitialMusicIcon() {
        const btn = document.getElementById('music-toggle');
        if (!btn) return;
        btn.innerHTML = this.musicEnabled
            ? '<i class="fas fa-pause"></i>'
            : '<i class="fas fa-music"></i>';
        // auto-play if enabled
        if (this.musicEnabled && this.bgMusic) {
            if (!this.ctx) this.init();
            this.bgMusic.volume = 0.3;
            this.bgMusic.play().catch(() => {});
        }
    },

    toggleSFX() {
        this.sfxEnabled = !this.sfxEnabled;
        const sfxBtn = document.getElementById('sfx-toggle');
        if (sfxBtn) {
            sfxBtn.innerHTML = this.sfxEnabled
                ? '<i class="fas fa-volume-up"></i>'
                : '<i class="fas fa-volume-mute"></i>';
        }
        this.updatePrefs();
        this.playClick();
    },

    setInitialSFXIcon() {
        const sfxBtn = document.getElementById('sfx-toggle');
        if (!sfxBtn) return;
        sfxBtn.innerHTML = this.sfxEnabled
            ? '<i class="fas fa-volume-up"></i>'
            : '<i class="fas fa-volume-mute"></i>';
    },

    playClick() {
        if (!this.sfxEnabled) return;
        if (!this.ctx) this.init();

        const t = this.ctx.currentTime;

        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();

        osc.type = 'square';
        osc.frequency.setValueAtTime(1300, t);
        osc.frequency.exponentialRampToValueAtTime(700, t + 0.06);

        gain.gain.setValueAtTime(0.14, t);
        gain.gain.exponentialRampToValueAtTime(0.01, t + 0.06);

        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start();
        osc.stop(t + 0.06);
    },

    playNav() {
        if (!this.sfxEnabled || !this.navSound) return;
        this.navSound.currentTime = 0;
        this.navSound.play().catch(() => {});
    },

    playSuccess() {
        if (!this.sfxEnabled || !this.successSound) return;
        this.successSound.currentTime = 0;
        this.successSound.play().catch(() => {});
    },

    playGlitch() {
        if (!this.sfxEnabled || !this.glitchSound) return;
        this.glitchSound.currentTime = 0;
        this.glitchSound.volume = 0.35;
        this.glitchSound.play().catch(() => {});
    }
};

document.addEventListener(
    'click',
    () => {
        if (!AudioSys.ctx) AudioSys.init();
    },
    { once: true }
);

/* ==========================================================================
   2. THEME (DARK / LIGHT) + NAVIGATION
   ========================================================================== */

function applyThemeFromPrefs() {
    const theme = prefs.theme || 'dark';
    const body = document.body;
    const themeToggle = document.getElementById('theme-toggle');

    if (theme === 'light') {
        body.classList.add('theme-light');
        if (themeToggle) themeToggle.innerHTML = '<i class="fas fa-moon"></i>';
    } else {
        body.classList.remove('theme-light');
        if (themeToggle) themeToggle.innerHTML = '<i class="fas fa-sun"></i>';
    }
}

function setTheme(theme) {
    prefs.theme = theme;
    Settings.save(prefs);
    applyThemeFromPrefs();
}

function toggleTheme() {
    const current = prefs.theme || 'dark';
    setTheme(current === 'dark' ? 'light' : 'dark');
    AudioSys.playClick();
}

function scrollToSection(id) {
    const el = document.getElementById(id);
    if (el) {
        const y = el.getBoundingClientRect().top + window.pageYOffset - 90;
        window.scrollTo({ top: y, behavior: 'smooth' });
    }
    const navMenu = document.getElementById('nav-menu');
    navMenu.classList.remove('active');
    AudioSys.playNav();
}

function setupNavigation() {
    const brandHome = document.getElementById('brand-home');
    const mobileToggle = document.getElementById('mobile-toggle');
    const navMenu = document.getElementById('nav-menu');
    const navItems = document.querySelectorAll('.nav-item[data-section]');
    const heroButtons = document.querySelectorAll('.hero-actions .btn[data-section]');
    const themeToggle = document.getElementById('theme-toggle');

    if (brandHome) {
        brandHome.addEventListener('click', () => {
            window.scrollTo({ top: 0, behavior: 'smooth' });
            AudioSys.playNav();
        });
    }

    if (mobileToggle) {
        mobileToggle.addEventListener('click', () => {
            navMenu.classList.toggle('active');
            AudioSys.playClick();
        });
    }

    [...navItems, ...heroButtons].forEach((btn) => {
        btn.addEventListener('click', () => {
            const section = btn.getAttribute('data-section');
            if (section) scrollToSection(section);
        });
    });

    if (themeToggle) {
        themeToggle.addEventListener('click', toggleTheme);
    }

    // Highlight nav on scroll
    const sections = document.querySelectorAll('section.page');
    window.addEventListener('scroll', () => {
        let currentId = 'home';
        const threshold = window.innerHeight / 3;
        sections.forEach((sec) => {
            const rect = sec.getBoundingClientRect();
            if (rect.top <= threshold && rect.bottom >= threshold) {
                currentId = sec.id;
            }
        });
        navItems.forEach((item) => {
            item.classList.toggle('active', item.getAttribute('data-section') === currentId);
        });
    });
}

// Magnetic hover effects
function setupMagnetics() {
    const magnets = document.querySelectorAll('[data-magnet="true"]');
    magnets.forEach((el) => {
        el.addEventListener('mouseenter', () => {
            document.body.classList.add('hovered');
        });
        el.addEventListener('mouseleave', () => {
            document.body.classList.remove('hovered');
            gsap.to(el, { x: 0, y: 0, duration: 0.5 });
        });
        el.addEventListener('mousemove', (e) => {
            const rect = el.getBoundingClientRect();
            const x = e.clientX - rect.left - rect.width / 2;
            const y = e.clientY - rect.top - rect.height / 2;
            gsap.to(el, { x: x * 0.15, y: y * 0.15, duration: 0.3 });
        });
    });
}

// Tilt effect
function setupTilt() {
    const tiltElements = document.querySelectorAll('[data-tilt]');
    tiltElements.forEach((el) => {
        el.addEventListener('mousemove', (e) => {
            const rect = el.getBoundingClientRect();
            const x = e.clientX - rect.left;
            const y = e.clientY - rect.top;

            const centerX = rect.width / 2;
            const centerY = rect.height / 2;

            const rotateX = (y - centerY) / 10;
            const rotateY = (centerX - x) / 10;

            gsap.to(el, {
                rotationX: rotateX,
                rotationY: rotateY,
                transformPerspective: 500,
                duration: 0.3
            });
        });

        el.addEventListener('mouseleave', () => {
            gsap.to(el, {
                rotationX: 0,
                rotationY: 0,
                duration: 0.5
            });
        });
    });
}

/* ==========================================================================
   3. THREE.JS BACKGROUND (ENHANCED)
   ========================================================================== */

const World = {
    init() {
        const canvas = document.getElementById('webgl-bg');
        if (!canvas || !window.THREE) return;

        const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
        renderer.setSize(window.innerWidth, window.innerHeight);
        renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

        const scene = new THREE.Scene();
        const camera = new THREE.PerspectiveCamera(
            75,
            window.innerWidth / window.innerHeight,
            0.1,
            1000
        );
        camera.position.z = 5;

        const geometry = new THREE.BufferGeometry();
        const count = 2000;
        const positions = new Float32Array(count * 3);
        const colors = new Float32Array(count * 3);

        for (let i = 0; i < count * 3; i += 3) {
            positions[i] = (Math.random() - 0.5) * 30;
            positions[i + 1] = (Math.random() - 0.5) * 30;
            positions[i + 2] = (Math.random() - 0.5) * 30;

            const color = Math.random() > 0.7 ? 0.5 : Math.random() > 0.5 ? 0.8 : 1.0;
            colors[i] = color;
            colors[i + 1] = color;
            colors[i + 2] = color;
        }

        geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
        geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));

        const material = new THREE.PointsMaterial({
            size: 0.05,
            vertexColors: true,
            transparent: true,
            opacity: 0.8
        });

        const mesh = new THREE.Points(geometry, material);
        scene.add(mesh);

        const gridGeometry = new THREE.BoxGeometry(20, 20, 20, 10, 10, 10);
        const gridMaterial = new THREE.MeshBasicMaterial({
            color: 0x00aaff,
            wireframe: true,
            transparent: true,
            opacity: 0.1
        });
        const grid = new THREE.Mesh(gridGeometry, gridMaterial);
        scene.add(grid);

        let mouseX = 0;
        let mouseY = 0;
        window.addEventListener('mousemove', (e) => {
            mouseX = (e.clientX / window.innerWidth) * 2 - 1;
            mouseY = -(e.clientY / window.innerHeight) * 2 + 1;
        });

        const clock = new THREE.Clock();
        const animate = () => {
            const elapsedTime = clock.getElapsedTime();

            mesh.rotation.y = elapsedTime * 0.1;
            mesh.rotation.x = mouseY * 0.5;
            mesh.rotation.y += mouseX * 0.5;

            grid.rotation.y = elapsedTime * 0.05;
            grid.rotation.x = elapsedTime * 0.03;

            const pos = geometry.attributes.position.array;
            for (let i = 1; i < count * 3; i += 3) {
                pos[i] -= 0.02 + Math.sin(elapsedTime + pos[i - 1]) * 0.01;
                if (pos[i] < -15) pos[i] = 15;
            }
            geometry.attributes.position.needsUpdate = true;

            renderer.render(scene, camera);
            requestAnimationFrame(animate);
        };
        animate();

        window.addEventListener('resize', () => {
            camera.aspect = window.innerWidth / window.innerHeight;
            camera.updateProjectionMatrix();
            renderer.setSize(window.innerWidth, window.innerHeight);
        });
    }
};

/* ==========================================================================
   4. MATRIX RAIN EFFECT
   ========================================================================== */

const MatrixRain = {
    canvas: document.getElementById('matrix-canvas'),
    ctx: null,
    chars: 'アイウエオカキクケコサシスセソタチツテトナニヌネノハヒフヘホマミムメモヤユヨラリルレロワヲン0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ',
    fontSize: 14,
    columns: 0,
    drops: [],

    init() {
        if (!this.canvas) return;
        this.ctx = this.canvas.getContext('2d');
        this.resize();
        this.animate();
    },

    resize() {
        this.canvas.width = window.innerWidth;
        this.canvas.height = window.innerHeight;
        this.columns = Math.floor(this.canvas.width / this.fontSize);
        this.drops = Array(this.columns).fill(1);
    },

    animate() {
        if (!this.ctx) return;

        this.ctx.fillStyle = 'rgba(5, 5, 5, 0.05)';
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

        this.ctx.fillStyle = '#00f0ff';
        this.ctx.font = `${this.fontSize}px monospace`;

        for (let i = 0; i < this.drops.length; i++) {
            const text = this.chars.charAt(Math.floor(Math.random() * this.chars.length));
            this.ctx.fillText(text, i * this.fontSize, this.drops[i] * this.fontSize);

            if (this.drops[i] * this.fontSize > this.canvas.height && Math.random() > 0.975) {
                this.drops[i] = 0;
            }
            this.drops[i]++;
        }

        requestAnimationFrame(() => this.animate());
    }
};

/* ==========================================================================
   5. TERMINAL & TYPEWRITER
   ========================================================================== */

const Terminal = {
    el: document.getElementById('terminal'),
    output: document.getElementById('term-output'),
    input: document.getElementById('term-input'),

    toggle() {
        this.el.classList.toggle('open');
        AudioSys.playClick();
        if (this.el.classList.contains('open')) {
            setTimeout(() => this.input.focus(), 100);
        }
    },

    log(msg, type = '') {
        const div = document.createElement('div');
        div.className = `term-line ${type}`;
        div.innerText = msg;
        this.output.appendChild(div);
        this.output.scrollTop = this.output.scrollHeight;
    }
};

function setupTerminal() {
    const terminalToggle = document.getElementById('terminal-toggle');
    const terminalClose = document.getElementById('terminal-close');

    if (terminalToggle) {
        terminalToggle.addEventListener('click', () => Terminal.toggle());
    }
    if (terminalClose) {
        terminalClose.addEventListener('click', () => Terminal.toggle());
    }

    Terminal.input.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
            const raw = e.target.value.trim();
            const val = raw.toLowerCase();
            Terminal.log(`root@icfai:~# ${raw}`);

            const knownSections = [
                'home',
                'about',
                'domains',
                'projects',
                'events',
                'resources',
                'team',
                'join'
            ];

            if (val === 'help') {
                Terminal.log(
                    'COMMANDS: home, about, domains, projects, events, resources, team, join, music, sfx, theme, dark, light, clear',
                    'success'
                );
            } else if (val === 'clear') {
                Terminal.output.innerHTML = '';
            } else if (knownSections.includes(val)) {
                Terminal.log(`Navigating to ${val}...`, 'success');
                scrollToSection(val);
                Terminal.toggle();
            } else if (val === 'music') {
                AudioSys.toggleMusic();
                Terminal.log(
                    `Background music ${AudioSys.musicEnabled ? 'enabled' : 'disabled'}`,
                    'success'
                );
            } else if (val === 'sfx') {
                AudioSys.toggleSFX();
                Terminal.log(
                    `Sound effects ${AudioSys.sfxEnabled ? 'enabled' : 'disabled'}`,
                    'success'
                );
            } else if (val === 'theme') {
                toggleTheme();
                Terminal.log(
                    `Theme switched to ${prefs.theme === 'light' ? 'light' : 'dark'}`,
                    'success'
                );
            } else if (val === 'dark') {
                setTheme('dark');
                Terminal.log('Theme set to dark.', 'success');
            } else if (val === 'light') {
                setTheme('light');
                Terminal.log('Theme set to light.', 'success');
            } else {
                Terminal.log('Command not found.', 'error');
            }

            e.target.value = '';
            AudioSys.playClick();
        }
    });
}

// Typewriter for hero code block
const Typewriter = {
    text: `class Algorac:
    def __init__(self):
        self.university = "ICFAI Tripura"
        self.mission = "Innovate. Build. Ship."
        self.domains = ["Web", "AI/ML", "IoT"]

    def join(self, name):
        # Level up with peers
        return f"Welcome, {name}! Time to build."

print(Algorac().join("Developer"))`,
    el: document.getElementById('typewriter-target'),
    index: 0,

    init() {
        if (!this.el) return;
        this.el.textContent = '';
        this.index = 0;
        this.type();
    },

    type() {
        if (this.index < this.text.length) {
            const char = this.text.charAt(this.index);
            this.el.textContent += char;
            this.index++;
            setTimeout(() => this.type(), Math.random() * 40 + 15);
        }
    }
};

/* ==========================================================================
   6. GLITCH EFFECTS
   ========================================================================== */

const GlitchFX = {
    init() {
        setInterval(() => {
            if (Math.random() > 0.7) {
                this.glitchTitle();
            }
        }, 5000);
    },

    glitchTitle() {
        const title = document.querySelector('.hero-title');
        if (title) {
            AudioSys.playGlitch();
            title.classList.add('glitch');
            setTimeout(() => {
                title.classList.remove('glitch');
            }, 500);
        }
    }
};

/* ==========================================================================
   7. PROJECT FILTER
   ========================================================================== */

function setupProjectFilter() {
    const chips = document.querySelectorAll('.chip');
    const cards = document.querySelectorAll('.project-card');
    if (!chips.length || !cards.length) return;

    chips.forEach((chip) => {
        chip.addEventListener('click', () => {
            chips.forEach((c) => c.classList.remove('chip-active'));
            chip.classList.add('chip-active');

            const filter = chip.getAttribute('data-filter');
            cards.forEach((card) => {
                const cat = card.getAttribute('data-category') || '';
                const match = filter === 'all' || cat.split(' ').includes(filter);
                gsap.to(card, { autoAlpha: match ? 1 : 0, y: match ? 0 : 20, duration: 0.25 });
                card.style.pointerEvents = match ? 'auto' : 'none';
            });

            AudioSys.playClick();
        });
    });
}

/* ==========================================================================
   8. CODE LAB
   ========================================================================== */

function setupCodeLab() {
    const editor = document.getElementById('code-editor');
    const output = document.getElementById('code-output');
    const runBtn = document.getElementById('run-code');
    if (!editor || !output || !runBtn) return;

    runBtn.addEventListener('click', () => {
        const code = editor.value;
        output.textContent = '';
        AudioSys.playClick();

        const originalConsoleLog = console.log;
        const logs = [];

        try {
            console.log = (...args) => {
                logs.push(args.join(' '));
                originalConsoleLog(...args);
            };

            const fn = new Function(code);
            fn();

            console.log = originalConsoleLog;

            if (logs.length) {
                output.textContent = logs.join('\n');
            } else {
                output.textContent = '✅ Code ran successfully (no console output).';
            }
            AudioSys.playSuccess();
        } catch (err) {
            console.log = originalConsoleLog;
            output.textContent = '❌ Error: ' + err.message;
        }
    });
}

/* ==========================================================================
   9. JOIN FORM
   ========================================================================== */

function setupJoinForm() {
    const form = document.getElementById('join-form');
    const statusEl = document.getElementById('join-status');
    if (!form || !statusEl) return;

    form.addEventListener('submit', (e) => {
        e.preventDefault();
        const name = document.getElementById('name').value.trim();
        const email = document.getElementById('email').value.trim();
        const year = document.getElementById('year').value;
        const interest = document.getElementById('interest').value;

        if (!name || !email || !year || !interest) {
            statusEl.style.color = '#ff5555';
            statusEl.textContent = 'Please fill all required fields.';
            return;
        }

        statusEl.style.color = '#cccccc';
        statusEl.textContent = 'Submitting...';

        setTimeout(() => {
            statusEl.style.color = '#00ff9d';
            statusEl.textContent = `Thanks, ${name}! Your application has been recorded.`;
            AudioSys.playSuccess();
            form.reset();
        }, 600);
    });
}

/* ==========================================================================
   10. BOOTSTRAP & ANIMATIONS
   ========================================================================== */

window.addEventListener('load', () => {
    const bar = document.getElementById('load-prog');
    const loader = document.getElementById('loader');

    gsap.to(bar, {
        width: '100%',
        duration: 1.5,
        onComplete: () => {
            gsap.to(loader, {
                y: '-100%',
                duration: 0.8,
                ease: 'power3.inOut',
                onComplete: () => {
                    // Theme + audio icons from saved prefs
                    applyThemeFromPrefs();
                    AudioSys.setInitialMusicIcon();
                    AudioSys.setInitialSFXIcon();

                    World.init();
                    MatrixRain.init();
                    Typewriter.init();
                    GlitchFX.init();
                    setupNavigation();
                    setupMagnetics();
                    setupTilt();
                    setupTerminal();
                    setupProjectFilter();
                    setupCodeLab();
                    setupJoinForm();

                    gsap.registerPlugin(ScrollTrigger);

                    gsap.utils.toArray('section.page').forEach((section) => {
                        gsap.fromTo(
                            section,
                            { y: 50, opacity: 0 },
                            {
                                y: 0,
                                opacity: 1,
                                duration: 1,
                                ease: 'power2.out',
                                scrollTrigger: {
                                    trigger: section,
                                    start: 'top 80%',
                                    end: 'bottom 20%',
                                    toggleActions: 'play none none reverse'
                                }
                            }
                        );
                    });

                    gsap.utils.toArray('.card, .resource-card, .timeline-item').forEach((item, i) => {
                        gsap.fromTo(
                            item,
                            { y: 30, opacity: 0 },
                            {
                                y: 0,
                                opacity: 1,
                                duration: 0.8,
                                delay: i * 0.05,
                                scrollTrigger: {
                                    trigger: item,
                                    start: 'top 90%',
                                    toggleActions: 'play none none reverse'
                                }
                            }
                        );
                    });
                }
            });
        }
    });
});

// Cursor follow
const cursorDot = document.getElementById('cursor-dot');
const cursorRing = document.getElementById('cursor-ring');

document.addEventListener('mousemove', (e) => {
    if (!cursorDot || !cursorRing) return;
    gsap.to(cursorDot, { x: e.clientX, y: e.clientY, duration: 0.1 });
    gsap.to(cursorRing, { x: e.clientX, y: e.clientY, duration: 0.2 });
});

// Matrix rain resize
window.addEventListener('resize', () => {
    if (MatrixRain.canvas) {
        MatrixRain.resize();
    }
});

// Audio buttons
document.addEventListener('DOMContentLoaded', () => {
    const musicBtn = document.getElementById('music-toggle');
    const sfxBtn = document.getElementById('sfx-toggle');

    if (musicBtn) {
        musicBtn.addEventListener('click', () => AudioSys.toggleMusic());
    }
    if (sfxBtn) {
        sfxBtn.addEventListener('click', () => AudioSys.toggleSFX());
    }
});
