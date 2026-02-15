// UI Controller - Manages the visual interface and user interactions

class VisualEngine {
    constructor() {
        this.container = document.getElementById('canvas-container');
        this.scene = new THREE.Scene();
        this.camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
        this.renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
        this.targetColorVec = new THREE.Vector3(1, 1, 1);
        this.targetTargetColorVec = new THREE.Vector3(1, 1, 1);

        this.uniforms = {
            u_time: { value: 0 },
            u_color: { value: new THREE.Vector3(1, 1, 1) },
            u_targetColor: { value: new THREE.Vector3(1, 1, 1) },
            u_disturbance: { value: 0.0 }
            ,u_dropPos: { value: new THREE.Vector2(0.5, 0.5) }
            ,u_compare: { value: 0.0 }
        };

        this.init();
    }

    init() {
        this.renderer.setSize(window.innerWidth, window.innerHeight);
        this.renderer.setPixelRatio(window.devicePixelRatio);
        this.container.appendChild(this.renderer.domElement);

        const geometry = new THREE.PlaneGeometry(10, 10);
        const material = new THREE.ShaderMaterial({
            uniforms: this.uniforms,
            vertexShader: document.getElementById('vertexShader').textContent,
            fragmentShader: document.getElementById('fragmentShader').textContent,
            transparent: true
        });

        const plane = new THREE.Mesh(geometry, material);
        this.scene.add(plane);

        this.camera.position.z = 5;

        window.addEventListener('resize', () => {
            this.camera.aspect = window.innerWidth / window.innerHeight;
            this.camera.updateProjectionMatrix();
            this.renderer.setSize(window.innerWidth, window.innerHeight);
        });

        this.animate();
    }

    updateColor(r, g, b) {
        this.targetColorVec = new THREE.Vector3(r / 255, g / 255, b / 255);
    }

    updateTargetColor(r, g, b) {
        this.targetTargetColorVec = new THREE.Vector3(r / 255, g / 255, b / 255);
    }

    setCompareMode(enabled) {
        this.uniforms.u_compare.value = enabled ? 1.0 : 0.0;
    }

    triggerRipple() {
        const angle = Math.random() * Math.PI * 2;
        const radius = Math.sqrt(Math.random()) * 0.35;
        const x = 0.5 + Math.cos(angle) * radius;
        const y = 0.5 + Math.sin(angle) * radius;
        this.uniforms.u_dropPos.value.set(x, y);
        this.uniforms.u_disturbance.value = 1.0;
    }

    animate() {
        requestAnimationFrame(() => this.animate());
        this.uniforms.u_time.value += 0.01;
        this.uniforms.u_disturbance.value *= 0.95;
        this.uniforms.u_color.value.lerp(this.targetColorVec, 0.05);
        this.uniforms.u_targetColor.value.lerp(this.targetTargetColorVec, 0.05);
        this.renderer.render(this.scene, this.camera);
    }
}

class UIController {
    constructor(gameLogic, colorEngine) {
        this.gameLogic = gameLogic;
        this.colorEngine = colorEngine;
        this.audioEngine = new AudioEngine();
        this.gameController = null; // Store reference to game controller
        this.visuals = null;
        this.hasStarted = false;
        this.isComplete = false;
        this.isCompareMode = false;
        this.levelPassed = false;
        this.hasContinued = false; // Track if user has continued after passing
        this.perfectAchieved = false; // Track if 100% accuracy achieved
        this.clearCount = 0; // Track clear attempts per level
        
        this.initializeElements();
        this.setupEventListeners();
        this.initializeVisuals();
        this.initializeIcons();
    }

    setFooterHidden(hidden) {
        if (!this.elements.footer) return;
        this.elements.footer.style.display = hidden ? 'none' : '';
    }

