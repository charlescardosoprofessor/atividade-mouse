document.addEventListener('DOMContentLoaded', () => {
    const playArea = document.getElementById('play-area');
    const startButton = document.getElementById('start-button');
    const difficultySelector = document.getElementById('difficulty');
    const timeDisplay = document.getElementById('time');
    const scoreDisplay = document.getElementById('score');
    const goalDisplay = document.getElementById('goal');
    const recordDisplay = document.getElementById('record');
    const progressFill = document.getElementById('progress-fill');
    const muteButton = document.getElementById('mute-button');
    const header = document.getElementById('header');
    const hint = document.getElementById('hint');

    const PLANET_TYPES = [
        { color: '#ff6b6b', dark: '#c92a2a', label: 'A' },
        { color: '#4dabf7', dark: '#1864ab', label: 'B' },
        { color: '#63e6be', dark: '#0ca678', label: 'C' },
        { color: '#ffd43b', dark: '#f08c00', label: 'D' },
        { color: '#da77f2', dark: '#9c36b5', label: 'E' },
        { color: '#ff922b', dark: '#d9480f', label: 'F' },
        { color: '#66d9e8', dark: '#0b7285', label: 'G' }
    ];

    let goal = 0;
    let placed = 0;
    let timeLeft = 0;
    let countdownId = null;
    let gameActive = false;
    let dragState = null;

    initMuteButton(muteButton);
    positionPlayArea();
    window.addEventListener('resize', positionPlayArea);

    function positionPlayArea() {
        playArea.style.top = `${header.offsetHeight}px`;
    }

    function currentLevelKey() {
        return difficultySelector.value;
    }

    function updateRecordDisplay() {
        recordDisplay.textContent = `Recorde: ${Records.get('planetas', currentLevelKey())}`;
    }

    function updateGoalPreview() {
        const opt = difficultySelector.options[difficultySelector.selectedIndex];
        goalDisplay.textContent = `Meta: ${opt.value}`;
        timeDisplay.textContent = `Tempo: ${opt.dataset.time}s`;
        updateRecordDisplay();
    }

    function updateProgress() {
        const pct = goal > 0 ? Math.min(100, (placed / goal) * 100) : 0;
        progressFill.style.width = `${pct}%`;
        const hue = Math.min(120, pct * 1.2);
        progressFill.style.backgroundColor = `hsl(${hue}, 80%, 50%)`;
    }

    function clearArea() {
        playArea.querySelectorAll('.planet, .slot').forEach((el) => el.remove());
    }

    function buildLevel(count) {
        clearArea();
        positionPlayArea();
        const areaRect = playArea.getBoundingClientRect();
        const marginY = 70;
        const usableHeight = Math.max(areaRect.height - marginY * 2, 100);

        const positionsY = [];
        for (let i = 0; i < count; i++) {
            positionsY.push(marginY + (count === 1 ? usableHeight / 2 : (usableHeight * i) / (count - 1)));
        }
        const shuffledForPlanets = shuffleArray(positionsY);
        const types = shuffleArray(PLANET_TYPES).slice(0, count);

        const slotX = areaRect.width * 0.78;
        const planetX = areaRect.width * 0.18;

        types.forEach((type, i) => {
            const size = randomInt(46, 68);

            const slot = document.createElement('div');
            slot.className = 'slot';
            slot.style.width = `${size + 14}px`;
            slot.style.height = `${size + 14}px`;
            slot.style.left = `${slotX}px`;
            slot.style.top = `${positionsY[i]}px`;
            slot.style.borderColor = type.color;
            slot.style.background = `${type.color}22`;
            slot.textContent = type.label;
            playArea.appendChild(slot);

            const planet = document.createElement('div');
            planet.className = 'planet';
            planet.style.width = `${size}px`;
            planet.style.height = `${size}px`;
            planet.style.left = `${planetX}px`;
            planet.style.top = `${shuffledForPlanets[i]}px`;
            planet.style.background = `radial-gradient(circle at 35% 30%, ${type.color}, ${type.dark})`;
            planet.textContent = type.label;
            planet.dataset.startLeft = planetX;
            planet.dataset.startTop = shuffledForPlanets[i];
            playArea.appendChild(planet);

            attachDragHandlers(planet, slot);
        });
    }

    function attachDragHandlers(planet, slot) {
        planet.addEventListener('pointerdown', (event) => {
            if (!gameActive || planet.classList.contains('correct')) return;
            planet.setPointerCapture(event.pointerId);
            planet.classList.add('dragging');
            const rect = planet.getBoundingClientRect();
            dragState = {
                el: planet,
                offsetX: event.clientX - rect.left,
                offsetY: event.clientY - rect.top
            };
        });

        planet.addEventListener('pointermove', (event) => {
            if (!dragState || dragState.el !== planet) return;
            const areaRect = playArea.getBoundingClientRect();
            const x = event.clientX - areaRect.left - dragState.offsetX + planet.offsetWidth / 2;
            const y = event.clientY - areaRect.top - dragState.offsetY + planet.offsetHeight / 2;
            planet.style.left = `${x}px`;
            planet.style.top = `${y}px`;
        });

        const endDrag = () => {
            if (!dragState || dragState.el !== planet) return;
            planet.classList.remove('dragging');
            dragState = null;

            const planetRect = planet.getBoundingClientRect();
            const slotRect = slot.getBoundingClientRect();
            const dx = (planetRect.left + planetRect.width / 2) - (slotRect.left + slotRect.width / 2);
            const dy = (planetRect.top + planetRect.height / 2) - (slotRect.top + slotRect.height / 2);
            const distance = Math.hypot(dx, dy);
            const tolerance = slotRect.width / 2;

            if (distance <= tolerance) {
                snapToSlot(planet, slot);
            } else {
                returnToStart(planet);
            }
        };

        planet.addEventListener('pointerup', endDrag);
        planet.addEventListener('pointercancel', endDrag);
    }

    function snapToSlot(planet, slot) {
        const areaRect = playArea.getBoundingClientRect();
        const slotRect = slot.getBoundingClientRect();
        planet.style.left = `${slotRect.left - areaRect.left + slotRect.width / 2}px`;
        planet.style.top = `${slotRect.top - areaRect.top + slotRect.height / 2}px`;
        planet.classList.add('correct');
        slot.classList.add('filled');
        SoundFX.drop();

        placed++;
        scoreDisplay.textContent = `Acertos: ${placed}`;
        updateProgress();

        const rect = planet.getBoundingClientRect();
        showFloatingText(rect.left + rect.width / 2, rect.top - 10, '+1', 'success');

        if (placed >= goal) {
            stopGame();
        }
    }

    function returnToStart(planet) {
        planet.style.left = `${planet.dataset.startLeft}px`;
        planet.style.top = `${planet.dataset.startTop}px`;
        planet.classList.add('shake');
        SoundFX.error();
        const rect = planet.getBoundingClientRect();
        showFloatingText(rect.left + rect.width / 2, rect.top - 10, 'tente de novo', 'miss');
        planet.addEventListener('animationend', () => planet.classList.remove('shake'), { once: true });
    }

    function updateTime() {
        if (timeLeft > 0) {
            timeLeft--;
            timeDisplay.textContent = `Tempo: ${timeLeft}s`;
            if (timeLeft <= 5 && timeLeft > 0) {
                timeDisplay.classList.add('urgent');
                SoundFX.tick();
            }
            if (timeLeft === 0) stopGame();
        }
    }

    function startGame() {
        SoundFX.unlock();
        hideEndScreen();
        const opt = difficultySelector.options[difficultySelector.selectedIndex];
        goal = parseInt(opt.value, 10);
        timeLeft = parseInt(opt.dataset.time, 10);
        placed = 0;
        gameActive = true;
        scoreDisplay.textContent = 'Acertos: 0';
        goalDisplay.textContent = `Meta: ${goal}`;
        timeDisplay.textContent = `Tempo: ${timeLeft}s`;
        timeDisplay.classList.remove('urgent');
        updateRecordDisplay();
        updateProgress();
        hint.classList.remove('hidden');
        buildLevel(goal);
        countdownId = setInterval(updateTime, 1000);
    }

    function stopGame() {
        clearInterval(countdownId);
        gameActive = false;
        hint.classList.add('hidden');

        const success = placed >= goal;
        const record = Records.submit('planetas', currentLevelKey(), placed);
        updateRecordDisplay();

        showEndScreen({
            success,
            title: success ? 'PARABÉNS!' : 'Quase lá!',
            subtitle: success
                ? 'Todos os planetas foram resgatados! Tente uma dificuldade maior.'
                : `Você encaixou ${placed} de ${goal} planetas. Tente novamente!`,
            stats: [
                { label: 'Planetas encaixados', value: placed },
                { label: 'Meta', value: goal }
            ],
            record,
            buttons: [
                { label: 'Jogar Novamente', primary: true, onClick: () => startGame() }
            ]
        });
    }

    difficultySelector.addEventListener('change', updateGoalPreview);
    startButton.addEventListener('click', startGame);

    updateGoalPreview();
});
