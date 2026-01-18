const ROWS = 20;
const COLS = 10;
let board = Array(ROWS).fill().map(() => Array(COLS).fill(0));
let score = 0;
let level = 1;
let lines = 0;
let dropTime = 0;
let lastTime = 0;
let gameRunning = true;
let isPaused = false;

const colors = [
    '#000',
    '#FF0D72', 
    '#0DC2FF', 
    '#0DFF72', 
    '#F538FF', 
    '#FF8E0D', 
    '#FFE138', 
    '#3877FF'  
];

const rotations = {
    1: [ 
        [[1,1,1,1]],
        [[1],[1],[1],[1]]
    ],
    2: [ 
        [[2,2],[2,2]]
    ],
    3: [
        [[0,3,0],[3,3,3]],
        [[3,0],[3,3],[3,0]],
        [[3,3,3],[0,3,0]],
        [[0,3],[3,3],[0,3]]
    ],
    4: [ 
        [[0,4,4],[4,4,0]],
        [[4,0],[4,4],[0,4]]
    ],
    5: [ 
        [[5,5,0],[0,5,5]],
        [[0,5],[5,5],[5,0]]
    ],
    6: [
        [[6,0,0],[6,6,6]],
        [[6,6],[6,0],[6,0]],
        [[6,6,6],[0,0,6]],
        [[0,6],[0,6],[6,6]]
    ],
    7: [ 
        [[0,0,7],[7,7,7]],
        [[7,0],[7,0],[7,7]],
        [[7,7,7],[7,0,0]],
        [[7,7],[0,7],[0,7]]
    ]
};

let currentPiece = null;
let nextPiece = null;
let boardCells = [];

function initBoard() {
    const boardEl = document.getElementById('tetris-board');
    boardEl.innerHTML = '';
    boardCells = [];
    
    for (let row = 0; row < ROWS; row++) {
        boardCells[row] = [];
        for (let col = 0; col < COLS; col++) {
            const cell = document.createElement('div');
            cell.className = 'cell';
            boardEl.appendChild(cell);
            boardCells[row][col] = cell;
        }
    }

    const nextEl = document.getElementById('next-piece');
    nextEl.innerHTML = '';
    for (let i = 0; i < 16; i++) {
        const cell = document.createElement('div');
        cell.className = 'cell';
        nextEl.appendChild(cell);
    }
}

function createPiece() {
    const type = Math.floor(Math.random() * 7) + 1;
    return {
        type: type,
        shape: rotations[type][0],
        x: Math.floor(COLS / 2) - Math.floor(rotations[type][0][0].length / 2),
        y: 0,
        rotation: 0
    };
}

function renderBoard() {
    for (let row = 0; row < ROWS; row++) {
        for (let col = 0; col < COLS; col++) {
            const cell = boardCells[row][col];
            const value = board[row][col];
            
            if (value === 0) {
                cell.style.background = '#000';
                cell.classList.remove('filled');
            } else {
                cell.style.background = colors[value];
                cell.classList.add('filled');
            }
        }
    }

    if (currentPiece) {
        for (let row = 0; row < currentPiece.shape.length; row++) {
            for (let col = 0; col < currentPiece.shape[row].length; col++) {
                if (currentPiece.shape[row][col] !== 0) {
                    const boardRow = currentPiece.y + row;
                    const boardCol = currentPiece.x + col;
                    if (boardRow >= 0 && boardRow < ROWS && boardCol >= 0 && boardCol < COLS) {
                        const cell = boardCells[boardRow][boardCol];
                        cell.style.background = colors[currentPiece.type];
                        cell.classList.add('filled');
                    }
                }
            }
        }
    }
}

function renderNextPiece() {
    const nextEl = document.getElementById('next-piece');
    const cells = nextEl.querySelectorAll('.cell');
    
    cells.forEach(cell => {
        cell.style.background = '#000';
        cell.classList.remove('filled');
    });

    if (nextPiece) {
        const offsetX = Math.floor((4 - nextPiece.shape[0].length) / 2);
        const offsetY = Math.floor((4 - nextPiece.shape.length) / 2);
        
        for (let row = 0; row < nextPiece.shape.length; row++) {
            for (let col = 0; col < nextPiece.shape[row].length; col++) {
                if (nextPiece.shape[row][col] !== 0) {
                    const cellIndex = (offsetY + row) * 4 + (offsetX + col);
                    const cell = cells[cellIndex];
                    cell.style.background = colors[nextPiece.type];
                    cell.classList.add('filled');
                }
            }
        }
    }
}