    initializeElements() {
        // Get DOM elements
        this.elements = {
            accuracyRing: document.getElementById('accuracy-ring'),
            accuracyText: document.getElementById('accuracy-text'),
            targetOrb: document.getElementById('target-orb'),
            famousBadge: document.getElementById('famous-badge'),
            paletteContainer: document.getElementById('palette-container'),
            levelDisplay: document.getElementById('level-display'),
            dropCount: document.getElementById('drop-count'),
            parDrops: document.getElementById('par-drops'),
            startOverlay: document.getElementById('start-overlay'),
            startBtn: document.getElementById('start-btn'),
            compareBtn: document.getElementById('compare-btn'),
            answerBtn: document.getElementById('answer-btn'),
            answerOverlay: document.getElementById('answer-overlay'),
            answerContent: document.getElementById('answer-content'),
            answerClose: document.getElementById('answer-close'),
            answerSkip: document.getElementById('answer-skip'),
            clearBtn: document.getElementById('clear-btn'),
            undoBtn: document.getElementById('undo-btn'),
            redoBtn: document.getElementById('redo-btn'),
            waterBtn: document.getElementById('water-btn'),
            whiteBtn: document.getElementById('white-btn'),
            evaporateBtn: document.getElementById('evaporate-btn'),
            muteBtn: document.getElementById('mute-btn'),
            volumeSlider: document.getElementById('volume-slider'),
            volumeIcon: document.getElementById('volume-icon'),
            footer: document.querySelector('footer')
        };
    }

    setupEventListeners() {
        this.elements.startBtn.addEventListener('click', () => this.handleStart());

        this.elements.compareBtn.addEventListener('click', () => this.handleCompareToggle());

        this.elements.answerBtn.addEventListener('click', () => this.handleAnswerToggle());
        this.elements.answerClose.addEventListener('click', () => this.hideAnswer());
        this.elements.answerOverlay.addEventListener('click', (e) => {
            if (e.target === this.elements.answerOverlay) this.hideAnswer();
        });
        console.log('Answer skip button element:', this.elements.answerSkip);
        if (this.elements.answerSkip) {
            this.elements.answerSkip.addEventListener('click', (e) => {
                console.log('Skip button click event fired');
                e.stopPropagation();
                e.preventDefault();
                this.handleAnswerSkip();
            });
            console.log('Skip button event listener attached');
        } else {
            console.error('Skip button element not found!');
        }

        // Control buttons
        this.elements.clearBtn.addEventListener('click', () => this.handleClear());

        this.elements.waterBtn.addEventListener('click', () => this.handleWater());
        this.elements.whiteBtn.addEventListener('click', () => this.handleWhite());
        this.elements.evaporateBtn.addEventListener('click', () => this.handleEvaporate());

        // Volume controls
        if (this.elements.volumeSlider) {
            this.elements.volumeSlider.addEventListener('input', (e) => {
                const volume = e.target.value / 100;
                this.audioEngine.setVolume(volume);
                // Save to localStorage
                localStorage.setItem('chromaZenVolume', e.target.value);
                // Update mute state if volume > 0
                if (volume > 0 && !this.audioEngine.enabled) {
                    this.audioEngine.setEnabled(true);
                    this.updateVolumeIcon(true);
                }
            });
            
            // Load saved volume
            const savedVolume = localStorage.getItem('chromaZenVolume');
            if (savedVolume !== null) {
                this.elements.volumeSlider.value = savedVolume;
                this.audioEngine.setVolume(savedVolume / 100);
            }
        }
        
        if (this.elements.muteBtn) {
            this.elements.muteBtn.addEventListener('click', () => {
                const isEnabled = !this.audioEngine.enabled;
                this.audioEngine.setEnabled(isEnabled);
                this.updateVolumeIcon(isEnabled);
                // Save mute state
                localStorage.setItem('chromaZenMuted', !isEnabled);
            });
            
            // Load saved mute state
            const isMuted = localStorage.getItem('chromaZenMuted') === 'true';
            if (isMuted) {
                this.audioEngine.setEnabled(false);
                this.updateVolumeIcon(false);
            }
        }
    }
    
    // Update volume icon based on mute state
    updateVolumeIcon(isEnabled) {
        if (!this.elements.volumeIcon) return;
        
        if (isEnabled) {
            this.elements.volumeIcon.setAttribute('data-lucide', 'volume-2');
        } else {
            this.elements.volumeIcon.setAttribute('data-lucide', 'volume-x');
        }
        
        // Re-initialize lucide icons
        if (window.lucide && typeof window.lucide.createIcons === 'function') {
            window.lucide.createIcons();
        }
    }

