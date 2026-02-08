// Audio Engine - ASMR sound effects and audio management

class AudioEngine {
    constructor() {
        this.audioContext = null;
        this.sounds = {};
        this.enabled = true;
        this.volume = 0.5;
        this.initialized = false;
    }

    // Initialize audio context
    async initialize() {
        try {
            // Create audio context on first user interaction
            if (!this.audioContext) {
                this.audioContext = new (window.AudioContext || window.webkitAudioContext)();
            }
            
            // Generate synthetic sounds
            await this.generateSounds();
            
            this.initialized = true;
            console.log('Audio engine initialized');
        } catch (error) {
            console.error('Failed to initialize audio engine:', error);
        }
    }

    // Generate synthetic ASMR sounds using Web Audio API
    async generateSounds() {
        // Pigment drop sound - thick viscous "plink"
        this.sounds.pigment = await this.createPigmentDropSound();
        
        // Water sound - soft airy "whoosh"
        this.sounds.water = await this.createWaterSound();
        
        // White tint sound - soft powder sprinkle
        this.sounds.white = await this.createWhiteSound();
        
        // Mixing/swirling sound - low frequency bubbling
        this.sounds.mixing = await this.createMixingSound();
        
        // Match sound - crystal bowl chime
        this.sounds.match = await this.createMatchSound();
        
        // Clear sound - squeegee on glass
        this.sounds.clear = await this.createClearSound();
        
        // Undo/Redo sounds - gentle whoosh
        this.sounds.undo = await this.createUndoSound();
        this.sounds.redo = await this.createRedoSound();
    }

    // Create pigment drop sound
    async createPigmentDropSound() {
        const duration = 0.3;
        const sampleRate = this.audioContext.sampleRate;
        const frameCount = duration * sampleRate;
        const buffer = this.audioContext.createBuffer(1, frameCount, sampleRate);
        const data = buffer.getChannelData(0);

        for (let i = 0; i < frameCount; i++) {
            const t = i / sampleRate;
            
            // Thick viscous plink with harmonics
            const fundamental = Math.sin(2 * Math.PI * 200 * t) * Math.exp(-t * 8);
            const harmonic1 = Math.sin(2 * Math.PI * 400 * t) * Math.exp(-t * 12) * 0.3;
            const harmonic2 = Math.sin(2 * Math.PI * 600 * t) * Math.exp(-t * 15) * 0.1;
            
            // Add some noise for texture
            const noise = (Math.random() - 0.5) * 0.1 * Math.exp(-t * 10);
            
            data[i] = (fundamental + harmonic1 + harmonic2 + noise) * 0.5;
        }

        return buffer;
    }

    // Create water sound
    async createWaterSound() {
        const duration = 0.5;
        const sampleRate = this.audioContext.sampleRate;
        const frameCount = duration * sampleRate;
        const buffer = this.audioContext.createBuffer(1, frameCount, sampleRate);
        const data = buffer.getChannelData(0);

        for (let i = 0; i < frameCount; i++) {
            const t = i / sampleRate;
            
            // Airy whoosh with filtered noise
            const noise = (Math.random() - 0.5) * 0.3;
            const filteredNoise = noise * Math.sin(2 * Math.PI * 1000 * t) * Math.exp(-t * 3);
            
            // Add some low frequency rumble
            const rumble = Math.sin(2 * Math.PI * 50 * t) * Math.exp(-t * 2) * 0.2;
            
            data[i] = (filteredNoise + rumble) * 0.7;
        }

        return buffer;
    }

    // Create white tint sound
    async createWhiteSound() {
        const duration = 0.2;
        const sampleRate = this.audioContext.sampleRate;
        const frameCount = duration * sampleRate;
        const buffer = this.audioContext.createBuffer(1, frameCount, sampleRate);
        const data = buffer.getChannelData(0);

        for (let i = 0; i < frameCount; i++) {
            const t = i / sampleRate;
            
            // Soft powder sprinkle sound
            const noise = (Math.random() - 0.5) * 0.2;
            const envelope = Math.exp(-t * 15);
            
            // High frequency content for powder effect
            const highFreq = noise * Math.sin(2 * Math.PI * 3000 * t) * envelope;
            
            data[i] = highFreq * 0.3;
        }

        return buffer;
    }

    // Create mixing/swirling sound
    async createMixingSound() {
        const duration = 2.0;
        const sampleRate = this.audioContext.sampleRate;
        const frameCount = duration * sampleRate;
        const buffer = this.audioContext.createBuffer(1, frameCount, sampleRate);
        const data = buffer.getChannelData(0);

        for (let i = 0; i < frameCount; i++) {
            const t = i / sampleRate;
            
            // Low frequency bubbling
            const bubble1 = Math.sin(2 * Math.PI * 30 * t) * Math.sin(2 * Math.PI * 0.5 * t) * 0.3;
            const bubble2 = Math.sin(2 * Math.PI * 45 * t) * Math.sin(2 * Math.PI * 0.7 * t) * 0.2;
            
            // Gentle water movement
            const water = (Math.random() - 0.5) * 0.1 * Math.sin(2 * Math.PI * 100 * t);
            
            data[i] = (bubble1 + bubble2 + water) * 0.4;
        }

        return buffer;
    }

