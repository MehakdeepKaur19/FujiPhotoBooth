import { clampChannel } from './utils.js';

export function addGrain(ctx, width, height, amount) {
  if (amount <= 0) return;
  const imageData = ctx.getImageData(0, 0, width, height);
  const pixels = imageData.data;
  const strength = amount * 28;

  for (let i = 0; i < pixels.length; i += 4) {
    const luminance = (pixels[i] * 0.299 + pixels[i + 1] * 0.587 + pixels[i + 2] * 0.114) / 255;
    const weight = 1 - Math.pow(Math.abs(luminance * 2 - 1), 1.5);
    const noise = (Math.random() - 0.5) * strength * weight;
    pixels[i] = clampChannel(pixels[i] + noise);
    pixels[i + 1] = clampChannel(pixels[i + 1] + noise);
    pixels[i + 2] = clampChannel(pixels[i + 2] + noise);
  }

  ctx.putImageData(imageData, 0, 0);
}

export function addVignette(ctx, width, height) {
  const gradient = ctx.createRadialGradient(
    width / 2,
    height / 2,
    Math.min(width, height) * 0.3,
    width / 2,
    height / 2,
    Math.max(width, height) * 0.75,
  );
  gradient.addColorStop(0, 'rgba(0,0,0,0)');
  gradient.addColorStop(1, 'rgba(0,0,0,0.5)');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, width, height);
}

export function addHalation(ctx, sourceCanvas, width, height) {
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  ctx.globalAlpha = 0.04;
  ctx.fillStyle = 'rgba(255,80,20,1)';
  ctx.filter = 'blur(20px)';
  ctx.drawImage(sourceCanvas, 0, 0, width, height);
  ctx.restore();
  ctx.filter = 'none';
}

export function addVintagePrintTexture(ctx, width, height, theme = 'filmstrip') {
  ctx.save();
  ctx.globalAlpha = theme === 'filmstrip' ? 0.06 : 0.08;
  for (let i = 0; i < 22; i += 1) {
    const y = (height / 22) * i;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.14)' : 'rgba(0,0,0,0.1)';
    ctx.fillRect(0, y, width, 2);
  }
  ctx.restore();

  ctx.save();
  ctx.globalAlpha = theme === 'lace' ? 0.09 : 0.06;
  for (let i = 0; i < 2200; i += 1) {
    const x = Math.random() * width;
    const y = Math.random() * height;
    const size = Math.random() * 1.2 + 0.3;
    ctx.fillStyle = Math.random() > 0.5 ? 'rgba(255,255,255,0.28)' : 'rgba(50,30,20,0.22)';
    ctx.fillRect(x, y, size, size);
  }
  ctx.restore();

  ctx.save();
  const vignette = ctx.createRadialGradient(
    width / 2,
    height / 2,
    Math.min(width, height) * 0.18,
    width / 2,
    height / 2,
    Math.max(width, height) * 0.78,
  );
  vignette.addColorStop(0, 'rgba(0,0,0,0)');
  vignette.addColorStop(1, 'rgba(0,0,0,0.18)');
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, width, height);
  ctx.restore();
}
