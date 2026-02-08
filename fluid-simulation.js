// Fluid Simulation - Advanced liquid shader and swirl animations

class FluidSimulation {
    constructor(canvas) {
        this.canvas = canvas;
        this.ctx = canvas.getContext('2d');
        this.width = canvas.width;
        this.height = canvas.height;
        
        // Fluid properties
        this.viscosity = 0.8;
        this.diffusion = 0.0001;
        this.dt = 0.016; // 60 FPS
        
        // Grid size for simulation
        this.gridSize = 64;
        this.cellSize = this.width / this.gridSize;
        
        // Velocity and density fields
        this.velocityX = [];
        this.velocityY = [];
        this.density = [];
        this.previousVelocityX = [];
        this.previousVelocityY = [];
        this.previousDensity = [];
        
        // Color layers for mixing
        this.colorLayers = [];
        this.maxLayers = 10;
        
        // Initialize grids
        this.initializeGrids();
        
        // Animation properties
        this.isAnimating = false;
        this.time = 0;
        
        // Noise for organic movement
        this.noiseScale = 0.02;
        this.noiseOffset = 0;
    }

    // Initialize simulation grids
    initializeGrids() {
        const size = this.gridSize * this.gridSize;
        
        this.velocityX = new Float32Array(size);
        this.velocityY = new Float32Array(size);
        this.density = new Float32Array(size);
        this.previousVelocityX = new Float32Array(size);
        this.previousVelocityY = new Float32Array(size);
        this.previousDensity = new Float32Array(size);
    }

    // Add color drop to simulation
    addColorDrop(x, y, color, amount = 1.0) {
        const gridX = Math.floor(x / this.cellSize);
        const gridY = Math.floor(y / this.cellSize);
        
        if (gridX >= 0 && gridX < this.gridSize && gridY >= 0 && gridY < this.gridSize) {
            const index = gridY * this.gridSize + gridX;
            
            // Add density at drop point
            this.density[index] += amount;
            
            // Add velocity for splash effect
            const angle = Math.random() * Math.PI * 2;
            const force = amount * 50;
            this.velocityX[index] += Math.cos(angle) * force;
            this.velocityY[index] += Math.sin(angle) * force;
            
            // Add color layer
            this.addColorLayer(x, y, color, amount);
        }
    }

    // Add color layer for mixing
    addColorLayer(x, y, color, amount) {
        const layer = {
            x: x,
            y: y,
            color: [...color],
            amount: amount,
            radius: 20 + amount * 10,
            velocity: { x: 0, y: 0 },
            life: 1.0
        };
        
        this.colorLayers.push(layer);
        
        // Limit number of layers
        if (this.colorLayers.length > this.maxLayers) {
            this.colorLayers.shift();
        }
    }

    // Update fluid simulation
    update() {
        this.time += this.dt;
        this.noiseOffset += 0.01;
        
        // Fluid dynamics steps
        this.velocityStep();
        this.densityStep();
        
        // Update color layers
        this.updateColorLayers();
        
        // Apply organic movement
        this.applyOrganicMovement();
    }

    // Velocity step (Navier-Stokes simplified)
    velocityStep() {
        // Add forces
        this.addSource(this.velocityX, this.previousVelocityX);
        this.addSource(this.velocityY, this.previousVelocityY);
        
        // Diffuse
        this.diffuse(this.velocityX, this.previousVelocityX, this.viscosity);
        this.diffuse(this.velocityY, this.previousVelocityY, this.viscosity);
        
        // Project (ensure incompressibility)
        this.project(this.velocityX, this.velocityY, this.previousVelocityX, this.previousVelocityY);
        
        // Advect
        this.advect(this.velocityX, this.previousVelocityX, this.velocityX, this.velocityY);
        this.advect(this.velocityY, this.previousVelocityY, this.velocityX, this.velocityY);
        
        // Project again
        this.project(this.velocityX, this.velocityY, this.previousVelocityX, this.previousVelocityY);
    }