    initializeVisuals() {
        this.visuals = new VisualEngine();
        this.visuals.setCompareMode(this.isCompareMode);
        this.updateMixingPool([255, 255, 255]);
    }

    initializeIcons() {
        if (window.lucide && typeof window.lucide.createIcons === 'function') {
            window.lucide.createIcons();
        }
    }

    handleStart() {
        this.audioEngine.initializeOnInteraction().then(() => {
            this.audioEngine.playSound('pigment');
        });

        this.hasStarted = true;
        this.elements.startOverlay.style.display = 'none';

        if (window.gameController) {
            if (!window.gameController.loadProgress()) {
                window.gameController.startNewGame();
            }
        }
    }

    handleCompareToggle() {
        this.isCompareMode = !this.isCompareMode;
        if (this.visuals) this.visuals.setCompareMode(this.isCompareMode);
        this.updateUI();
    }

    handleAnswerToggle() {
        if (!this.hasStarted) return;

        const isOpen = this.elements.answerOverlay.classList.contains('opacity-100');
        if (isOpen) {
            this.hideAnswer();
        } else {
            this.showAnswer();
        }
    }

    showAnswer() {
        const recipe = this.gameLogic.getLevelRecipe();

        if (!recipe) {
            this.elements.answerContent.textContent = 'No recipe available.';
        } else {
            const lines = [];

            recipe.pigments.forEach((p) => {
                lines.push(`${p.pigment.name}: ${p.drops}`);
            });

            lines.push(`Tint: ${recipe.whiteDrops}`);
            lines.push(`Dilute: ${recipe.waterLevel}`);

            this.elements.answerContent.innerHTML = lines
                .map((t) => `<div>${t}</div>`)
                .join('');
        }

        this.setFooterHidden(true);
        this.elements.answerOverlay.classList.remove('opacity-0');
        this.elements.answerOverlay.classList.add('opacity-100');
        this.elements.answerOverlay.classList.remove('pointer-events-none');
        this.elements.answerOverlay.classList.add('interactive');
    }

    hideAnswer() {
        this.elements.answerOverlay.classList.add('opacity-0');
        this.elements.answerOverlay.classList.remove('opacity-100');
        this.elements.answerOverlay.classList.add('pointer-events-none');
        this.elements.answerOverlay.classList.remove('interactive');

        if (!this.isComplete) {
            this.setFooterHidden(false);
        }
    }

    handleAnswerSkip() {
        console.log('Skip button clicked');
        console.log('isComplete:', this.isComplete);
        if (this.isComplete) {
            console.log('Skipping - level is already complete');
            return;
        }
        console.log('Hiding answer and going to next level');
        
        // Simply hide the answer dialog and go to next level
        this.hideAnswer();
        
        // Try window.gameController first, then this.gameController
        const controller = window.gameController || this.gameController;
        if (controller) {
            console.log('Calling nextLevel');
            controller.nextLevel();
        } else {
            console.error('gameController not available');
            console.log('window.gameController:', window.gameController);
            console.log('this.gameController:', this.gameController);
        }
    }

