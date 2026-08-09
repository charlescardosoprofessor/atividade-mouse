document.addEventListener('DOMContentLoaded', () => {
    const ball = document.getElementById('ball');
    const startButton = document.getElementById('start-button');
    const speedSelector = document.getElementById('speed');
    const timeDisplay = document.getElementById('time');
    const scoreDisplay = document.getElementById('score');
    const goalDisplay = document.getElementById('goal');
    const recordDisplay = document.getElementById('record');
    const progressFill = document.getElementById('progress-fill');
    const muteButton = document.getElementById('mute-button');
    const header = document.getElementById('header');

    const TOTAL_TIME = 30;
    const COMBO_WINDOW_MS = 700;

    let intervalId;
    let countdownId;
    let clickCount = 0;
    let timeLeft = TOTAL_TIME;
    let goal = 0;
    let gameActive = false;
    let comboCount = 0;
    let lastHitAt = 0;

    initMuteButton(muteButton);

    function currentSpeedKey() {
        return speedSelector.value;
    }

    function updateRecordDisplay() {
        recordDisplay.textContent = `Recorde: ${Records.get('nave', currentSpeedKey())}`;
    }

    function updateGoalPreview() {
        const meta = parseInt(speedSelector.options[speedSelector.selectedIndex].dataset.meta, 10);
        goalDisplay.textContent = `Meta: ${meta}`;
        updateRecordDisplay();
    }

    function updateProgress() {
        const pct = goal > 0 ? Math.min(100, (clickCount / goal) * 100) : 0;
        progressFill.style.width = `${pct}%`;
        const hue = Math.min(120, pct * 1.2);
        progressFill.style.backgroundColor = `hsl(${hue}, 80%, 50%)`;
    }

    function moveBall() {
        const headerHeight = header.offsetHeight;
        const x = Math.random() * (window.innerWidth - 50);
        const y = Math.random() * (window.innerHeight - 50 - headerHeight) + headerHeight;
        ball.style.left = `${x}px`;
        ball.style.top = `${y}px`;
        ball.style.setProperty('--rot', `${randomInt(-15, 15)}deg`);
        ball.classList.remove('spawn');
        // força reflow para reiniciar a animação de entrada a cada reposicionamento
        void ball.offsetWidth;
        ball.classList.add('spawn');
    }

    function updateTime() {
        if (timeLeft > 0) {
            timeLeft--;
            timeDisplay.textContent = `Tempo: ${timeLeft}s`;
            if (timeLeft <= 5 && timeLeft > 0) {
                timeDisplay.classList.add('urgent');
                SoundFX.tick();
            }
            if (timeLeft === 0) {
                stopGame();
            }
        }
    }

    function startGame() {
        SoundFX.unlock();
        hideEndScreen();
        const speed = parseInt(speedSelector.value, 10);
        goal = parseInt(speedSelector.options[speedSelector.selectedIndex].dataset.meta, 10);
        clickCount = 0;
        comboCount = 0;
        timeLeft = TOTAL_TIME;
        gameActive = true;
        timeDisplay.textContent = `Tempo: ${TOTAL_TIME}s`;
        timeDisplay.classList.remove('urgent');
        scoreDisplay.textContent = 'Acertos: 0';
        goalDisplay.textContent = `Meta: ${goal}`;
        updateRecordDisplay();
        updateProgress();
        ball.style.display = 'block';
        document.body.classList.add('playing');
        moveBall();
        intervalId = setInterval(moveBall, speed);
        countdownId = setInterval(updateTime, 1000);
    }

    function stopGame() {
        clearInterval(intervalId);
        clearInterval(countdownId);
        gameActive = false;
        ball.style.display = 'none';
        ball.classList.remove('spawn');
        document.body.classList.remove('playing');

        const success = clickCount >= goal;
        const record = Records.submit('nave', currentSpeedKey(), clickCount);
        updateRecordDisplay();

        const options = speedSelector.options;
        const hasNextSpeed = success && speedSelector.selectedIndex < options.length - 1;

        const buttons = [
            {
                label: 'Jogar Novamente',
                primary: !hasNextSpeed,
                onClick: () => startGame()
            }
        ];
        if (hasNextSpeed) {
            buttons.push({
                label: 'Próxima Velocidade →',
                primary: true,
                onClick: () => {
                    speedSelector.selectedIndex += 1;
                    updateGoalPreview();
                    startGame();
                }
            });
        }

        showEndScreen({
            success,
            title: success ? 'PARABÉNS!' : 'Quase lá!',
            subtitle: success
                ? 'Você bateu a meta! Tente a próxima velocidade.'
                : `Você não atingiu a meta de ${goal} cliques. Tente novamente!`,
            stats: [
                { label: 'Acertos', value: clickCount },
                { label: 'Meta', value: goal },
                { label: 'Tempo', value: `${TOTAL_TIME}s` }
            ],
            record,
            buttons
        });
    }

    ball.addEventListener('click', (event) => {
        if (!gameActive) return;
        event.stopPropagation();
        clickCount++;
        scoreDisplay.textContent = `Acertos: ${clickCount}`;
        updateProgress();

        const now = performance.now();
        comboCount = (now - lastHitAt) < COMBO_WINDOW_MS ? comboCount + 1 : 1;
        lastHitAt = now;

        const rect = ball.getBoundingClientRect();
        const cx = rect.left + rect.width / 2;
        const cy = rect.top + rect.height / 2;
        showHitBurst(cx, cy);
        if (comboCount >= 2) {
            showFloatingText(cx, cy - 20, `Combo x${comboCount}!`, 'combo');
        } else {
            showFloatingText(cx, cy - 20, '+1', 'success');
        }
        SoundFX.hit();

        moveBall();
    });

    document.addEventListener('click', (event) => {
        if (!gameActive) return;
        if (header.contains(event.target) || ball.contains(event.target)) return;
        comboCount = 0;
        SoundFX.miss();
        showHitBurst(event.clientX, event.clientY, 'miss-burst');
        showFloatingText(event.clientX, event.clientY - 20, 'errou', 'miss');
    });

    speedSelector.addEventListener('change', updateGoalPreview);

    startButton.addEventListener('click', startGame);

    updateGoalPreview();
});
