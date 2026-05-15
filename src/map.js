// src/map.js
export const TILE_SIZE = 40;

const layout = [
    "....................",
    "....===......===....",
    "....===......===....",
    "....===......===....",
    "........====........",
    "==..===.====.===..==",
    "==..===......===..==",
    "....................",
    "==..===......===..==",
    "==..===.====.===..==",
    "........====........",
    "....===......===....",
    "....===......===....",
    "....===......===....",
    "...................."
];

export function generateMap() {
    const obstacles = [];
    for (let y = 0; y < layout.length; y++) {
        for (let x = 0; x < layout[y].length; x++) {
            const char = layout[y][x];
            if (char === '=') {
                obstacles.push({
                    x: x * TILE_SIZE,
                    y: y * TILE_SIZE,
                    w: TILE_SIZE,
                    h: TILE_SIZE,
                    type: 'brick'
                });
            } else if (char === '#') {
                obstacles.push({
                    x: x * TILE_SIZE,
                    y: y * TILE_SIZE,
                    w: TILE_SIZE,
                    h: TILE_SIZE,
                    type: 'steel'
                });
            }
        }
    }
    return obstacles;
}
