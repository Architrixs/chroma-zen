# Chroma Zen - Meditative Color Mixing Game

A relaxing, physics-based color mixing game where players replicate target colors by dropping pigments into a mixing pool. The game emphasizes meditation, tactile feedback (ASMR), and realistic liquid behavior.

## Features

### Core Gameplay
- **Subtractive Color Mixing**: Realistic paint-like color blending using weighted averages
- **CIELAB Color Accuracy**: Human-perceptual color difference calculation for accurate matching
- **Water Dilution System**: Realistic transparency and saturation effects
- **White Tinting**: Add opacity and lighten colors
- **Procedural Level Generation**: Infinite replayability with algorithmic recipe creation

### Visual Effects
- **Fluid Simulation**: Advanced Navier-Stokes based liquid dynamics
- **Organic Movement**: Perlin noise-based natural swirl patterns
- **Particle System**: Realistic drop animations with physics
- **Zen UI**: Minimalist design with smooth transitions

### Audio System
- **ASMR Sound Effects**: Synthesized audio using Web Audio API
- **Contextual Sounds**: Unique sounds for pigments, water, mixing, and matches
- **Crystal Bowl Chimes**: Resonant success feedback

## Game Mechanics

### Color Mixing Logic
- **Subtractive Model**: Uses weighted average formula for realistic paint mixing
- **Water Effects**: Decreases saturation by 5% and opacity by 10% per unit
- **White Tinting**: Adds opacity and lightness in controlled amounts
- **Accuracy Calculation**: CIELAB Delta E measurement converted to percentage

### Level Generation
- **Master Pigments**: 12 professional paint colors (primaries, secondaries, earth tones)
- **Recipe System**: 2-4 pigments per level with randomized drop counts
- **Perfect Drop Count**: Calculated based on recipe complexity
- **Progressive Difficulty**: Levels increase in complexity

## Technical Implementation

### Architecture
- **Modular Design**: Separated concerns with dedicated modules
- **Color Engine**: RGB↔LAB conversion and color mathematics
- **Game Logic**: State management and procedural generation
- **UI Controller**: Interface management and user interactions
- **Audio Engine**: Web Audio API sound synthesis
- **Fluid Simulation**: Real-time liquid dynamics

### Key Algorithms

#### CIELAB Conversion
```javascript
// RGB → XYZ → LAB for perceptual accuracy
rgbToXyz(r, g, b) // Gamma correction + sRGB matrix
xyzToLab(x, y, z) // Reference white normalization
```

#### Subtractive Mixing
```javascript
// Weighted average formula
C_result = Σ(Color_i × Drops_i) / ΣDrops_i
```

#### Fluid Dynamics
```javascript
// Simplified Navier-Stokes
velocityStep() // Diffusion → Projection → Advection
densityStep()  // Density transport and diffusion
```

## File Structure

```
├── index.html              # Main game interface
├── styles.css              # Zen aesthetic styling
├── color-engine.js         # Color mathematics and LAB conversion
├── game-logic.js           # Game state and level generation
├── ui-controller.js        # Interface management
├── audio-engine.js         # ASMR sound synthesis
├── fluid-simulation.js     # Liquid dynamics and rendering
├── main.js                 # Game initialization and coordination
└── README.md               # This file
```

## Controls

### Mouse/Touch
- Click pigment droppers to add colors
- Click water/white buttons for special effects
- Use control buttons for undo/redo/clear

### Keyboard Shortcuts
- `Ctrl+Z`: Undo last action
- `Ctrl+Y`: Redo action
- `Ctrl+C`: Clear mixing pool
- `Ctrl+N`: Next level (when completed)
- `Ctrl+R`: Restart current level

## Browser Compatibility

- **Modern Browsers**: Chrome 60+, Firefox 55+, Safari 11+, Edge 79+
- **Web Audio API**: Required for sound effects
- **Canvas 2D**: For fluid simulation rendering
- **ES6 Classes**: Modern JavaScript features

## Performance Considerations

- **Fluid Simulation**: 64×64 grid for balance of quality and performance
- **Particle System**: Limited to prevent performance degradation
- **Audio Context**: Lazy initialization on first user interaction
- **Animation Loop**: RequestAnimationFrame for smooth 60fps

## Development Notes

### Color Science
- Uses CIELAB space for perceptual uniformity
- Delta E calculation matches human color perception
- Subtractive mixing mimics real paint behavior

### Audio Design
- All sounds synthesized programmatically
- No external audio files required
- Optimized for ASMR relaxation response

### Fluid Physics
- Simplified Navier-Stokes for real-time performance
- Organic movement through Perlin noise
- Circular boundary conditions for mixing pool

## Future Enhancements

### Potential Features
- **Multiplayer**: Collaborative color mixing
- **Custom Pigments**: User-defined color palettes
- **Advanced Fluid**: Vorticity and turbulence
- **VR Support**: Immersive mixing experience
- **Color Blind Modes**: Accessibility options

### Technical Improvements
- **WebGL Rendering**: GPU-accelerated fluid simulation
- **Web Workers**: Parallel computation for complex mixing
- **PWA Support**: Offline gameplay
- **Cloud Saves**: Cross-device progress synchronization

## License

This project is open source and available under the MIT License.

---

**Chroma Zen** - Find your inner peace through the art of color mixing.