    // Update UI elements based on current game state
    updateUI() {
        const state = this.gameLogic.getGameState();
        
            this.elements.levelDisplay.textContent = state.levelNumber;
            this.elements.dropCount.textContent = state.dropsUsed;
            this.elements.parDrops.textContent = state.perfectDrops;
        
        if (state.targetColor) {
            const [tr, tg, tb] = state.targetColor;
            this.elements.targetOrb.style.backgroundColor = `rgb(${tr}, ${tg}, ${tb})`;
            if (this.visuals) this.visuals.updateTargetColor(tr, tg, tb);
        }

        // Show/hide famous color badge based on current level
        if (this.elements.famousBadge) {
            const isFamous = state.levelNumber <= 10;
            if (isFamous) {
                this.elements.famousBadge.classList.remove('opacity-0');
                this.elements.famousBadge.classList.add('opacity-100');
                this.initializeIcons();
            } else {
                this.elements.famousBadge.classList.add('opacity-0');
                this.elements.famousBadge.classList.remove('opacity-100');
            }
        }

        // Update target orb tooltip with color name and hex
        const tooltipName = document.getElementById('tooltip-name');
        const tooltipRgb = document.getElementById('tooltip-rgb');
        const tooltipHex = document.getElementById('tooltip-hex');
        if (tooltipName && tooltipRgb && tooltipHex && state.targetColor) {
            const [r, g, b] = state.targetColor;
            const hex = this.colorEngine.rgbToHex(r, g, b).toUpperCase();
            const colorName = (state.levelNumber <= 10 && this.famousColorName) ? this.famousColorName : `Level ${state.levelNumber}`;
            tooltipName.textContent = colorName;
            tooltipRgb.textContent = `RGB(${r}, ${g}, ${b})`;
            tooltipHex.textContent = hex;
        }

        const offset = 175.9 - (175.9 * (state.accuracy / 100));
        this.elements.accuracyRing.style.strokeDashoffset = offset;

        if (state.accuracy > 90) this.elements.accuracyRing.style.stroke = '#4ade80';
        else if (state.accuracy > 70) this.elements.accuracyRing.style.stroke = '#facc15';
        else this.elements.accuracyRing.style.stroke = '#f87171';

        this.elements.accuracyText.textContent = `${state.accuracy}% Match`;
        // Update clear button state
        if (this.elements.clearBtn) {
            if (this.clearCount >= 3) {
                this.elements.clearBtn.disabled = true;
                this.elements.clearBtn.textContent = `Clear (${this.clearCount}/3)`;
                this.elements.clearBtn.classList.add('opacity-50', 'cursor-not-allowed');
            } else {
                this.elements.clearBtn.disabled = false;
                this.elements.clearBtn.textContent = `Clear (${this.clearCount}/3)`;
                this.elements.clearBtn.classList.remove('opacity-50', 'cursor-not-allowed');
            }
        }
        // Update control buttons
        if (this.elements.undoBtn) {
            this.elements.undoBtn.style.display = 'none';
        }
        if (this.elements.redoBtn) {
            this.elements.redoBtn.style.display = 'none';
        }
        
        // Update mixing pool
        this.updateMixingPool(state.currentColor);

        // Check for match
        if (this.hasStarted && state.isMatch) {
            this.handleMatch();
        }
    }

    // Update mixing pool visualization
    updateMixingPool(color) {
        if (!this.visuals || !color) return;
        const [r, g, b] = color;
        this.visuals.updateColor(r, g, b);
    }

    // Create pigment buttons
    createPigmentButtons(pigments) {
        this.elements.paletteContainer.innerHTML = '';

        pigments.forEach((pigment) => {
            const button = document.createElement('button');
            button.className = 'pigment-btn flex flex-col items-center gap-1 group flex-shrink-0';
            button.addEventListener('click', () => this.handlePigmentClick(pigment));

            const label = pigment.name.split(' ')[0];
            const hex = this.colorEngine.rgbToHex(...pigment.rgb);

            button.innerHTML = `
                <div class="w-12 h-12 rounded-full border-2 border-white shadow-md flex items-center justify-center group-hover:-translate-y-1 transition-transform" style="background-color: ${hex};"></div>
                <span class="text-[10px] uppercase font-bold text-gray-500 tracking-wider">${label}</span>
            `;

            this.elements.paletteContainer.appendChild(button);
        });
    }

    // Handle pigment click
    handlePigmentClick(pigment) {
        if (!this.hasStarted || this.isComplete) {
            console.log('Pigment click blocked - hasStarted:', this.hasStarted, 'isComplete:', this.isComplete);
            return;
        }
        this.gameLogic.addPigmentDrop(pigment);
        if (this.visuals) this.visuals.triggerRipple();
        this.updateUI();
        this.audioEngine.initializeOnInteraction().then(() => {
            this.audioEngine.playSound('pigment');
        });
    }

