import { input } from './input.js';
import { Tank } from './tank.js';
import { Particle } from './particle.js';
import { generateMap, TILE_SIZE } from './map.js';
import { Flag } from './flag.js';

const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

let lastTime = 0;
let player1, player2;
let projectiles = [];
let particles = [];
let obstacles = [];
let flag;
let p1Score = 0;
let p2Score = 0;
const WIN_SCORE = 3;

let gameOver = false;
let gameStarted = false;

const goal1 = { x: 0, y: 200, w: 60, h: 200, color: 'rgba(0, 204, 255, 0.2)' };
const goal2 = { x: 740, y: 200, w: 60, h: 200, color: 'rgba(255, 68, 68, 0.2)' };

function init() {
    resize();
    window.addEventListener('resize', resize);
    
    document.getElementById('restart-btn').addEventListener('click', fullReset);
    document.getElementById('start-btn').addEventListener('click', () => {
        gameStarted = true;
        document.getElementById('instructions-overlay').classList.add('hidden');
    });
    
    fullReset();
    requestAnimationFrame(gameLoop);
}

function fullReset() {
    p1Score = 0;
    p2Score = 0;
    obstacles = generateMap();
    flag = new Flag(canvas.width / 2, canvas.height / 2);
    resetTanks();
    projectiles = [];
    particles = [];
    gameOver = false;
    document.getElementById('overlay').classList.add('hidden');
    updateUI();
}

function resetTanks() {
    player1 = new Tank(100, 300, 0, '#00ccff', {
        forward: 'KeyW', backward: 'KeyS', left: 'KeyA', right: 'KeyD', fire: 'Space'
    });
    player2 = new Tank(700, 300, Math.PI, '#ff4444', {
        forward: 'ArrowUp', backward: 'ArrowDown', left: 'ArrowLeft', right: 'ArrowRight', fire: 'Enter'
    });
}

function resize() {
    canvas.width = 800;
    canvas.height = 600;
}

function createExplosion(x, y, color, count = 10) {
    for (let i = 0; i < count; i++) {
        particles.push(new Particle(x, y, color));
    }
}

function distance(x1, y1, x2, y2) {
    return Math.hypot(x1 - x2, y1 - y2);
}

function inRect(x, y, rect) {
    return x >= rect.x && x <= rect.x + rect.w && y >= rect.y && y <= rect.y + rect.h;
}

function startRespawn(tank) {
    tank.respawning = true;
    tank.respawnTimer = 3000; // 3 seconds
    if (flag.carrier === tank) {
        flag.reset(); // Drop flag on death
    }
    createExplosion(tank.x, tank.y, tank.color, 30);
    // Move offscreen while dead
    tank.x = -1000;
    tank.y = -1000;
}

function updateRespawn(tank, deltaTime, startX, startY, startAngle) {
    if (!tank.respawning) return;
    tank.respawnTimer -= deltaTime;
    if (tank.respawnTimer <= 0) {
        tank.respawning = false;
        tank.x = startX;
        tank.y = startY;
        tank.angle = startAngle;
        tank.hp = tank.maxHp;
    }
}

function update(deltaTime, timestamp) {
    if (!gameStarted || gameOver) return;

    if (player1.hp <= 0 && !player1.respawning) startRespawn(player1);
    if (player2.hp <= 0 && !player2.respawning) startRespawn(player2);

    updateRespawn(player1, deltaTime, 100, 300, 0);
    updateRespawn(player2, deltaTime, 700, 300, Math.PI);

    if (!player1.respawning) {
        const p1Shot = player1.update(deltaTime, timestamp);
        if (p1Shot) projectiles.push(p1Shot);
    }
    if (!player2.respawning) {
        const p2Shot = player2.update(deltaTime, timestamp);
        if (p2Shot) projectiles.push(p2Shot);
    }
    
    flag.update();

    // Flag pickup logic
    [player1, player2].forEach(tank => {
        if (tank.respawning) return;
        if (!flag.carrier && distance(tank.x, tank.y, flag.x, flag.y) < 30) {
            flag.carrier = tank;
        }
    });

    // Score logic
    if (flag.carrier === player1 && inRect(flag.carrier.x, flag.carrier.y, goal1)) {
        p1Score++;
        flag.reset();
        checkWin();
    }
    if (flag.carrier === player2 && inRect(flag.carrier.x, flag.carrier.y, goal2)) {
        p2Score++;
        flag.reset();
        checkWin();
    }

    // Projectile update and collision
    projectiles.forEach(p => {
        p.update(deltaTime, canvas);
        
        if (!player1.respawning) checkProjectileTankCollision(p, player1);
        if (!player2.respawning) checkProjectileTankCollision(p, player2);
        
        // Obstacle collision
        for (let i = obstacles.length - 1; i >= 0; i--) {
            const obs = obstacles[i];
            if (p.active && p.x > obs.x && p.x < obs.x + obs.w && p.y > obs.y && p.y < obs.y + obs.h) {
                p.active = false;
                if (obs.type === 'brick') {
                    createExplosion(p.x, p.y, '#c0392b', 5);
                    obstacles.splice(i, 1); // Destroy brick
                } else {
                    createExplosion(p.x, p.y, '#fff', 3);
                }
            }
        }
    });
    
    // Tank vs Obstacle
    [player1, player2].forEach(tank => {
        if (tank.respawning) return;
        obstacles.forEach(obs => {
            if (tank.x + 15 > obs.x && tank.x - 15 < obs.x + obs.w && 
                tank.y + 15 > obs.y && tank.y - 15 < obs.y + obs.h) {
                // simple revert
                tank.x -= Math.cos(tank.angle) * tank.speed * deltaTime * (input.isPressed(tank.controls.forward) ? 1 : -1);
                tank.y -= Math.sin(tank.angle) * tank.speed * deltaTime * (input.isPressed(tank.controls.forward) ? 1 : -1);
            }
        });
    });

    particles.forEach(p => p.update(deltaTime));
    
    projectiles = projectiles.filter(p => p.active);
    particles = particles.filter(p => p.life > 0);
    
    updateUI();
}

