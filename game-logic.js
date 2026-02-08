// Game Logic - Procedural level generation and game state management

class GameLogic {
    constructor(colorEngine) {
        this.colorEngine = colorEngine;
        this.currentLevel = 1;
        this.targetColor = null;
        this.availablePigments = [];
        this.levelRecipe = null;
        this.playerMix = [];
        this.dropsUsed = 0;
        this.perfectDrops = 8;
        this.history = [];
        this.redoStack = [];
    }

    // Generate a new level procedurally
    generateLevel(levelNumber = null) {
        console.log('GameLogic.generateLevel called with levelNumber:', levelNumber);
        console.log('GameLogic.generateLevel this.currentLevel before:', this.currentLevel);
        
        if (levelNumber) {
            console.log('GameLogic: Setting level to', levelNumber);
            this.currentLevel = levelNumber;
        } else {
            console.log('GameLogic: No levelNumber provided, keeping currentLevel:', this.currentLevel);
        }

        console.log('GameLogic: Current level is now', this.currentLevel);

        // Get master pigments
        const masterPigments = this.colorEngine.getMasterPigments();
        
        // Select 2-3 random pigments for this level
        const pigmentCount = 2 + Math.floor(Math.random() * 2); // 2-3 pigments
        const selectedIndices = [];
        
        while (selectedIndices.length < pigmentCount) {
            const randomIndex = Math.floor(Math.random() * masterPigments.length);
            if (!selectedIndices.includes(randomIndex)) {
                selectedIndices.push(randomIndex);
            }
        }

        // Create recipe
        const recipe = {
            pigments: [],
            waterLevel: Math.floor(Math.random() * 6), // 0 to 5 drops
            whiteDrops: Math.floor(Math.random() * 4) // 0 to 3 drops
        };

        // Add pigments with random drop counts
        selectedIndices.forEach(index => {
            const pigment = masterPigments[index];
            const dropCount = Math.ceil(Math.random() * 4); // 1-4 drops
            recipe.pigments.push({
                pigment: pigment,
                drops: dropCount
            });
        });

        // Calculate target color
        const targetColor = this.calculateTargetColor(recipe);
        
        // Set perfect drops based on recipe complexity
        this.perfectDrops = recipe.pigments.reduce((sum, p) => sum + p.drops, 0) +
                           recipe.waterLevel +
                           recipe.whiteDrops;

        // Update game state
        this.levelRecipe = recipe;
        this.targetColor = targetColor;
        this.availablePigments = recipe.pigments.map(p => p.pigment);
        this.playerMix = [];
        this.dropsUsed = 0;
        this.history = [];
        this.redoStack = [];

        const levelData = {
            targetColor,
            availablePigments: this.availablePigments,
            perfectDrops: this.perfectDrops,
            levelNumber: this.currentLevel
        };
        
        console.log('GameLogic: Returning level data:', levelData);
        return levelData;
    }

    // Calculate the target color from a recipe
    calculateTargetColor(recipe) {
        // Mix pigments
        const pigmentMixes = recipe.pigments.map(p => ({
            color: p.pigment.rgb,
            drops: p.drops
        }));
        
        let mixedColor = this.colorEngine.mixColors(pigmentMixes);
        
        // Apply white tint if present
        if (recipe.whiteDrops > 0) {
            mixedColor = this.colorEngine.applyWhiteTint(mixedColor, recipe.whiteDrops);
        }
        
        // Apply water dilution if present
        if (recipe.waterLevel > 0) {
            const solidsCount = recipe.pigments.reduce((sum, p) => sum + p.drops, 0) + recipe.whiteDrops;
            const waterResult = this.colorEngine.applyWaterDilution(mixedColor, recipe.waterLevel, solidsCount);
            mixedColor = waterResult.color;
        }
        
        return mixedColor;
    }

    // Add a pigment drop to the player's mix
    addPigmentDrop(pigment) {
        const drop = {
            type: 'pigment',
            pigment: pigment,
            timestamp: Date.now()
        };
        
        this.playerMix.push(drop);
        this.dropsUsed++;
        this.redoStack = []; // Clear redo stack on new action
        
        return this.getCurrentMixColor();
    }

    // Evaporate (remove) one water drop from the net dilution
    addEvaporate() {
        const drop = {
            type: 'evaporate',
            amount: 1.0,
            timestamp: Date.now()
        };

        this.playerMix.push(drop);
        this.dropsUsed++;
        this.redoStack = []; // Clear redo stack on new action

        return this.getCurrentMixColor();
    }

    // Add water to the player's mix
    addWater() {
        const drop = {
            type: 'water',
            amount: 1.0,
            timestamp: Date.now()
        };
        
        this.playerMix.push(drop);
        this.dropsUsed++;
        this.redoStack = []; // Clear redo stack on new action
        
        return this.getCurrentMixColor();
    }

