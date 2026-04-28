const canvas = document.getElementById("game-canvas");
const ctx = canvas.getContext("2d");
const scoreEl = document.getElementById("score");
const bestScoreEl = document.getElementById("best-score");
const messageEl = document.getElementById("message");
const startBtn = document.getElementById("start-btn");

const WIDTH = canvas.width;
const HEIGHT = canvas.height;

const player = {
  width: 46,
  height: 26,
  x: WIDTH / 2 - 23,
  y: HEIGHT - 65,
  speed: 6,
};

const state = {
  running: false,
  score: 0,
  bestScore: Number(localStorage.getItem("space-dodger-best") || 0),
  asteroids: [],
  stars: Array.from({ length: 60 }, () => ({
    x: Math.random() * WIDTH,
    y: Math.random() * HEIGHT,
    r: Math.random() * 1.8 + 0.3,
    speed: Math.random() * 0.9 + 0.3,
  })),
  controls: {
    left: false,
    right: false,
  },
  spawnTimer: 0,
  spawnEveryMs: 700,
  lastTime: 0,
};

bestScoreEl.textContent = String(state.bestScore);

function resetRound() {
  state.score = 0;
  state.asteroids = [];
  state.spawnTimer = 0;
  player.x = WIDTH / 2 - player.width / 2;
  scoreEl.textContent = "0";
  messageEl.textContent = "Good luck, pilot.";
}

function spawnAsteroid() {
  const size = Math.random() * 25 + 22;
  const speed = Math.random() * 2 + 2;
  state.asteroids.push({
    x: Math.random() * (WIDTH - size),
    y: -size,
    size,
    speed,
    wobble: Math.random() * Math.PI * 2,
  });
}

function update(deltaMs) {
  if (state.controls.left) player.x -= player.speed;
  if (state.controls.right) player.x += player.speed;
  player.x = Math.max(0, Math.min(WIDTH - player.width, player.x));

  for (const star of state.stars) {
    star.y += star.speed;
    if (star.y > HEIGHT) {
      star.y = -3;
      star.x = Math.random() * WIDTH;
    }
  }

  state.spawnTimer += deltaMs;
  if (state.spawnTimer >= state.spawnEveryMs) {
    state.spawnTimer = 0;
    spawnAsteroid();
  }

  for (let i = state.asteroids.length - 1; i >= 0; i--) {
    const a = state.asteroids[i];
    a.y += a.speed;
    a.wobble += 0.05;
    a.x += Math.sin(a.wobble) * 0.8;

    if (a.y > HEIGHT + a.size) {
      state.asteroids.splice(i, 1);
      state.score += 1;
      scoreEl.textContent = String(state.score);
      continue;
    }

    if (collides(a, player)) {
      endGame();
      return;
    }
  }
}

function collides(asteroid, ship) {
  return (
    asteroid.x < ship.x + ship.width &&
    asteroid.x + asteroid.size > ship.x &&
    asteroid.y < ship.y + ship.height &&
    asteroid.y + asteroid.size > ship.y
  );
}

function draw() {
  ctx.clearRect(0, 0, WIDTH, HEIGHT);

  for (const star of state.stars) {
    ctx.beginPath();
    ctx.arc(star.x, star.y, star.r, 0, Math.PI * 2);
    ctx.fillStyle = "#9eb7ff";
    ctx.fill();
  }

  for (const a of state.asteroids) {
    ctx.save();
    ctx.translate(a.x + a.size / 2, a.y + a.size / 2);
    ctx.rotate(a.wobble / 2);
    ctx.fillStyle = "#7f8ea8";
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const angle = (Math.PI * 2 * i) / 8;
      const radius = a.size / 2 + (i % 2 ? 3 : -3);
      const px = Math.cos(angle) * radius;
      const py = Math.sin(angle) * radius;
      i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  drawShip(player.x, player.y);
}

function drawShip(x, y) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = "#59f1ff";

  ctx.beginPath();
  ctx.moveTo(player.width / 2, 0);
  ctx.lineTo(player.width, player.height);
  ctx.lineTo(player.width / 2, player.height - 8);
  ctx.lineTo(0, player.height);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = "#8fffbe";
  ctx.fillRect(player.width / 2 - 5, player.height - 8, 10, 10);
  ctx.restore();
}

function tick(timestamp) {
  if (!state.running) return;
  const delta = Math.min(32, timestamp - state.lastTime);
  state.lastTime = timestamp;

  update(delta);
  draw();
  requestAnimationFrame(tick);
}

function startGame() {
  resetRound();
  state.running = true;
  state.lastTime = performance.now();
  messageEl.textContent = "Survive as long as you can.";
  requestAnimationFrame(tick);
}

function endGame() {
  state.running = false;
  if (state.score > state.bestScore) {
    state.bestScore = state.score;
    localStorage.setItem("space-dodger-best", String(state.bestScore));
    bestScoreEl.textContent = String(state.bestScore);
  }
  messageEl.innerHTML = `💥 Game over. Final score: <strong>${state.score}</strong>. Press Start to retry.`;
}

window.addEventListener("keydown", (event) => {
  if (event.key === "ArrowLeft" || event.key.toLowerCase() === "a") {
    state.controls.left = true;
  }
  if (event.key === "ArrowRight" || event.key.toLowerCase() === "d") {
    state.controls.right = true;
  }
});

window.addEventListener("keyup", (event) => {
  if (event.key === "ArrowLeft" || event.key.toLowerCase() === "a") {
    state.controls.left = false;
  }
  if (event.key === "ArrowRight" || event.key.toLowerCase() === "d") {
    state.controls.right = false;
  }
});

startBtn.addEventListener("click", () => {
  if (!state.running) {
    startGame();
  }
});

draw();