    // Handle water click
    handleWater() {
        if (!this.hasStarted || this.isComplete) return;
        this.gameLogic.addWater();
        if (this.visuals) this.visuals.triggerRipple();
        this.updateUI();
        this.audioEngine.initializeOnInteraction().then(() => {
            this.audioEngine.playSound('water');
        });
    }

    handleEvaporate() {
        if (!this.hasStarted || this.isComplete) return;
        this.gameLogic.addEvaporate();
        if (this.visuals) this.visuals.triggerRipple();
        this.updateUI();
        this.audioEngine.initializeOnInteraction().then(() => {
            this.audioEngine.playSound('water');
        });
    }

    // Handle white click
    handleWhite() {
        if (!this.hasStarted || this.isComplete) return;
        this.gameLogic.addWhite();
        if (this.visuals) this.visuals.triggerRipple();
        this.updateUI();
        this.audioEngine.initializeOnInteraction().then(() => {
            this.audioEngine.playSound('white');
        });
    }

    // Handle clear
    handleClear() {
        if (!this.hasStarted) return;
        
        // Check if clear limit reached
        if (this.clearCount >= 3) {
            console.log('Clear limit reached (3 clears per level)');
            return;
        }
        
        // Check if pool is already empty/clear
        const currentColor = this.gameLogic.getCurrentMixColor();
        const isEmpty = currentColor[0] === 255 && currentColor[1] === 255 && currentColor[2] === 255;
        
        if (isEmpty) {
            console.log('Pool is already empty, not consuming clear');
            return;
        }
        
        this.clearCount++;
        console.log('Clear count:', this.clearCount, '/3');
        
        this.gameLogic.clear();
        this.updateMixingPool([255, 255, 255]);
        this.updateUI();
        this.audioEngine.initializeOnInteraction().then(() => {
            this.audioEngine.playSound('clear');
        });
    }

    // Handle match achievement
    handleMatch() {
        const state = this.gameLogic.getGameState();
        
        // Check for 100% accuracy (perfect match)
        if (state.accuracy >= 100 && !this.perfectAchieved) {
            this.perfectAchieved = true;
            this.showPerfectMessage();
            return;
        }
        
        // Check for 95%+ accuracy (level passed)
        if (state.accuracy >= 95 && !this.levelPassed) {
            this.levelPassed = true;

            this.audioEngine.initializeOnInteraction().then(() => {
                this.audioEngine.playSound('match');
            });

            // Show success message
            this.showSuccessMessage();
        }
    }

    // Show perfect match message (100% accuracy)
    showPerfectMessage() {
        const state = this.gameLogic.getGameState();
        
        // Create perfect message
        const perfectMessage = document.createElement('div');
        perfectMessage.className = 'perfect-message';
        perfectMessage.innerHTML = `
            <h3>HARMONY</h3>
            <p>100% Accuracy Achieved!</p>
            <p>Drops used: ${state.dropsUsed} (Perfect: ${state.perfectDrops})</p>
            <button onclick="uiController.startColorTransition()" class="perfect-next-btn">Next Level</button>
        `;
        
        document.body.appendChild(perfectMessage);
        
        // Animate in
        setTimeout(() => {
            perfectMessage.classList.add('show');
        }, 100);
        
        // Play special sound
        this.audioEngine.initializeOnInteraction().then(() => {
            this.audioEngine.playSound('match');
        });
        
        // Hide any existing persistent button
        this.hideNextLevelButton();
    }
    