    // Add white to the player's mix
    addWhite() {
        const drop = {
            type: 'white',
            amount: 1,
            timestamp: Date.now()
        };
        
        this.playerMix.push(drop);
        this.dropsUsed++;
        this.redoStack = []; // Clear redo stack on new action
        
        return this.getCurrentMixColor();
    }

    // Get the current mixed color
    getCurrentMixColor() {
        if (this.playerMix.length === 0) {
            return [255, 255, 255]; // White background
        }

        // Separate pigment drops from water and white
        const pigmentDrops = [];
        let totalWater = 0;
        let totalWhite = 0;
        let totalEvaporate = 0;

        this.playerMix.forEach(drop => {
            switch (drop.type) {
                case 'pigment':
                    pigmentDrops.push({
                        color: drop.pigment.rgb,
                        drops: 1
                    });
                    break;
                case 'water':
                    totalWater += drop.amount;
                    break;
                case 'white':
                    totalWhite += drop.amount;
                    break;
                case 'evaporate':
                    totalEvaporate += drop.amount;
                    break;
            }
        });

        totalWater = Math.max(0, totalWater - totalEvaporate);

        // Mix pigments
        let mixedColor;
        if (pigmentDrops.length > 0) {
            mixedColor = this.colorEngine.mixColors(pigmentDrops);
        } else {
            mixedColor = [255, 255, 255]; // Start with white if no pigments
        }

        // Apply white tint
        if (totalWhite > 0) {
            mixedColor = this.colorEngine.applyWhiteTint(mixedColor, totalWhite);
        }

        // Apply water dilution
        if (totalWater > 0) {
            const solidsCount = pigmentDrops.length + totalWhite;
            const waterResult = this.colorEngine.applyWaterDilution(mixedColor, totalWater, solidsCount);
            mixedColor = waterResult.color;
        }

        return mixedColor;
    }

    // Calculate accuracy score
    calculateAccuracy() {
        if (!this.targetColor) return 0;
        
        const currentColor = this.getCurrentMixColor();
        const deltaE = this.colorEngine.calculateDeltaE(this.targetColor, currentColor);
        const accuracy = this.colorEngine.deltaEToAccuracy(deltaE);
        
        return accuracy;
    }

    // Check if the player has achieved a good match
    isMatch(accuracy = 96) {
        return this.calculateAccuracy() >= accuracy;
    }

    // Save current state to history
    saveState() {
        this.history.push({
            mix: [...this.playerMix],
            dropsUsed: this.dropsUsed
        });
        
        // Limit history size
        if (this.history.length > 50) {
            this.history.shift();
        }
    }

    // Undo last action
    undo() {
        if (this.playerMix.length === 0) return null;
        
        // Save current state to redo stack
        this.redoStack.push({
            mix: [...this.playerMix],
            dropsUsed: this.dropsUsed
        });
        
        // Remove last action
        this.playerMix.pop();
        this.dropsUsed = Math.max(0, this.dropsUsed - 1);
        
        return this.getCurrentMixColor();
    }

    // Redo last undone action
    redo() {
        if (this.redoStack.length === 0) return null;
        
        const state = this.redoStack.pop();
        this.playerMix = state.mix;
        this.dropsUsed = state.dropsUsed;
        
        return this.getCurrentMixColor();
    }

    // Clear the mixing pool
    clear() {
        this.saveState();
        this.playerMix = [];
        this.dropsUsed = 0;
        this.redoStack = [];
        
        return this.getCurrentMixColor();
    }

    // Get game state
    getGameState() {
        return {
            levelNumber: this.currentLevel,
            targetColor: this.targetColor,
            availablePigments: this.availablePigments,
            currentColor: this.getCurrentMixColor(),
            accuracy: this.calculateAccuracy(),
            dropsUsed: this.dropsUsed,
            perfectDrops: this.perfectDrops,
            isMatch: this.isMatch(),
            canUndo: this.playerMix.length > 0,
            canRedo: this.redoStack.length > 0
        };
    }

    // Get level recipe (for debugging or hints)
    getLevelRecipe() {
        return this.levelRecipe;
    }

    // Check if player exceeded perfect drops
    exceededPerfectDrops() {
        return this.dropsUsed > this.perfectDrops;
    }

    // Get performance rating
    getPerformanceRating() {
        const accuracy = this.calculateAccuracy();
        const dropsUsed = this.dropsUsed;
        const perfectDrops = this.perfectDrops;
        
        // Consider both accuracy and efficiency
        const isEfficient = dropsUsed <= perfectDrops;
        
        if (accuracy >= 99 && isEfficient) return 'Perfect!';
        if (accuracy >= 98) return 'Outstanding!';
        if (accuracy >= 95) return 'Excellent!';
        if (accuracy >= 90) return 'Great!';
        if (accuracy >= 80) return 'Good';
        if (accuracy >= 70) return 'Fair';
        return 'Keep Trying';
    }
}

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = GameLogic;
} else {
    window.GameLogic = GameLogic;
}
