// src/flag.js
export class Flag {
    constructor(x, y) {
        this.startX = x;
        this.startY = y;
        this.x = x;
        this.y = y;
        this.carrier = null;
        this.size = 20;
    }

    reset() {
        this.x = this.startX;
        this.y = this.startY;
        this.carrier = null;
    }

    update() {
        if (this.carrier) {
            this.x = this.carrier.x;
            this.y = this.carrier.y;
        }
    }

    draw(ctx) {
        ctx.save();
        ctx.translate(this.x, this.y);
        
        // Flag pole
        ctx.fillStyle = '#ddd';
        ctx.fillRect(-2, -this.size, 4, this.size * 2);
        
        // Flag cloth
        ctx.fillStyle = '#FFD700'; // Gold
        ctx.beginPath();
        ctx.moveTo(2, -this.size);
        ctx.lineTo(this.size + 5, -this.size / 2);
        ctx.lineTo(2, 0);
        ctx.fill();
        
        ctx.restore();
    }
}