    // Density step
    densityStep() {
        this.addSource(this.density, this.previousDensity);
        this.diffuse(this.density, this.previousDensity, this.diffusion);
        this.advect(this.density, this.previousDensity, this.velocityX, this.velocityY);
    }

    // Add source to field
    addSource(field, source) {
        const size = this.gridSize * this.gridSize;
        for (let i = 0; i < size; i++) {
            field[i] += this.dt * source[i];
        }
    }

    // Diffuse field
    diffuse(field, previousField, diff) {
        const a = this.dt * diff * this.gridSize * this.gridSize;
        const c = 1 + 4 * a;
        
        for (let iteration = 0; iteration < 20; iteration++) {
            for (let y = 1; y < this.gridSize - 1; y++) {
                for (let x = 1; x < this.gridSize - 1; x++) {
                    const index = y * this.gridSize + x;
                    field[index] = (previousField[index] + 
                        a * (field[index - 1] + field[index + 1] + 
                             field[index - this.gridSize] + field[index + this.gridSize])) / c;
                }
            }
        }
    }

    // Advect field
    advect(field, previousField, velocityX, velocityY) {
        const dt0 = this.dt * this.gridSize;
        
        for (let y = 1; y < this.gridSize - 1; y++) {
            for (let x = 1; x < this.gridSize - 1; x++) {
                const index = y * this.gridSize + x;
                
                // Trace particle back in time
                let px = x - dt0 * velocityX[index];
                let py = y - dt0 * velocityY[index];
                
                // Clamp to grid bounds
                px = Math.max(0.5, Math.min(this.gridSize - 1.5, px));
                py = Math.max(0.5, Math.min(this.gridSize - 1.5, py));
                
                // Bilinear interpolation
                const i0 = Math.floor(px);
                const i1 = i0 + 1;
                const j0 = Math.floor(py);
                const j1 = j0 + 1;
                
                const s1 = px - i0;
                const s0 = 1 - s1;
                const t1 = py - j0;
                const t0 = 1 - t1;
                
                field[index] = 
                    s0 * (t0 * previousField[j0 * this.gridSize + i0] + 
                          t1 * previousField[j1 * this.gridSize + i0]) +
                    s1 * (t0 * previousField[j0 * this.gridSize + i1] + 
                          t1 * previousField[j1 * this.gridSize + i1]);
            }
        }
    }

    // Project velocity field (ensure incompressibility)
    project(velocityX, velocityY, previousVelocityX, previousVelocityY) {
        const h = 1.0 / this.gridSize;
        
        // Calculate divergence
        for (let y = 1; y < this.gridSize - 1; y++) {
            for (let x = 1; x < this.gridSize - 1; x++) {
                const index = y * this.gridSize + x;
                previousVelocityX[index] = -0.5 * h * (
                    velocityX[index + 1] - velocityX[index - 1] +
                    velocityY[index + this.gridSize] - velocityY[index - this.gridSize]
                );
                previousVelocityY[index] = 0;
            }
        }
        
        // Solve for pressure (Gauss-Seidel)
        for (let iteration = 0; iteration < 20; iteration++) {
            for (let y = 1; y < this.gridSize - 1; y++) {
                for (let x = 1; x < this.gridSize - 1; x++) {
                    const index = y * this.gridSize + x;
                    previousVelocityY[index] = (previousVelocityX[index] +
                        previousVelocityY[index - 1] + previousVelocityY[index + 1] +
                        previousVelocityY[index - this.gridSize] + previousVelocityY[index + this.gridSize]) / 4;
                }
            }
        }
        
        // Subtract pressure gradient from velocity
        for (let y = 1; y < this.gridSize - 1; y++) {
            for (let x = 1; x < this.gridSize - 1; x++) {
                const index = y * this.gridSize + x;
                velocityX[index] -= 0.5 * (previousVelocityY[index + 1] - previousVelocityY[index - 1]) / h;
                velocityY[index] -= 0.5 * (previousVelocityY[index + this.gridSize] - previousVelocityY[index - this.gridSize]) / h;
            }
        }
    }

