// Main Game Controller - Initializes and coordinates all game components

class GameController {
    constructor() {
        this.colorEngine = null;
        this.gameLogic = null;
        this.uiController = null;
        this.isInitialized = false;
    }

    // Initialize the game
    async initialize() {
        try {
            // Initialize core components
            this.colorEngine = new ColorEngine();
            this.gameLogic = new GameLogic(this.colorEngine);
            this.uiController = new UIController(this.gameLogic, this.colorEngine);
            
            // Set the gameController reference in UIController
            this.uiController.gameController = this;
            
            // Inject additional styles
            this.uiController.injectStyles();
            
            this.isInitialized = true;
            console.log('Chroma Zen initialized successfully');
            
        } catch (error) {
            console.error('Failed to initialize Chroma Zen:', error);
        }
    }

    // Start a new game
    startNewGame() {
        const levelData = this.gameLogic.generateLevel(1);
        this.uiController.showLevelTransition(levelData.levelNumber);
        
        setTimeout(() => {
            this.uiController.loadLevel(levelData);
        }, 500);
    }

    // Advance to next level
    nextLevel() {
        console.log('nextLevel called');
        console.log('Current gameLogic.currentLevel before:', this.gameLogic.currentLevel);
        
        // Remove success message if present
        const successMessage = document.querySelector('.success-message');
        if (successMessage) {
            successMessage.remove();
        }
        
        // Remove perfect message if present
        const perfectMessage = document.querySelector('.perfect-message');
        if (perfectMessage) {
            perfectMessage.remove();
        }
        
        // Don't remove color transition overlay here - let it finish naturally
        
        // Hide persistent next level button
        const nextLevelBtn = document.getElementById('persistent-next-level');
        if (nextLevelBtn) {
            nextLevelBtn.remove();
        }
        
        // Reset UI complete state
        if (this.uiController) {
            this.uiController.isComplete = false;
            this.uiController.levelPassed = false;
            this.uiController.hasContinued = false;
            this.uiController.perfectAchieved = false;
            this.uiController.setFooterHidden(false);
        }
        
        const currentLevel = this.gameLogic.currentLevel;
        const nextLevelNumber = currentLevel + 1;
        console.log('Current level:', currentLevel, 'Next level:', nextLevelNumber);
        console.log('Generating level', nextLevelNumber);
        const levelData = this.gameLogic.generateLevel(nextLevelNumber);
        
        // Load next level immediately (overlay will still be visible)
        console.log('Loading level data');
        this.uiController.loadLevel(levelData);
        
        // Remove transition overlay after a short delay
        setTimeout(() => {
            const transitionOverlay = document.querySelector('.color-transition-overlay');
            if (transitionOverlay) {
                transitionOverlay.remove();
            }
        }, 500);
    }

    // Restart current level
    restartLevel() {
        const currentLevel = this.gameLogic.currentLevel;
        const levelData = this.gameLogic.generateLevel(currentLevel);
        this.uiController.loadLevel(levelData);
    }

    // Get current game state
    getGameState() {
        return this.gameLogic.getGameState();
    }

    // Get level recipe (for debugging)
    getLevelRecipe() {
        return this.gameLogic.getLevelRecipe();
    }

    // Set difficulty (affects perfect drops calculation)
    setDifficulty(level) {
        switch(level) {
            case 'easy':
                this.gameLogic.perfectDrops = Math.floor(this.gameLogic.perfectDrops * 1.5);
                break;
            case 'hard':
                this.gameLogic.perfectDrops = Math.floor(this.gameLogic.perfectDrops * 0.7);
                break;
            default:
                // Normal difficulty
                break;
        }
    }

    // Enable/disable sound
    toggleSound(enabled) {
        this.soundEnabled = enabled;
    }

    // Save game progress (localStorage)
    saveProgress() {
        const gameState = this.gameLogic.getGameState();
        const saveData = {
            currentLevel: gameState.levelNumber,
            timestamp: Date.now(),
            achievements: this.getAchievements()
        };
        
        localStorage.setItem('chroma_zen_save', JSON.stringify(saveData));
    }