    // Start color transition effect
    startColorTransition() {
        console.log('startColorTransition called');
        const state = this.gameLogic.getGameState();
        const [r, g, b] = state.targetColor;
        
        // Remove any existing messages
        const perfectMessage = document.querySelector('.perfect-message');
        if (perfectMessage) {
            perfectMessage.remove();
        }
        
        const successMessage = document.querySelector('.success-message');
        if (successMessage) {
            successMessage.remove();
        }
        
        // Create color transition overlay
        const transitionOverlay = document.createElement('div');
        transitionOverlay.className = 'color-transition-overlay';
        
        // Set CSS variables for dynamic color
        transitionOverlay.style.setProperty('--overlay-r', r);
        transitionOverlay.style.setProperty('--overlay-g', g);
        transitionOverlay.style.setProperty('--overlay-b', b);
        
        document.body.appendChild(transitionOverlay);
        console.log('Transition overlay created and added to DOM');
        
        // Start expansion animation
        setTimeout(() => {
            console.log('Adding expand class to overlay');
            transitionOverlay.classList.add('expand');
        }, 50);
        
        // Play transition sound
        this.audioEngine.initializeOnInteraction().then(() => {
            this.audioEngine.playSound('match');
        });
        
        // Transition to next level after animation
        setTimeout(() => {
            console.log('Starting blur and mix effect');
            
            // Add blur effect
            transitionOverlay.classList.add('blur-effect');
            
            setTimeout(() => {
                console.log('Starting fade out transition');
                console.log('About to call this.gameController.nextLevel()');
                console.log('this.gameController exists:', !!this.gameController);
                
                // Add fade out effect
                transitionOverlay.classList.add('fade-out');
                
                setTimeout(() => {
                    console.log('Calling nextLevel from transition');
                    if (this.gameController) {
                        this.gameController.nextLevel();
                    } else {
                        console.error('this.gameController is undefined!');
                    }
                }, 1500); // 1.5s fade out
            }, 500); // 0.5s blur effect
        }, 2000); // 2s expansion
    }
    
    // Show persistent next level button
    showNextLevelButton() {
        // Only show if user has continued after passing
        if (!this.hasContinued) return;
        
        // Remove existing button if present
        const existingBtn = document.getElementById('persistent-next-level');
        if (existingBtn) {
            existingBtn.remove();
        }
        
        // Create next level button
        const nextLevelBtn = document.createElement('button');
        nextLevelBtn.id = 'persistent-next-level';
        nextLevelBtn.className = 'persistent-next-level-btn';
        nextLevelBtn.innerHTML = 'Next Level →';
        nextLevelBtn.onclick = () => {
            this.startColorTransition();
        };
        document.body.appendChild(nextLevelBtn);
    }

    // Hide persistent next level button
    hideNextLevelButton() {
        const nextLevelBtn = document.getElementById('persistent-next-level');
        if (nextLevelBtn) {
            nextLevelBtn.remove();
        }
    }

    // Show success message
    showSuccessMessage() {
        const state = this.gameLogic.getGameState();
        const rating = this.gameLogic.getPerformanceRating();
        
        // Determine continue button text based on performance
        let continueText = 'Continue for Better Accuracy';
        if (state.accuracy >= 98) {
            continueText = 'Keep Playing';
        } else if (state.accuracy >= 95) {
            continueText = 'Try for 100%';
        }
        
        // Create success message
        const successMessage = document.createElement('div');
        successMessage.className = 'success-message';
        successMessage.innerHTML = `
            <h3>${rating}</h3>
            <p>Accuracy: ${state.accuracy}%</p>
            <p>Drops used: ${state.dropsUsed} (Perfect: ${state.perfectDrops})</p>
            <div class="success-buttons">
                <button onclick="uiController.startColorTransition()" class="next-level-btn">Next Level</button>
                <button onclick="uiController.continueLevel()" class="continue-btn">${continueText}</button>
            </div>
        `;
        
        document.body.appendChild(successMessage);
        
        // Animate in
        setTimeout(() => {
            successMessage.classList.add('show');
        }, 100);
        
        // Set footer hidden
        this.setFooterHidden(true);
        this.hideAnswer();
    }

    // Continue playing current level for better accuracy
    continueLevel() {
        // Remove success message
        const successMessage = document.querySelector('.success-message');
        if (successMessage) {
            successMessage.remove();
        }
        
        // Reset complete state but keep the current mix
        this.isComplete = false;
        this.setFooterHidden(false);
        
        // Mark that user has continued - now show persistent button
        this.hasContinued = true;
        this.showNextLevelButton();
        
        // Re-enable controls and update UI
        this.updateUI();
        
        // Play continue sound
        this.audioEngine.initializeOnInteraction().then(() => {
            this.audioEngine.playSound('undo');
        });
        
        console.log('Continue level clicked - levelPassed:', this.levelPassed, 'hasContinued:', this.hasContinued);
    }