    // Update color layers
    updateColorLayers() {
        this.colorLayers = this.colorLayers.filter(layer => {
            // Update position based on velocity field
            const gridX = Math.floor(layer.x / this.cellSize);
            const gridY = Math.floor(layer.y / this.cellSize);
            
            if (gridX >= 0 && gridX < this.gridSize && gridY >= 0 && gridY < this.gridSize) {
                const index = gridY * this.gridSize + gridX;
                layer.velocity.x += this.velocityX[index] * this.dt * 0.1;
                layer.velocity.y += this.velocityY[index] * this.dt * 0.1;
            }
            
            // Apply velocity with damping
            layer.x += layer.velocity.x;
            layer.y += layer.velocity.y;
            layer.velocity.x *= 0.98;
            layer.velocity.y *= 0.98;
            
            // Expand radius slightly
            layer.radius += 0.2;
            
            // Decay life
            layer.life -= 0.002;
            
            return layer.life > 0;
        });
    }

    // Apply organic movement using Perlin noise
    applyOrganicMovement() {
        for (let y = 0; y < this.gridSize; y++) {
            for (let x = 0; x < this.gridSize; x++) {
                const index = y * this.gridSize + x;
                
                // Generate noise-based forces
                const noiseX = this.perlinNoise(x * this.noiseScale, y * this.noiseScale, this.noiseOffset);
                const noiseY = this.perlinNoise(x * this.noiseScale + 100, y * this.noiseScale + 100, this.noiseOffset);
                
                // Apply subtle organic movement
                this.velocityX[index] += noiseX * 0.5;
                this.velocityY[index] += noiseY * 0.5;
            }
        }
    }

    // Simple Perlin noise implementation
    perlinNoise(x, y, z) {
        // Simplified noise function
        const X = Math.floor(x) & 255;
        const Y = Math.floor(y) & 255;
        const Z = Math.floor(z) & 255;
        
        x -= Math.floor(x);
        y -= Math.floor(y);
        z -= Math.floor(z);
        
        const u = this.fade(x);
        const v = this.fade(y);
        const w = this.fade(z);
        
        // Hash coordinates
        const A = this.p[X] + Y;
        const AA = this.p[A] + Z;
        const AB = this.p[A + 1] + Z;
        const B = this.p[X + 1] + Y;
        const BA = this.p[B] + Z;
        const BB = this.p[B + 1] + Z;
        
        // Interpolate
        return this.lerp(w,
            this.lerp(v,
                this.lerp(u, this.grad(this.p[AA], x, y, z),
                    this.grad(this.p[BA], x - 1, y, z)),
                this.lerp(u, this.grad(this.p[AB], x, y - 1, z),
                    this.grad(this.p[BB], x - 1, y - 1, z))),
            this.lerp(v,
                this.lerp(u, this.grad(this.p[AA + 1], x, y, z - 1),
                    this.grad(this.p[BA + 1], x - 1, y, z - 1)),
                this.lerp(u, this.grad(this.p[AB + 1], x, y - 1, z - 1),
                    this.grad(this.p[BB + 1], x - 1, y - 1, z - 1)))
        );
    }

    fade(t) {
        return t * t * t * (t * (t * 6 - 15) + 10);
    }

    lerp(t, a, b) {
        return a + t * (b - a);
    }

    grad(hash, x, y, z) {
        const h = hash & 15;
        const u = h < 8 ? x : y;
        const v = h < 4 ? y : h === 12 || h === 14 ? x : z;
        return ((h & 1) === 0 ? u : -u) + ((h & 2) === 0 ? v : -v);
    }