    // Create match sound (crystal bowl chime)
    async createMatchSound() {
        const duration = 3.0;
        const sampleRate = this.audioContext.sampleRate;
        const frameCount = duration * sampleRate;
        const buffer = this.audioContext.createBuffer(1, frameCount, sampleRate);
        const data = buffer.getChannelData(0);

        for (let i = 0; i < frameCount; i++) {
            const t = i / sampleRate;
            
            // Crystal bowl frequencies with rich harmonics
            const fundamental = Math.sin(2 * Math.PI * 523.25 * t) * Math.exp(-t * 0.5); // C5
            const harmonic1 = Math.sin(2 * Math.PI * 659.25 * t) * Math.exp(-t * 0.6) * 0.4; // E5
            const harmonic2 = Math.sin(2 * Math.PI * 783.99 * t) * Math.exp(-t * 0.7) * 0.3; // G5
            const harmonic3 = Math.sin(2 * Math.PI * 1046.50 * t) * Math.exp(-t * 0.8) * 0.2; // C6
            
            // Add some shimmer
            const shimmer = Math.sin(2 * Math.PI * 2093.00 * t) * Math.exp(-t * 1.0) * 0.1; // C7
            
            data[i] = (fundamental + harmonic1 + harmonic2 + harmonic3 + shimmer) * 0.6;
        }

        return buffer;
    }

    // Create clear sound (squeegee on glass)
    async createClearSound() {
        const duration = 0.8;
        const sampleRate = this.audioContext.sampleRate;
        const frameCount = duration * sampleRate;
        const buffer = this.audioContext.createBuffer(1, frameCount, sampleRate);
        const data = buffer.getChannelData(0);

        for (let i = 0; i < frameCount; i++) {
            const t = i / sampleRate;
            
            // Squeegee glide sound
            const glide = Math.sin(2 * Math.PI * 150 * t) * Math.exp(-t * 2) * 0.4;
            
            // Glass friction
            const friction = (Math.random() - 0.5) * 0.2 * Math.sin(2 * Math.PI * 2000 * t) * Math.exp(-t * 3);
            
            // Water draining effect
            const drain = Math.sin(2 * Math.PI * 80 * t) * Math.exp(-t * 1.5) * 0.3;
            
            data[i] = (glide + friction + drain) * 0.5;
        }

        return buffer;
    }

    // Create undo sound
    async createUndoSound() {
        const duration = 0.2;
        const sampleRate = this.audioContext.sampleRate;
        const frameCount = duration * sampleRate;
        const buffer = this.audioContext.createBuffer(1, frameCount, sampleRate);
        const data = buffer.getChannelData(0);

        for (let i = 0; i < frameCount; i++) {
            const t = i / sampleRate;
            
            // Gentle reverse whoosh
            const whoosh = Math.sin(2 * Math.PI * 800 * t) * Math.exp(-t * 10) * 0.3;
            
            data[i] = whoosh * 0.4;
        }

        return buffer;
    }

    // Create redo sound
    async createRedoSound() {
        const duration = 0.2;
        const sampleRate = this.audioContext.sampleRate;
        const frameCount = duration * sampleRate;
        const buffer = this.audioContext.createBuffer(1, frameCount, sampleRate);
        const data = buffer.getChannelData(0);

        for (let i = 0; i < frameCount; i++) {
            const t = i / sampleRate;
            
            // Gentle forward whoosh
            const whoosh = Math.sin(2 * Math.PI * 1200 * t) * Math.exp(-t * 8) * 0.3;
            
            data[i] = whoosh * 0.4;
        }

        return buffer;
    }

    // Play a sound
    playSound(soundName) {
        if (!this.enabled || !this.initialized || !this.sounds[soundName]) {
            return;
        }

        try {
            const source = this.audioContext.createBufferSource();
            const gainNode = this.audioContext.createGain();
            
            source.buffer = this.sounds[soundName];
            source.connect(gainNode);
            gainNode.connect(this.audioContext.destination);
            
            gainNode.gain.value = this.volume;
            
            source.start(0);
        } catch (error) {
            console.error(`Failed to play sound ${soundName}:`, error);
        }
    }

    // Play ambient mixing sound (looped)
    playMixingSound(loop = false) {
        if (!this.enabled || !this.initialized || !this.sounds.mixing) {
            return;
        }

        try {
            const source = this.audioContext.createBufferSource();
            const gainNode = this.audioContext.createGain();
            
            source.buffer = this.sounds.mixing;
            source.loop = loop;
            source.connect(gainNode);
            gainNode.connect(this.audioContext.destination);
            
            gainNode.gain.value = this.volume * 0.3; // Quieter ambient sound
            
            source.start(0);
            
            return source;
        } catch (error) {
            console.error('Failed to play mixing sound:', error);
        }
    }

    // Set volume
    setVolume(volume) {
        this.volume = Math.max(0, Math.min(1, volume));
    }

    // Enable/disable audio
    setEnabled(enabled) {
        this.enabled = enabled;
    }

    // Resume audio context (needed for some browsers)
    resumeContext() {
        if (this.audioContext && this.audioContext.state === 'suspended') {
            this.audioContext.resume();
        }
    }

    // Initialize on first user interaction
    async initializeOnInteraction() {
        if (!this.initialized) {
            await this.initialize();
            this.resumeContext();
        }
    }
}

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = AudioEngine;
} else {
    window.AudioEngine = AudioEngine;
}