    // Play sound effects (now handled by audio engine)
    playSound(type) {
        this.audioEngine.initializeOnInteraction().then(() => {
            this.audioEngine.playSound(type);
        });
    }

    // Load a new level
    loadLevel(levelData) {
        console.log('UIController: Loading level data:', levelData);
        this.createPigmentButtons(levelData.availablePigments);
        this.isComplete = false;
        this.levelPassed = false; // Reset level passed state
        this.hasContinued = false; // Reset continue state
        this.perfectAchieved = false; // Reset perfect achievement state
        this.clearCount = 0; // Reset clear count for new level
        this.hasStarted = true; // Ensure game is started when level loads
        
        // Store famous color info
        this.isFamousColorLevel = levelData.isFamousColor || false;
        this.famousColorName = levelData.famousColorName || null;

        this.setFooterHidden(false);
        this.hideNextLevelButton(); // Hide persistent button

        this.hideAnswer();

        this.updateMixingPool([255, 255, 255]);
        if (levelData.targetColor && this.visuals) {
            const [tr, tg, tb] = levelData.targetColor;
            this.visuals.updateTargetColor(tr, tg, tb);
        }
        this.updateUI();
    }

    // Show level transition
    showLevelTransition(levelNumber) {
        this.elements.levelDisplay.textContent = levelNumber;
    }