    // Permutation table for noise
    get p() {
        if (!this._p) {
            this._p = new Array(512);
            const permutation = [];
            for (let i = 0; i < 256; i++) {
                permutation[i] = i;
            }
            
            // Shuffle
            for (let i = 255; i > 0; i--) {
                const j = Math.floor(Math.random() * (i + 1));
                [permutation[i], permutation[j]] = [permutation[j], permutation[i]];
            }
            
            // Duplicate for overflow
            for (let i = 0; i < 256; i++) {
                this._p[256 + i] = this._p[i] = permutation[i];
            }
        }
        return this._p;
    }

    // Render the fluid simulation
    render() {
        // Clear canvas
        this.ctx.fillStyle = 'rgba(255, 255, 255, 0.1)';
        this.ctx.fillRect(0, 0, this.width, this.height);
        
        // Create circular clipping mask
        this.ctx.save();
        this.ctx.beginPath();
        this.ctx.arc(this.width / 2, this.height / 2, this.width / 2, 0, Math.PI * 2);
        this.ctx.clip();
        
        // Render density field
        this.renderDensityField();
        
        // Render color layers
        this.renderColorLayers();
        
        // Restore clipping
        this.ctx.restore();
    }

    // Render density field
    renderDensityField() {
        const imageData = this.ctx.createImageData(this.width, this.height);
        const data = imageData.data;
        
        for (let y = 0; y < this.gridSize; y++) {
            for (let x = 0; x < this.gridSize; x++) {
                const index = y * this.gridSize + x;
                const density = Math.min(1, this.density[index]);
                
                // Convert grid coordinates to pixel coordinates
                const px = x * this.cellSize;
                const py = y * this.cellSize;
                
                // Fill pixel block
                for (let dy = 0; dy < this.cellSize; dy++) {
                    for (let dx = 0; dx < this.cellSize; dx++) {
                        const pixelIndex = ((py + dy) * this.width + (px + dx)) * 4;
                        
                        // Render as subtle blue tint for water
                        data[pixelIndex] = 200 + density * 55;     // R
                        data[pixelIndex + 1] = 220 + density * 35; // G
                        data[pixelIndex + 2] = 255;                 // B
                        data[pixelIndex + 3] = density * 100;       // A
                    }
                }
            }
        }
        
        this.ctx.putImageData(imageData, 0, 0);
    }

    // Render color layers
    renderColorLayers() {
        this.colorLayers.forEach(layer => {
            const gradient = this.ctx.createRadialGradient(
                layer.x, layer.y, 0,
                layer.x, layer.y, layer.radius
            );
            
            const [r, g, b] = layer.color;
            const alpha = layer.life * layer.amount * 0.3;
            
            gradient.addColorStop(0, `rgba(${r}, ${g}, ${b}, ${alpha})`);
            gradient.addColorStop(0.5, `rgba(${r}, ${g}, ${b}, ${alpha * 0.5})`);
            gradient.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0)`);
            
            this.ctx.fillStyle = gradient;
            this.ctx.fillRect(
                layer.x - layer.radius,
                layer.y - layer.radius,
                layer.radius * 2,
                layer.radius * 2
            );
        });
    }

    // Start animation
    start() {
        this.isAnimating = true;
        this.animate();
    }

    // Stop animation
    stop() {
        this.isAnimating = false;
    }

    // Animation loop
    animate() {
        if (!this.isAnimating) return;
        
        this.update();
        this.render();
        
        requestAnimationFrame(() => this.animate());
    }

    // Clear simulation
    clear() {
        this.initializeGrids();
        this.colorLayers = [];
        this.ctx.clearRect(0, 0, this.width, this.height);
    }

    // Set viscosity
    setViscosity(value) {
        this.viscosity = Math.max(0, Math.min(1, value));
    }

    // Set diffusion
    setDiffusion(value) {
        this.diffusion = Math.max(0, Math.min(0.01, value));
    }
}

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = FluidSimulation;
} else {
    window.FluidSimulation = FluidSimulation;
}
