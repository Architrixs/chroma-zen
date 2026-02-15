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
        
        // Famous colors for levels 1-10 - distinctive and challenging
        this.famousColors = [
            { name: "Tiffany Blue", rgb: [129, 216, 208], difficulty: 2 },
            { name: "Hermès Orange", rgb: [255, 127, 0], difficulty: 2 },
            { name: "Barbie Pink", rgb: [255, 105, 180], difficulty: 3 },
            { name: "Cadbury Purple", rgb: [72, 39, 119], difficulty: 3 },
            { name: "John Deere Green", rgb: [54, 124, 43], difficulty: 3 },
            { name: "Ferrari Rosso", rgb: [255, 40, 0], difficulty: 2 },
            { name: "Spotify Green", rgb: [29, 185, 84], difficulty: 3 },
            { name: "Discord Blurple", rgb: [88, 101, 242], difficulty: 3 },
            { name: "Slack Aubergine", rgb: [97, 40, 102], difficulty: 4 },
            { name: "Instagram Pink", rgb: [225, 48, 108], difficulty: 3 }
        ];
        
        this.isFamousColorLevel = false;
        this.currentFamousColor = null;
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

        // Check if this is a famous color level (levels 1-10)
        const isFamousLevel = this.currentLevel <= this.famousColors.length;
        this.isFamousColorLevel = isFamousLevel;
        
        let targetColor;
        let recipe;
        
        if (isFamousLevel) {
            // Get famous color info
            this.currentFamousColor = this.famousColors[this.currentLevel - 1];
            
            // Generate a recipe with appropriate pigments
            recipe = this.generateFamousColorRecipe(this.currentFamousColor.rgb, this.currentFamousColor.difficulty);
            
            // Calculate what color this recipe ACTUALLY produces
            // This ensures the recipe shown in Answer actually works!
            targetColor = this.calculateTargetColor(recipe);
        } else {
            // Procedural generation for levels 11+
            this.currentFamousColor = null;
            recipe = this.generateRandomRecipe();
            targetColor = this.calculateTargetColor(recipe);
        }
        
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
            levelNumber: this.currentLevel,
            isFamousColor: isFamousLevel,
            famousColorName: isFamousLevel ? this.currentFamousColor.name : null
        };
        
        console.log('GameLogic: Returning level data:', levelData);
        return levelData;
    }

    // Generate a random recipe for procedural levels
    generateRandomRecipe() {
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
        
        return recipe;
    }

    // Generate a recipe that creates the exact famous color target
    generateFamousColorRecipe(targetRgb, difficulty) {
        const masterPigments = this.colorEngine.getMasterPigments();
        const [tr, tg, tb] = targetRgb;
        
        const recipe = {
            pigments: [],
            waterLevel: 0,
            whiteDrops: 0
        };
        
        // Calculate target color properties
        const brightness = (tr + tg + tb) / 3;
        
        // Determine dominant color(s)
        const isRedDominant = tr > tg && tr > tb;
        const isGreenDominant = tg > tr && tg > tb;
        const isBlueDominant = tb > tr && tb > tg;
        const isYellow = tr > 200 && tg > 200 && tb < 150;
        const isCyan = tg > 150 && tb > 150 && tr < 150;
        const isMagenta = tr > 150 && tb > 150 && tg < 150;
        
        // Select appropriate pigments based on target color
        let selectedPigments = [];
        
        if (isCyan || (isBlueDominant && isGreenDominant)) {
            selectedPigments = [
                masterPigments.find(p => p.name === 'Turquoise'),
                masterPigments.find(p => p.name === 'Cerulean Blue'),
                masterPigments.find(p => p.name === 'Phthalo Blue')
            ].filter(Boolean);
        } else if (isYellow) {
            selectedPigments = [
                masterPigments.find(p => p.name === 'Cadmium Yellow'),
                masterPigments.find(p => p.name === 'Indian Yellow'),
                masterPigments.find(p => p.name === 'Cadmium Orange')
            ].filter(Boolean);
        } else if (isRedDominant && tb > 150) {
            selectedPigments = [
                masterPigments.find(p => p.name === 'Magenta'),
                masterPigments.find(p => p.name === 'Hot Pink'),
                masterPigments.find(p => p.name === 'Cadmium Red')
            ].filter(Boolean);
        } else if (isRedDominant && tg > 100 && tb < 100) {
            selectedPigments = [
                masterPigments.find(p => p.name === 'Cadmium Red'),
                masterPigments.find(p => p.name === 'Cadmium Orange'),
                masterPigments.find(p => p.name === 'Cadmium Yellow')
            ].filter(Boolean);
        } else if (isRedDominant) {
            selectedPigments = [
                masterPigments.find(p => p.name === 'Cadmium Red'),
                masterPigments.find(p => p.name === 'Vermilion'),
                masterPigments.find(p => p.name === 'Alizarin Crimson')
            ].filter(Boolean);
        } else if (isGreenDominant) {
            selectedPigments = [
                masterPigments.find(p => p.name === 'Phthalo Green'),
                masterPigments.find(p => p.name === 'Viridian'),
                masterPigments.find(p => p.name === 'Sap Green')
            ].filter(Boolean);
        } else if (isBlueDominant && tr > 50) {
            selectedPigments = [
                masterPigments.find(p => p.name === 'Ultramarine Blue'),
                masterPigments.find(p => p.name === 'Magenta'),
                masterPigments.find(p => p.name === 'Phthalo Blue')
            ].filter(Boolean);
        } else if (isBlueDominant) {
            selectedPigments = [
                masterPigments.find(p => p.name === 'Ultramarine Blue'),
                masterPigments.find(p => p.name === 'Phthalo Blue'),
                masterPigments.find(p => p.name === 'Cerulean Blue')
            ].filter(Boolean);
        } else if (isMagenta) {
            selectedPigments = [
                masterPigments.find(p => p.name === 'Magenta'),
                masterPigments.find(p => p.name === 'Hot Pink'),
                masterPigments.find(p => p.name === 'Ultramarine Blue')
            ].filter(Boolean);
        } else {
            if (tr > 100) selectedPigments.push(masterPigments.find(p => p.name === 'Cadmium Red'));
            if (tg > 100) selectedPigments.push(masterPigments.find(p => p.name === 'Phthalo Green'));
            if (tb > 100) selectedPigments.push(masterPigments.find(p => p.name === 'Ultramarine Blue'));
        }
        
        // Ensure we have at least 2 pigments
        while (selectedPigments.length < 2) {
            const randomPigment = masterPigments[Math.floor(Math.random() * masterPigments.length)];
            if (!selectedPigments.includes(randomPigment) && 
                randomPigment.name !== 'Titanium White' && 
                randomPigment.name !== 'Ivory Black') {
                selectedPigments.push(randomPigment);
            }
        }
        
        // Calculate optimal drop counts to achieve target color
        // Use first 2-3 pigments
        const pigmentCount = Math.min(difficulty, 3, selectedPigments.length);
        const pigmentsToUse = selectedPigments.slice(0, pigmentCount);
        
        // Try different drop combinations to find one that produces target color
        let bestRecipe = null;
        let bestError = Infinity;
        
        // Try drop counts from 1-5 for each pigment
        for (let d1 = 1; d1 <= 5; d1++) {
            for (let d2 = 1; d2 <= 5; d2++) {
                let testRecipe = {
                    pigments: [
                        { pigment: pigmentsToUse[0], drops: d1 },
                        { pigment: pigmentsToUse[1], drops: d2 }
                    ],
                    waterLevel: 0,
                    whiteDrops: 0
                };
                
                // Test with just 2 pigments
                let mixed = this.calculateTargetColor(testRecipe);
                let error = Math.abs(mixed[0] - tr) + Math.abs(mixed[1] - tg) + Math.abs(mixed[2] - tb);
                
                if (error < bestError) {
                    bestError = error;
                    bestRecipe = testRecipe;
                }
                
                // If we have 3 pigments, try combinations
                if (pigmentsToUse.length >= 3) {
                    for (let d3 = 1; d3 <= 3; d3++) {
                        let testRecipe3 = {
                            pigments: [
                                { pigment: pigmentsToUse[0], drops: d1 },
                                { pigment: pigmentsToUse[1], drops: d2 },
                                { pigment: pigmentsToUse[2], drops: d3 }
                            ],
                            waterLevel: 0,
                            whiteDrops: 0
                        };
                        
                        let mixed3 = this.calculateTargetColor(testRecipe3);
                        let error3 = Math.abs(mixed3[0] - tr) + Math.abs(mixed3[1] - tg) + Math.abs(mixed3[2] - tb);
                        
                        if (error3 < bestError) {
                            bestError = error3;
                            bestRecipe = testRecipe3;
                        }
                    }
                }
            }
        }
        
        recipe.pigments = bestRecipe.pigments;
        
        // Add white if needed to lighten
        if (brightness > 200) {
            // Try adding white to get closer to target
            for (let w = 1; w <= 3; w++) {
                let testRecipe = {
                    pigments: [...recipe.pigments],
                    waterLevel: 0,
                    whiteDrops: w
                };
                
                let mixed = this.calculateTargetColor(testRecipe);
                let error = Math.abs(mixed[0] - tr) + Math.abs(mixed[1] - tg) + Math.abs(mixed[2] - tb);
                
                if (error < bestError) {
                    bestError = error;
                    bestRecipe = testRecipe;
                    recipe.whiteDrops = w;
                }
            }
        }
        
        return recipe;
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
