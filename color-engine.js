// Color Engine - RGB to LAB conversion and color mixing logic

class ColorEngine {
    constructor() {
        this.masterPigments = [
            // Primary Colors
            { name: 'Cadmium Red', rgb: [227, 38, 54] },
            { name: 'Phthalo Blue', rgb: [0, 48, 143] },
            { name: 'Cadmium Yellow', rgb: [255, 215, 0] },
            
            // Secondary Colors
            { name: 'Phthalo Green', rgb: [0, 107, 80] },
            { name: 'Ultramarine Blue', rgb: [65, 105, 225] },
            { name: 'Alizarin Crimson', rgb: [227, 38, 54] },
            
            // Modern Vibrant Colors
            { name: 'Cerulean Blue', rgb: [0, 123, 167] },
            { name: 'Turquoise', rgb: [64, 224, 208] },
            { name: 'Teal', rgb: [0, 128, 128] },
            { name: 'Magenta', rgb: [255, 0, 255] },
            { name: 'Hot Pink', rgb: [255, 105, 180] },
            { name: 'Electric Blue', rgb: [125, 249, 255] },
            
            // Warm Earth Tones
            { name: 'Vermilion', rgb: [227, 66, 52] },
            { name: 'Cadmium Orange', rgb: [255, 97, 3] },
            { name: 'Indian Yellow', rgb: [255, 168, 36] },
            { name: 'Burnt Umber', rgb: [138, 51, 36] },
            { name: 'Raw Sienna', rgb: [214, 138, 89] },
            { name: 'Yellow Ochre', rgb: [203, 153, 0] },
            
            // Greens & Special
            { name: 'Viridian', rgb: [64, 130, 109] },
            { name: 'Sap Green', rgb: [80, 125, 42] },
            { name: 'Lavender', rgb: [230, 230, 250] },
            
            // Neutrals
            { name: 'Burnt Sienna', rgb: [138, 68, 43] },
            { name: 'Ivory Black', rgb: [41, 36, 33] },
            { name: 'Titanium White', rgb: [251, 250, 250] }
        ];
    }

    // RGB to XYZ conversion
    rgbToXyz(r, g, b) {
        // Normalize RGB values to 0-1 range
        let [rn, gn, bn] = [r, g, b].map(val => val / 255);
        
        // Apply gamma correction
        const gammaCorrect = val => val > 0.04045 ? Math.pow((val + 0.055) / 1.055, 2.4) : val / 12.92;
        [rn, gn, bn] = [rn, gn, bn].map(gammaCorrect);
        
        // Convert to XYZ using sRGB transformation matrix
        const x = rn * 0.4124564 + gn * 0.3575761 + bn * 0.1804375;
        const y = rn * 0.2126729 + gn * 0.7151522 + bn * 0.0721750;
        const z = rn * 0.0193339 + gn * 0.1191920 + bn * 0.9503041;
        
        return [x, y, z];
    }

    // XYZ to LAB conversion
    xyzToLab(x, y, z) {
        // D65 reference white point
        const xn = 0.95047;
        const yn = 1.00000;
        const zn = 1.08883;
        
        // Normalize to reference white
        const [fx, fy, fz] = [x/xn, y/yn, z/zn].map(val => {
            return val > 0.008856 ? Math.pow(val, 1/3) : (7.787 * val) + (16/116);
        });
        
        // Calculate LAB values
        const l = 116 * fy - 16;
        const a = 500 * (fx - fy);
        const b = 200 * (fy - fz);
        
        return [l, a, b];
    }

    // RGB to LAB conversion
    rgbToLab(r, g, b) {
        const [x, y, z] = this.rgbToXyz(r, g, b);
        return this.xyzToLab(x, y, z);
    }

    // Calculate Delta E (color difference) in LAB space
    calculateDeltaE(rgb1, rgb2) {
        const [l1, a1, b1] = this.rgbToLab(...rgb1);
        const [l2, a2, b2] = this.rgbToLab(...rgb2);
        
        const deltaE = Math.sqrt(
            Math.pow(l2 - l1, 2) + 
            Math.pow(a2 - a1, 2) + 
            Math.pow(b2 - b1, 2)
        );
        
        return deltaE;
    }

    // Convert Delta E to accuracy percentage
    deltaEToAccuracy(deltaE) {
        // Delta E of 100 is considered completely different
        // Delta E of 0 is identical
        const score = 100 - (deltaE * 2);
        return Math.round(Math.max(0, Math.min(100, score)));
    }