    // Load game progress (localStorage)
    loadProgress() {
        const saveData = localStorage.getItem('chroma_zen_save');
        if (saveData) {
            try {
                const parsed = JSON.parse(saveData);
                const levelData = this.gameLogic.generateLevel(parsed.currentLevel);
                this.uiController.loadLevel(levelData);
                return true;
            } catch (error) {
                console.error('Failed to load save data:', error);
            }
        }
        return false;
    }

    // Get achievements
    getAchievements() {
        const achievements = [];
        
        // Check for various achievements
        if (this.gameLogic.currentLevel >= 10) {
            achievements.push('color_novice');
        }
        if (this.gameLogic.currentLevel >= 25) {
            achievements.push('color_expert');
        }
        if (this.gameLogic.currentLevel >= 50) {
            achievements.push('color_master');
        }
        
        return achievements;
    }

    // Handle keyboard shortcuts
    setupKeyboardShortcuts() {
        document.addEventListener('keydown', (event) => {
            switch(event.key) {
                case 'z':
                    if (event.ctrlKey || event.metaKey) {
                        event.preventDefault();
                        this.gameLogic.undo();
                        this.uiController.updateUI();
                    }
                    break;
                case 'y':
                    if (event.ctrlKey || event.metaKey) {
                        event.preventDefault();
                        this.gameLogic.redo();
                        this.uiController.updateUI();
                    }
                    break;
                case 'c':
                    if (event.ctrlKey || event.metaKey) {
                        event.preventDefault();
                        this.gameLogic.clear();
                        this.uiController.updateUI();
                    }
                    break;
                case 'n':
                    if (event.ctrlKey || event.metaKey) {
                        event.preventDefault();
                        this.nextLevel();
                    }
                    break;
                case 'r':
                    if (event.ctrlKey || event.metaKey) {
                        event.preventDefault();
                        this.restartLevel();
                    }
                    break;
            }
        });
    }

    // Handle window resize
    setupResizeHandler() {
        window.addEventListener('resize', () => {
            // Adjust canvas size if needed
            const canvas = document.getElementById('mixing-canvas');
            if (canvas) {
                if (window.innerWidth < 768) {
                    // Mobile adjustments
                    canvas.width = 250;
                    canvas.height = 250;
                } else {
                    // Desktop size
                    canvas.width = 300;
                    canvas.height = 300;
                }
            }
        });
    }

    // Performance monitoring
    startPerformanceMonitoring() {
        let frameCount = 0;
        let lastTime = performance.now();
        
        const checkPerformance = () => {
            frameCount++;
            const currentTime = performance.now();
            
            if (currentTime - lastTime >= 1000) {
                const fps = frameCount;
                frameCount = 0;
                lastTime = currentTime;
                
                // Log performance warnings
                if (fps < 30) {
                    console.warn(`Low FPS detected: ${fps}`);
                }
            }
            
            requestAnimationFrame(checkPerformance);
        };
        
        checkPerformance();
    }

    // Error handling
    setupErrorHandling() {
        window.addEventListener('error', (event) => {
            console.error('Game error:', event.error);
            
            // Show user-friendly error message
            const errorDiv = document.createElement('div');
            errorDiv.className = 'error-message';
            errorDiv.innerHTML = `
                <h3>Oops! Something went wrong</h3>
                <p>The game encountered an error. Please refresh the page.</p>
                <button onclick="location.reload()">Refresh</button>
            `;
            
            document.body.appendChild(errorDiv);
        });
    }

    // Initialize all systems
    async start() {
        await this.initialize();
        this.setupKeyboardShortcuts();
        this.setupResizeHandler();
        this.setupErrorHandling();
        
        // Start the first level
        this.startNewGame();
        
        // Optional: Performance monitoring (comment out in production)
        // this.startPerformanceMonitoring();
    }
}

// Global game controller instance
let gameController;
let uiController;

// Initialize game when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    gameController = new GameController();
    
    // Make gameController globally accessible BEFORE starting
    window.gameController = gameController;
    
    gameController.start().then(() => {
        uiController = gameController.uiController;
        window.uiController = uiController;
    });
});

// Export for testing
if (typeof module !== 'undefined' && module.exports) {
    module.exports = GameController;
}