function isValidMove(piece, dx, dy, newShape) {
    const shape = newShape || piece.shape;
    const newX = piece.x + dx;
    const newY = piece.y + dy;
    
    for (let row = 0; row < shape.length; row++) {
        for (let col = 0; col < shape[row].length; col++) {
            if (shape[row][col] !== 0) {
                const x = newX + col;
                const y = newY + row;
                
                if (x < 0 || x >= COLS || y >= ROWS) return false;
                if (y >= 0 && board[y][x] !== 0) return false;
            }
        }
    }
    return true;
}

function placePiece() {
    for (let row = 0; row < currentPiece.shape.length; row++) {
        for (let col = 0; col < currentPiece.shape[row].length; col++) {
            if (currentPiece.shape[row][col] !== 0) {
                const y = currentPiece.y + row;
                const x = currentPiece.x + col;
                if (y >= 0) {
                    board[y][x] = currentPiece.type;
                }
            }
        }
    }
}

function clearLines() {
    let linesCleared = 0;
    
    for (let row = ROWS - 1; row >= 0; row--) {
        if (board[row].every(cell => cell !== 0)) {
            board.splice(row, 1);
            board.unshift(Array(COLS).fill(0));
            linesCleared++;
            row++;
        }
    }
    
    if (linesCleared > 0) {
        lines += linesCleared;
        score += linesCleared * 100 * level;
        level = Math.floor(lines / 10) + 1;
        updateDisplay();
    }
}

function rotatePiece() {
    const rotationCount = rotations[currentPiece.type].length;
    const newRotation = (currentPiece.rotation + 1) % rotationCount;
    const newShape = rotations[currentPiece.type][newRotation];
    
    if (isValidMove(currentPiece, 0, 0, newShape)) {
        currentPiece.rotation = newRotation;
        currentPiece.shape = newShape;
    }
}

function hardDrop() {
    while (isValidMove(currentPiece, 0, 1)) {
        currentPiece.y++;
        score += 2;
    }
    placePiece();
    clearLines();
    spawnNewPiece();
}

function spawnNewPiece() {
    currentPiece = nextPiece || createPiece();
    nextPiece = createPiece();
    
    if (!isValidMove(currentPiece, 0, 0)) {
        gameOver();
    }
    
    renderNextPiece();
}

function gameOver() {
    gameRunning = false;
    document.getElementById('final-score').textContent = score;
    document.getElementById('game-over').style.display = 'flex';
}

function restartGame() {
    board = Array(ROWS).fill().map(() => Array(COLS).fill(0));
    score = 0;
    level = 1;
    lines = 0;
    gameRunning = true;
    isPaused = false;
    currentPiece = null;
    nextPiece = null;
    document.getElementById('game-over').style.display = 'none';
    spawnNewPiece();
    updateDisplay();
}

function updateDisplay() {
    document.getElementById('score').textContent = score;
    document.getElementById('level').textContent = level;
    document.getElementById('lines').textContent = lines;
}

function gameLoop(time) {
    if (!gameRunning || isPaused) {
        requestAnimationFrame(gameLoop);
        return;
    }
    
    const deltaTime = time - lastTime;
    lastTime = time;
    dropTime += deltaTime;
    
    const dropInterval = Math.max(50, 500 - (level - 1) * 50);
    
    if (dropTime > dropInterval) {
        if (currentPiece && isValidMove(currentPiece, 0, 1)) {
            currentPiece.y++;
        } else if (currentPiece) {
            placePiece();
            clearLines();
            spawnNewPiece();
        }
        dropTime = 0;
    }
    
    renderBoard();
    requestAnimationFrame(gameLoop);
}

document.addEventListener('keydown', (e) => {
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(e.code)) {
        e.preventDefault();
    }
    
    if (!gameRunning || isPaused) {
        if (e.code === 'KeyP') {
            isPaused = !isPaused;
        }
        return;
    }
    
    switch (e.code) {
        case 'ArrowLeft':
            if (currentPiece && isValidMove(currentPiece, -1, 0)) {
                currentPiece.x--;
            }
            break;
        case 'ArrowRight':
            if (currentPiece && isValidMove(currentPiece, 1, 0)) {
                currentPiece.x++;
            }
            break;
        case 'ArrowDown':
            if (currentPiece && isValidMove(currentPiece, 0, 1)) {
                currentPiece.y++;
            }
            break;
        case 'ArrowUp':
            if (currentPiece) rotatePiece();
            break;
        case 'Space':
            if (currentPiece) hardDrop();
            updateDisplay();
            break;
        case 'KeyP':
            isPaused = !isPaused;
            break;
    }
});

initBoard();
spawnNewPiece();
updateDisplay();
requestAnimationFrame(gameLoop);