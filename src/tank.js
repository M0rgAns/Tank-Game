import { input } from './input.js';
import { Projectile } from './projectile.js';

export class Tank {
    constructor(x, y, angle, color, controls) {
        this.x = x;
        this.y = y;
        this.angle = angle; // Radians
        this.color = color;
        this.controls = controls; // { forward, backward, left, right, fire }
        
        this.width = 40;
        this.height = 30;
        this.speed = 0.15;
        this.rotationSpeed = 0.003;
        
        this.hp = 100;
        this.maxHp = 100;
        
        this.fireCooldown = 600; // ms
        this.lastFireTime = 0;
    }

    update(deltaTime, currentTime) {
        // Handle rotation
        if (input.isPressed(this.controls.left)) {
            this.angle -= this.rotationSpeed * deltaTime;
        }
        if (input.isPressed(this.controls.right)) {
            this.angle += this.rotationSpeed * deltaTime;
        }

        // Handle movement
        let moveDirection = 0;
        if (input.isPressed(this.controls.forward)) {
            moveDirection = 1;
        } else if (input.isPressed(this.controls.backward)) {
            moveDirection = -1;
        }

        if (moveDirection !== 0) {
            const nextX = this.x + Math.cos(this.angle) * this.speed * moveDirection * deltaTime;
            const nextY = this.y + Math.sin(this.angle) * this.speed * moveDirection * deltaTime;
            
            // Basic screen bounds check
            if (nextX > 20 && nextX < 780) this.x = nextX;
            if (nextY > 20 && nextY < 580) this.y = nextY;
        }
        
        // Handle firing
        if (input.isPressed(this.controls.fire) && currentTime - this.lastFireTime > this.fireCooldown) {
            this.lastFireTime = currentTime;
            return this.fire();
        }
        return null;
    }

    fire() {
        // Calculate barrel end position
        const barrelLen = 25;
        const fireX = this.x + Math.cos(this.angle) * barrelLen;
        const fireY = this.y + Math.sin(this.angle) * barrelLen;
        
        return new Projectile(fireX, fireY, this.angle, this.color, this);
    }

    draw(ctx) {
        ctx.save();
        ctx.translate(this.x, this.y);
        ctx.rotate(this.angle);

        // Draw body
        ctx.fillStyle = this.color;
        ctx.strokeStyle = '#fff';
        ctx.lineWidth = 2;
        
        // Main hull
        ctx.beginPath();
        ctx.roundRect(-this.width / 2, -this.height / 2, this.width, this.height, 5);
        ctx.fill();
        ctx.stroke();

        // Turret
        ctx.fillStyle = this.adjustColor(this.color, -20);
        ctx.beginPath();
        ctx.arc(0, 0, 10, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Barrel
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.moveTo(10, 0);
        ctx.lineTo(25, 0);
        ctx.stroke();

        ctx.restore();
        
        // Health bar above tank
        this.drawHealthBar(ctx);
    }

    drawHealthBar(ctx) {
        const barWidth = 40;
        const barHeight = 4;
        const padding = 25;
        
        ctx.fillStyle = '#444';
        ctx.fillRect(this.x - barWidth / 2, this.y - padding, barWidth, barHeight);
        
        const healthPercent = Math.max(0, this.hp / this.maxHp);
        ctx.fillStyle = this.color;
        ctx.fillRect(this.x - barWidth / 2, this.y - padding, barWidth * healthPercent, barHeight);
    }

    adjustColor(hex, amount) {
        return hex + '88'; // Quick alpha trick for turret contrast
    }
}
