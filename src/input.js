/**
 * Centralized input management to track key states.
 */
class InputHandler {
    constructor() {
        this.keys = new Set();
        
        window.addEventListener('keydown', (e) => {
            this.keys.add(e.code);
        });
        
        window.addEventListener('keyup', (e) => {
            this.keys.delete(e.code);
        });
    }
    
    isPressed(code) {
        return this.keys.has(code);
    }
}

export const input = new InputHandler();