function checkProjectileTankCollision(p, tank) {
    if (!p.active || p.owner === tank) return;
    
    const dist = distance(p.x, p.y, tank.x, tank.y);
    
    if (dist < 20) {
        tank.hp -= p.damage;
        p.active = false;
        createExplosion(p.x, p.y, tank.color, 15);
    }
}

function checkWin() {
    if (p1Score >= WIN_SCORE || p2Score >= WIN_SCORE) {
        gameOver = true;
        const winnerText = p1Score >= WIN_SCORE ? "Player 1 Wins!" : "Player 2 Wins!";
        document.getElementById('winner-text').innerText = winnerText;
        document.getElementById('overlay').classList.remove('hidden');
    }
}

function updateUI() {
    document.querySelector('#p1-health .fill').style.width = `${Math.max(0, player1.hp)}%`;
    document.querySelector('#p2-health .fill').style.width = `${Math.max(0, player2.hp)}%`;
    
    // Update labels to show score
    document.querySelector('#p1-health .label').innerText = `P1 (${p1Score})`;
    document.querySelector('#p2-health .label').innerText = `P2 (${p2Score})`;
}

function draw() {
    ctx.fillStyle = '#111';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    
    // Draw Goals
    ctx.fillStyle = goal1.color;
    ctx.fillRect(goal1.x, goal1.y, goal1.w, goal1.h);
    ctx.fillStyle = goal2.color;
    ctx.fillRect(goal2.x, goal2.y, goal2.w, goal2.h);
    
    // Draw map grid (optional, but good for aesthetics)
    ctx.strokeStyle = '#222';
    ctx.lineWidth = 1;
    for (let x = 0; x <= canvas.width; x += TILE_SIZE) {
        ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, canvas.height); ctx.stroke();
    }
    for (let y = 0; y <= canvas.height; y += TILE_SIZE) {
        ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(canvas.width, y); ctx.stroke();
    }

    // Draw obstacles
    obstacles.forEach(obs => {
        if (obs.type === 'brick') {
            ctx.fillStyle = '#a0522d'; // brick color
            ctx.fillRect(obs.x, obs.y, obs.w, obs.h);
            
            // Brick texture
            ctx.strokeStyle = '#5a2e17';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(obs.x, obs.y + obs.h / 2);
            ctx.lineTo(obs.x + obs.w, obs.y + obs.h / 2);
            ctx.moveTo(obs.x + obs.w / 2, obs.y);
            ctx.lineTo(obs.x + obs.w / 2, obs.y + obs.h / 2);
            ctx.moveTo(obs.x + obs.w / 4, obs.y + obs.h / 2);
            ctx.lineTo(obs.x + obs.w / 4, obs.y + obs.h);
            ctx.moveTo(obs.x + 3 * obs.w / 4, obs.y + obs.h / 2);
            ctx.lineTo(obs.x + 3 * obs.w / 4, obs.y + obs.h);
            ctx.stroke();
            ctx.strokeRect(obs.x, obs.y, obs.w, obs.h);
        } else if (obs.type === 'steel') {
            ctx.fillStyle = '#cccccc'; // steel color
            ctx.fillRect(obs.x, obs.y, obs.w, obs.h);
            
            // Steel texture (a bit of a shine/bevel)
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(obs.x + 2, obs.y + 2, obs.w - 4, 4);
            ctx.fillStyle = '#888888';
            ctx.fillRect(obs.x + 2, obs.y + obs.h - 6, obs.w - 4, 4);
            ctx.strokeStyle = '#666';
            ctx.strokeRect(obs.x, obs.y, obs.w, obs.h);
        }
    });

    // Draw Flag
    flag.draw(ctx);

    projectiles.forEach(p => p.draw(ctx));
    particles.forEach(p => p.draw(ctx));
    if (!player1.respawning) player1.draw(ctx);
    if (!player2.respawning) player2.draw(ctx);
}

function gameLoop(timestamp) {
    const deltaTime = timestamp - lastTime;
    lastTime = timestamp;
    
    update(deltaTime, timestamp);
    draw();
    
    requestAnimationFrame(gameLoop);
}

init();