    // Add CSS for dynamic elements
    injectStyles() {
        const style = document.createElement('style');
        style.textContent = `
            .success-message {
                position: fixed;
                top: 50%;
                left: 50%;
                transform: translate(-50%, -50%);
                background: rgba(255, 255, 255, 0.95);
                padding: 2rem;
                border-radius: 20px;
                box-shadow: 0 20px 60px rgba(0, 0, 0, 0.3);
                text-align: center;
                z-index: 1000;
                opacity: 0;
                transition: opacity 0.5s ease;
            }
            
            .success-message.show {
                opacity: 1;
            }
            
            .success-message h3 {
                color: #27ae60;
                font-size: 2rem;
                margin-bottom: 1rem;
            }
            
            .perfect-message {
                position: fixed;
                top: 50%;
                left: 50%;
                transform: translate(-50%, -50%);
                background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
                color: white;
                padding: 3rem;
                border-radius: 25px;
                box-shadow: 0 25px 80px rgba(0, 0, 0, 0.4);
                text-align: center;
                z-index: 2000;
                opacity: 0;
                transition: all 0.6s ease;
                border: 2px solid rgba(255, 255, 255, 0.2);
            }
            
            .perfect-message.show {
                opacity: 1;
                transform: translate(-50%, -50%) scale(1.05);
            }
            
            .perfect-message h3 {
                font-size: 2.5rem;
                margin-bottom: 1.5rem;
                text-shadow: 0 4px 15px rgba(0, 0, 0, 0.3);
            }
            
            .perfect-message p {
                font-size: 1.2rem;
                margin-bottom: 1rem;
                opacity: 0.95;
            }
            
            .perfect-message button {
                background: rgba(255, 255, 255, 0.2);
                color: white;
                border: 2px solid rgba(255, 255, 255, 0.3);
                padding: 1rem 2.5rem;
                border-radius: 25px;
                font-size: 1.1rem;
                cursor: pointer;
                transition: all 0.3s ease;
                backdrop-filter: blur(10px);
                margin-top: 1.5rem;
            }
            
            .perfect-message button:hover {
                background: rgba(255, 255, 255, 0.3);
                transform: translateY(-3px);
                box-shadow: 0 10px 30px rgba(0, 0, 0, 0.2);
            }
            
            .color-transition-overlay {
                position: fixed;
                top: 50%;
                left: 50%;
                width: 0;
                height: 0;
                border-radius: 50%;
                transform: translate(-50%, -50%);
                z-index: 3000;
                transition: all 2s cubic-bezier(0.4, 0, 0.2, 1);
                opacity: 0;
                mix-blend-mode: normal;
                background-color: rgba(255, 255, 255, 0.95);
            }
            
            .color-transition-overlay.expand {
                width: 200vw;
                height: 200vw;
                opacity: 1;
                border-radius: 50%;
                filter: blur(0px);
                background-color: rgb(var(--overlay-r), var(--overlay-g), var(--overlay-b));
            }
            
            .color-transition-overlay.blur-effect {
                filter: blur(15px);
                backdrop-filter: blur(8px);
                background-color: rgba(var(--overlay-r), var(--overlay-g), var(--overlay-b), 0.95);
            }
            
            .color-transition-overlay.fade-out {
                opacity: 0 !important;
                transition: opacity 1.5s ease-out !important;
                filter: blur(25px) !important;
                backdrop-filter: blur(15px) !important;
                background-color: rgba(var(--overlay-r), var(--overlay-g), var(--overlay-b), 0.8);
            }
            
            .success-message button {
                margin-top: 1rem;
                padding: 0.8rem 2rem;
                border: none;
                border-radius: 20px;
                background: #27ae60;
                color: white;
                cursor: pointer;
                font-size: 1rem;
                transition: all 0.3s ease;
            }
            
            .success-message button:hover {
                transform: translateY(-2px);
                box-shadow: 0 5px 15px rgba(39, 174, 96, 0.3);
            }
            
            .success-buttons {
                display: flex;
                gap: 1rem;
                justify-content: center;
                margin-top: 1rem;
                flex-wrap: wrap;
            }
            
            .next-level-btn {
                background: #27ae60 !important;
            }
            
            .next-level-btn:hover {
                background: #229954 !important;
                box-shadow: 0 5px 15px rgba(39, 174, 96, 0.3) !important;
            }
            
            .continue-btn {
                background: #3498db !important;
            }
            
            .continue-btn:hover {
                background: #2980b9 !important;
                box-shadow: 0 5px 15px rgba(52, 152, 219, 0.3) !important;
            }
            
            .perfect-next-btn {
                background: linear-gradient(135deg, #667eea 0%, #764ba2 100%) !important;
                font-size: 1.1rem !important;
                padding: 1rem 2.5rem !important;
                animation: pulse 2s infinite;
            }
            
            .perfect-next-btn:hover {
                transform: translateY(-3px) scale(1.05) !important;
                box-shadow: 0 10px 30px rgba(102, 126, 234, 0.4) !important;
            }
            
            @keyframes pulse {
                0%, 100% { transform: scale(1); }
                50% { transform: scale(1.05); }
            }
            
            .persistent-next-level-btn {
                position: fixed;
                bottom: 20px;
                right: 20px;
                background: #27ae60;
                color: white;
                border: none;
                padding: 12px 20px;
                border-radius: 25px;
                font-size: 14px;
                font-weight: 600;
                cursor: pointer;
                box-shadow: 0 4px 15px rgba(39, 174, 96, 0.3);
                transition: all 0.3s ease;
                z-index: 1000;
                animation: slideInRight 0.5s ease-out;
            }
            
            .persistent-next-level-btn:hover {
                background: #229954;
                transform: translateY(-2px);
                box-shadow: 0 6px 20px rgba(39, 174, 96, 0.4);
            }
            
            @keyframes slideInRight {
                from {
                    transform: translateX(100px);
                    opacity: 0;
                }
                to {
                    transform: translateX(0);
                    opacity: 1;
                }
            }
            
            .level-transition {
                position: fixed;
                top: 0;
                left: 0;
                width: 100%;
                height: 100%;
                background: rgba(0, 0, 0, 0.8);
                display: flex;
                justify-content: center;
                align-items: center;
                z-index: 2000;
                opacity: 0;
                transition: opacity 0.5s ease;
            }
            
            .level-transition.show {
                opacity: 1;
            }
            
            .level-transition h2 {
                color: white;
                font-size: 3rem;
                margin-bottom: 1rem;
            }
            
            .level-transition p {
                color: #ecf0f1;
                font-size: 1.2rem;
            }
        `;
        
        document.head.appendChild(style);
    }
}

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = UIController;
} else {
    window.UIController = UIController;
}