    // Subtractive color mixing using weighted average
    mixColors(colorMixes) {
        if (colorMixes.length === 0) {
            return [255, 255, 255]; // Default to white
        }

        let totalWeight = 0;
        let weightedR = 0;
        let weightedG = 0;
        let weightedB = 0;

        colorMixes.forEach(mix => {
            const { color, drops } = mix;
            const [r, g, b] = color;
            const weight = drops;
            
            weightedR += r * weight;
            weightedG += g * weight;
            weightedB += b * weight;
            totalWeight += weight;
        });

        if (totalWeight === 0) {
            return [255, 255, 255];
        }

        // Apply subtractive mixing logic
        const finalR = Math.round(weightedR / totalWeight);
        const finalG = Math.round(weightedG / totalWeight);
        const finalB = Math.round(weightedB / totalWeight);

        return [finalR, finalG, finalB];
    }

    // Apply water dilution effect
    applyWaterDilution(baseColor, waterLevel, solidsCount = 1) {
        const [r, g, b] = baseColor;

        const effectiveWater = waterLevel / Math.max(1, solidsCount);
        const alphaFactor = Math.max(0, 1 - (effectiveWater * 0.12));

        const finalR = Math.round((r * alphaFactor) + (255 * (1 - alphaFactor)));
        const finalG = Math.round((g * alphaFactor) + (255 * (1 - alphaFactor)));
        const finalB = Math.round((b * alphaFactor) + (255 * (1 - alphaFactor)));

        return {
            color: [finalR, finalG, finalB],
            alpha: alphaFactor
        };
    }

    // Apply white tint effect
    applyWhiteTint(baseColor, whiteDrops) {
        const [r, g, b] = baseColor;
        const whiteRgb = [255, 255, 255]; // Titanium White
        
        // Mix with white using weighted average
        const totalDrops = whiteDrops + 1; // +1 for the base color
        const weight = 1 / totalDrops;
        const whiteWeight = whiteDrops / totalDrops;
        
        const finalR = Math.round(r * weight + whiteRgb[0] * whiteWeight);
        const finalG = Math.round(g * weight + whiteRgb[1] * whiteWeight);
        const finalB = Math.round(b * weight + whiteRgb[2] * whiteWeight);
        
        return [finalR, finalG, finalB];
    }

    // RGB to HSL conversion helper
    rgbToHsl(r, g, b) {
        r /= 255;
        g /= 255;
        b /= 255;

        const max = Math.max(r, g, b);
        const min = Math.min(r, g, b);
        let h, s, l = (max + min) / 2;

        if (max === min) {
            h = s = 0; // achromatic
        } else {
            const d = max - min;
            s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
            
            switch (max) {
                case r: h = ((g - b) / d + (g < b ? 6 : 0)) / 6; break;
                case g: h = ((b - r) / d + 2) / 6; break;
                case b: h = ((r - g) / d + 4) / 6; break;
            }
        }

        return [h * 360, s, l];
    }

    // HSL to RGB conversion helper
    hslToRgb(h, s, l) {
        h /= 360;
        let r, g, b;

        if (s === 0) {
            r = g = b = l; // achromatic
        } else {
            const hue2rgb = (p, q, t) => {
                if (t < 0) t += 1;
                if (t > 1) t -= 1;
                if (t < 1/6) return p + (q - p) * 6 * t;
                if (t < 1/2) return q;
                if (t < 2/3) return p + (q - p) * (2/3 - t) * 6;
                return p;
            };

            const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
            const p = 2 * l - q;
            
            r = hue2rgb(p, q, h + 1/3);
            g = hue2rgb(p, q, h);
            b = hue2rgb(p, q, h - 1/3);
        }

        return [Math.round(r * 255), Math.round(g * 255), Math.round(b * 255)];
    }

    // Convert RGB to hex string
    rgbToHex(r, g, b) {
        return '#' + [r, g, b].map(x => {
            const hex = x.toString(16);
            return hex.length === 1 ? '0' + hex : hex;
        }).join('');
    }

    // Convert hex string to RGB
    hexToRgb(hex) {
        const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
        return result ? [
            parseInt(result[1], 16),
            parseInt(result[2], 16),
            parseInt(result[3], 16)
        ] : [0, 0, 0];
    }

    // Get master pigments
    getMasterPigments() {
        return this.masterPigments;
    }
}

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = ColorEngine;
} else {
    window.ColorEngine = ColorEngine;
}
