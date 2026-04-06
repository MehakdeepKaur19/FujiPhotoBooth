import { clampChannel, lerp } from './utils.js';

function sCurve(v, blackPoint, whitePoint, gain) {
  const normalized = v * (whitePoint - blackPoint) + blackPoint;
  return Math.min(Math.max(Math.pow(normalized, 1 / gain), 0), 1);
}

function shadowLift(v, amount) {
  return v + amount * (1 - v) * (1 - v);
}

function highlightRoll(v, threshold) {
  if (v <= threshold) return v;
  const excess = v - threshold;
  const range = 1 - threshold;
  return threshold + range * (1 - Math.exp(-excess / range));
}

function adjustSat([r, g, b], factor) {
  const luminance = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return [
    luminance + (r - luminance) * factor,
    luminance + (g - luminance) * factor,
    luminance + (b - luminance) * factor,
  ];
}

function applyBlend(pixelData, index, r, g, b, intensity) {
  pixelData[index] = clampChannel(lerp(pixelData[index] / 255, r, intensity) * 255);
  pixelData[index + 1] = clampChannel(lerp(pixelData[index + 1] / 255, g, intensity) * 255);
  pixelData[index + 2] = clampChannel(lerp(pixelData[index + 2] / 255, b, intensity) * 255);
}

export const PRESETS = {
  fuji200: {
    apply(imageData, intensity) {
      const pixels = imageData.data;
      for (let i = 0; i < pixels.length; i += 4) {
        let r = pixels[i] / 255;
        let g = pixels[i + 1] / 255;
        let b = pixels[i + 2] / 255;

        r = sCurve(r, 0.08, 0.92, 1.05);
        g = sCurve(g, 0.06, 0.90, 1.0);
        b = sCurve(b, 0.04, 0.88, 0.97);
        r = r * 1.06 + 0.02;
        g = g * 1.02;
        b *= 0.95;
        if (g > 0.3 && g > r * 0.85) g += (g - 0.3) * 0.08;
        r = shadowLift(r, 0.04);
        g = shadowLift(g, 0.03);
        b = shadowLift(b, 0.035);
        [r, g, b] = adjustSat([r, g, b], 1.10);
        applyBlend(pixels, i, r, g, b, intensity);
      }
    },
  },
  softfade: {
    apply(imageData, intensity) {
      const pixels = imageData.data;
      for (let i = 0; i < pixels.length; i += 4) {
        let r = pixels[i] / 255;
        let g = pixels[i + 1] / 255;
        let b = pixels[i + 2] / 255;

        r = shadowLift(r, 0.10);
        g = shadowLift(g, 0.10);
        b = shadowLift(b, 0.10);
        r = highlightRoll(r, 0.80);
        g = highlightRoll(g, 0.80);
        b = highlightRoll(b, 0.80);
        r *= 0.98;
        b *= 1.02;
        [r, g, b] = adjustSat([r, g, b], 0.88);
        r *= 0.97;
        g *= 0.97;
        b *= 0.97;
        applyBlend(pixels, i, r, g, b, intensity);
      }
    },
  },
  summergreens: {
    apply(imageData, intensity) {
      const pixels = imageData.data;
      for (let i = 0; i < pixels.length; i += 4) {
        let r = pixels[i] / 255;
        let g = pixels[i + 1] / 255;
        let b = pixels[i + 2] / 255;

        r = sCurve(r, 0.10, 0.88, 1.08);
        g = sCurve(g, 0.05, 0.92, 1.12);
        b = sCurve(b, 0.08, 0.88, 1.0);
        g *= 1.12;
        r = r * 1.08 + 0.03;
        b *= 0.90;
        if (b > g * 0.9) {
          b *= 1.04;
          g = Math.min(g * 1.02, 1);
        }
        [r, g, b] = adjustSat([r, g, b], 1.22);
        r = shadowLift(r, 0.02);
        g = shadowLift(g, 0.02);
        b = shadowLift(b, 0.02);
        applyBlend(pixels, i, r, g, b, intensity);
      }
    },
  },
  portrait: {
    apply(imageData, intensity) {
      const pixels = imageData.data;
      for (let i = 0; i < pixels.length; i += 4) {
        let r = pixels[i] / 255;
        let g = pixels[i + 1] / 255;
        let b = pixels[i + 2] / 255;

        r = sCurve(r, 0.05, 0.95, 1.02);
        g = sCurve(g, 0.04, 0.94, 1.0);
        b = sCurve(b, 0.03, 0.93, 0.98);
        r = r * 1.04 + 0.01;
        g = g * 1.01;
        b *= 0.97;
        r = highlightRoll(r, 0.92);
        g = highlightRoll(g, 0.92);
        b = highlightRoll(b, 0.92);
        r = shadowLift(r, 0.025);
        g = shadowLift(g, 0.02);
        b = shadowLift(b, 0.02);
        [r, g, b] = adjustSat([r, g, b], 1.04);
        applyBlend(pixels, i, r, g, b, intensity);
      }
    },
  },
  velvia: {
    apply(imageData, intensity) {
      const pixels = imageData.data;
      for (let i = 0; i < pixels.length; i += 4) {
        let r = pixels[i] / 255;
        let g = pixels[i + 1] / 255;
        let b = pixels[i + 2] / 255;

        r = sCurve(r, 0.05, 0.90, 1.12);
        g = sCurve(g, 0.04, 0.92, 1.10);
        b = sCurve(b, 0.06, 0.88, 1.08);
        r = r * 1.10 + 0.01;
        g *= 1.05;
        b *= 1.10;
        if (g > r * 0.8 && g > b * 0.8) g *= 1.08;
        if (b > r * 0.9) b *= 1.06;
        [r, g, b] = adjustSat([r, g, b], 1.35);
        r = sCurve(r, 0, 0.95, 1.0);
        g = sCurve(g, 0, 0.95, 1.0);
        b = sCurve(b, 0, 0.95, 1.0);
        applyBlend(pixels, i, r, g, b, intensity);
      }
    },
  },
  midnight: {
    apply(imageData, intensity) {
      const pixels = imageData.data;
      for (let i = 0; i < pixels.length; i += 4) {
        const r0 = pixels[i] / 255;
        const g0 = pixels[i + 1] / 255;
        const b0 = pixels[i + 2] / 255;
        let mono = 0.299 * r0 + 0.587 * g0 + 0.114 * b0;
        mono = sCurve(mono, 0.06, 0.88, 1.18);
        mono = highlightRoll(mono, 0.78);
        mono = Math.max(0, mono - 0.045);
        let r = mono * 1.01;
        let g = mono * 0.96;
        let b = mono * 0.90;
        r = shadowLift(r, 0.015);
        g = shadowLift(g, 0.012);
        b = shadowLift(b, 0.008);
        applyBlend(pixels, i, r, g, b, intensity);
      }
    },
  },
};
