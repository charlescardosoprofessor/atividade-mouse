// Utilitários compartilhados entre as atividades de treino de mouse:
// sons sintetizados, recordes (localStorage), textos flutuantes e a tela de fim de jogo.

const SoundFX = (() => {
    let ctx = null;
    let muted = localStorage.getItem('mouseTrainer_muted') === 'true';

    function ensureCtx() {
        if (!ctx) {
            const AudioContextClass = window.AudioContext || window.webkitAudioContext;
            ctx = new AudioContextClass();
        }
        if (ctx.state === 'suspended') ctx.resume();
        return ctx;
    }

    function tone(freq, duration, type = 'sine', startGain = 0.15, delay = 0) {
        if (muted) return;
        const audioCtx = ensureCtx();
        const now = audioCtx.currentTime + delay;
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(freq, now);
        gain.gain.setValueAtTime(startGain, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.start(now);
        osc.stop(now + duration + 0.02);
    }

    return {
        isMuted: () => muted,
        setMuted(value) {
            muted = value;
            localStorage.setItem('mouseTrainer_muted', String(muted));
        },
        toggleMuted() {
            this.setMuted(!muted);
            return muted;
        },
        unlock() { ensureCtx(); },
        hit() { tone(880, 0.12, 'triangle', 0.18); },
        miss() { tone(180, 0.1, 'sawtooth', 0.08); },
        tick() { tone(660, 0.06, 'square', 0.1); },
        drop() { tone(520, 0.1, 'triangle', 0.15); tone(780, 0.12, 'triangle', 0.12, 0.06); },
        error() { tone(220, 0.18, 'sawtooth', 0.1); },
        victory() {
            [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.18, 'triangle', 0.16, i * 0.12));
        },
        fail() {
            [392, 330, 262].forEach((f, i) => tone(f, 0.22, 'sine', 0.12, i * 0.14));
        }
    };
})();

const Records = {
    key(prefix, level) { return `mouseTrainer_${prefix}_recorde_${level}`; },
    get(prefix, level) {
        const raw = localStorage.getItem(this.key(prefix, level));
        return raw ? parseInt(raw, 10) : 0;
    },
    submit(prefix, level, value) {
        const current = this.get(prefix, level);
        if (value > current) {
            localStorage.setItem(this.key(prefix, level), String(value));
            return { isNew: true, value };
        }
        return { isNew: false, value: current };
    }
};

function initMuteButton(buttonEl) {
    if (!buttonEl) return;
    const render = () => {
        buttonEl.textContent = SoundFX.isMuted() ? '🔇' : '🔊';
        buttonEl.setAttribute('aria-label', SoundFX.isMuted() ? 'Ativar som' : 'Desativar som');
    };
    render();
    buttonEl.addEventListener('click', () => {
        SoundFX.unlock();
        SoundFX.toggleMuted();
        render();
    });
}

function showFloatingText(x, y, text, className = '') {
    const el = document.createElement('div');
    el.className = `floating-text ${className}`;
    el.textContent = text;
    el.style.left = `${x}px`;
    el.style.top = `${y}px`;
    document.body.appendChild(el);
    el.addEventListener('animationend', () => el.remove());
}

function showHitBurst(x, y, variant = '') {
    const el = document.createElement('div');
    el.className = `hit-burst ${variant}`;
    el.style.left = `${x}px`;
    el.style.top = `${y}px`;
    document.body.appendChild(el);
    el.addEventListener('animationend', () => el.remove());
}

function showEndScreen({ success, title, subtitle, stats = [], record = null, buttons = [] }) {
    const screen = document.getElementById('end-screen');
    if (!screen) return;
    screen.classList.toggle('success', success);
    screen.classList.toggle('failure', !success);

    screen.querySelector('.end-icon').textContent = success ? '🎉' : '🔁';
    screen.querySelector('.end-title').textContent = title;
    screen.querySelector('.end-subtitle').textContent = subtitle;

    const statsEl = screen.querySelector('.end-stats');
    statsEl.innerHTML = '';
    stats.forEach(({ label, value }) => {
        const row = document.createElement('div');
        row.className = 'end-stat';
        const labelSpan = document.createElement('span');
        labelSpan.textContent = label;
        const valueStrong = document.createElement('strong');
        valueStrong.textContent = value;
        row.appendChild(labelSpan);
        row.appendChild(valueStrong);
        statsEl.appendChild(row);
    });

    const recordEl = screen.querySelector('.end-record');
    if (record && record.isNew) {
        recordEl.textContent = `🏆 Novo recorde: ${record.value}!`;
        recordEl.classList.remove('hidden');
    } else {
        recordEl.classList.add('hidden');
    }

    const buttonsEl = screen.querySelector('.end-buttons');
    buttonsEl.innerHTML = '';
    buttons.forEach(({ label, onClick, primary }) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.textContent = label;
        btn.className = primary ? 'btn-primary' : 'btn-secondary';
        btn.addEventListener('click', onClick);
        buttonsEl.appendChild(btn);
    });

    const fireworks = screen.querySelector('.fireworks');
    if (fireworks) fireworks.classList.toggle('hidden', !success);

    screen.classList.add('visible');

    if (success) SoundFX.victory(); else SoundFX.fail();
}

function hideEndScreen() {
    const screen = document.getElementById('end-screen');
    if (!screen) return;
    screen.classList.remove('visible');
}

function randomInt(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
}

function shuffleArray(array) {
    const copy = [...array];
    for (let i = copy.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
}
