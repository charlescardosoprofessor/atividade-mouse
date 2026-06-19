document.addEventListener('DOMContentLoaded', () => {
    const ball = document.getElementById('ball');
    const startButton = document.getElementById('start-button');
    const speedSelector = document.getElementById('speed');
    const timeDisplay = document.getElementById('time');
    const scoreDisplay = document.getElementById('score');
    const goalDisplay = document.getElementById('goal');
    const congratsMessage = document.getElementById('congrats-message');

    let intervalId;
    let countdownId;
    let clickCount = 0;
    let timeLeft = 30; // Contagem regressiva de 30 segundos
    let goal = 0;
    const headerHeight = document.getElementById('header').offsetHeight;

    function moveBall() {
        const x = Math.random() * (window.innerWidth - 50);
        const y = Math.random() * (window.innerHeight - 50 - headerHeight) + headerHeight;
        ball.style.left = `${x}px`;
        ball.style.top = `${y}px`;
    }

    function updateTime() {
        if (timeLeft > 0) {
            timeLeft--;
            timeDisplay.textContent = `Tempo: ${timeLeft}s`;
        } else {
            stopGame();
        }
    }

    function startGame() {
        const speed = parseInt(speedSelector.value, 10);
        goal = parseInt(speedSelector.options[speedSelector.selectedIndex].dataset.meta, 10);
        clickCount = 0;
        timeLeft = 30; // Reiniciar contagem regressiva
        timeDisplay.textContent = 'Tempo: 30s';
        scoreDisplay.textContent = 'Acertos: 0';
        goalDisplay.textContent = `Meta: ${goal}`;
        ball.style.display = 'block';
        congratsMessage.classList.add('hidden');
        congratsMessage.classList.remove('visible');
        moveBall();
        intervalId = setInterval(moveBall, speed);
        countdownId = setInterval(updateTime, 1000);
    }

    function stopGame() {
        clearInterval(intervalId);
        clearInterval(countdownId);
        ball.style.display = 'none';
        if (clickCount >= goal) {
            congratsMessage.classList.add('visible');
        } else {
            alert(`Fim de jogo! Você clicou na bolinha ${clickCount} vezes. Tente novamente para atingir a meta de ${goal} cliques.`);
        }
    }

    ball.addEventListener('click', () => {
        clickCount++;
        scoreDisplay.textContent = `Acertos: ${clickCount}`;
        moveBall();
    });

    startButton.addEventListener('click', () => {
        congratsMessage.classList.add('hidden');
        congratsMessage.classList.remove('visible');
        startGame();
    });
});
