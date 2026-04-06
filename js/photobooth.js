import { CAMERA_META } from './config.js';
import { addVintagePrintTexture } from './effects.js';
import { formatVintageStamp } from './utils.js';

function normalizeCanvases(sourceCanvases) {
  if (!sourceCanvases?.length) return [];
  const output = sourceCanvases.slice(0, 3);
  while (output.length < 3) output.push(output[output.length - 1]);
  return output;
}

function computeCoverCrop(sourceWidth, sourceHeight, frameWidth, frameHeight) {
  const sourceRatio = sourceWidth / sourceHeight;
  const frameRatio = frameWidth / frameHeight;

  if (sourceRatio > frameRatio) {
    const cropHeight = sourceHeight;
    const cropWidth = cropHeight * frameRatio;
    return { sx: (sourceWidth - cropWidth) / 2, sy: 0, sw: cropWidth, sh: cropHeight };
  }

  const cropWidth = sourceWidth;
  const cropHeight = cropWidth / frameRatio;
  return { sx: 0, sy: (sourceHeight - cropHeight) / 2, sw: cropWidth, sh: cropHeight };
}

function drawRoundedImage(ctx, image, sourceRect, x, y, width, height, radius) {
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + width, y, x + width, y + height, radius);
  ctx.arcTo(x + width, y + height, x, y + height, radius);
  ctx.arcTo(x, y + height, x, y, radius);
  ctx.arcTo(x, y, x + width, y, radius);
  ctx.closePath();
  ctx.clip();
  ctx.drawImage(image, sourceRect.sx, sourceRect.sy, sourceRect.sw, sourceRect.sh, x, y, width, height);
  ctx.restore();
}

function drawPlainTheme(ctx, canvases, includeStamp, preset, stampText) {
  const width = 900;
  const height = 2100;
  ctx.canvas.width = width;
  ctx.canvas.height = height;
  ctx.fillStyle = '#f5eee3';
  ctx.fillRect(0, 0, width, height);

  const photoX = 150;
  const photoWidth = 600;
  const photoHeight = 520;
  const startY = 95;
  const gap = 58;

  canvases.forEach((canvas, index) => {
    const y = startY + index * (photoHeight + gap);
    const crop = computeCoverCrop(canvas.width, canvas.height, photoWidth, photoHeight);
    ctx.fillStyle = '#fffdf8';
    ctx.fillRect(photoX - 18, y - 18, photoWidth + 36, photoHeight + 36);
    ctx.shadowColor = 'rgba(0,0,0,0.08)';
    ctx.shadowBlur = 18;
    ctx.shadowOffsetY = 8;
    drawRoundedImage(ctx, canvas, crop, photoX, y, photoWidth, photoHeight, 4);
    ctx.shadowColor = 'transparent';
    ctx.strokeStyle = 'rgba(50,40,30,0.12)';
    ctx.lineWidth = 3;
    ctx.strokeRect(photoX - 8, y - 8, photoWidth + 16, photoHeight + 16);
  });

  if (includeStamp) {
    ctx.fillStyle = 'rgba(70,55,40,0.82)';
    ctx.textAlign = 'center';
    ctx.font = '600 24px "Space Mono"';
    ctx.fillText(stampText, width / 2, 2025);
    ctx.font = '500 18px "Space Mono"';
    ctx.fillText(CAMERA_META[preset].name.toUpperCase(), width / 2, 2060);
  }
}

function drawSprocketStrip(ctx, x, height, side = 'left') {
  ctx.save();
  ctx.fillStyle = '#050505';
  ctx.fillRect(x, 0, 90, height);
  ctx.strokeStyle = 'rgba(255,255,255,0.06)';
  ctx.lineWidth = 2;
  ctx.strokeRect(x + 1, 1, 88, height - 2);
  const holeHeight = 42;
  const gap = 27;
  for (let y = 28; y < height - 28; y += holeHeight + gap) {
    ctx.fillStyle = '#d9d9d9';
    ctx.beginPath();
    ctx.roundRect(x + 22, y, 28, holeHeight, 6);
    ctx.fill();
    ctx.beginPath();
    ctx.roundRect(x + 40, y, 28, holeHeight, 6);
    ctx.fill();
  }
  ctx.fillStyle = '#f2b55a';
  ctx.font = '600 18px "Space Mono"';
  ctx.textAlign = side === 'left' ? 'left' : 'right';
  ctx.save();
  ctx.translate(side === 'left' ? x + 18 : x + 72, height / 2);
  ctx.rotate(-Math.PI / 2);
  ctx.fillText('32A ▲', 0, 0);
  ctx.restore();
  ctx.restore();
}

function drawFilmTheme(ctx, canvases, includeStamp, preset, stampText) {
  const width = 760;
  const height = 1860;
  ctx.canvas.width = width;
  ctx.canvas.height = height;
  ctx.fillStyle = '#d7d7d7';
  ctx.fillRect(0, 0, width, height);
  drawSprocketStrip(ctx, 62, height, 'left');
  drawSprocketStrip(ctx, width - 152, height, 'right');

  const photoX = 170;
  const photoWidth = 420;
  const photoHeight = 470;
  const startY = 62;
  const gap = 78;

  canvases.forEach((canvas, index) => {
    const y = startY + index * (photoHeight + gap);
    const crop = computeCoverCrop(canvas.width, canvas.height, photoWidth, photoHeight);
    ctx.fillStyle = '#050505';
    ctx.fillRect(photoX - 14, y - 14, photoWidth + 28, photoHeight + 28);
    drawRoundedImage(ctx, canvas, crop, photoX, y, photoWidth, photoHeight, 2);
    ctx.strokeStyle = 'rgba(255,255,255,0.10)';
    ctx.lineWidth = 3;
    ctx.strokeRect(photoX - 7, y - 7, photoWidth + 14, photoHeight + 14);
  });

  if (includeStamp) {
    ctx.fillStyle = 'rgba(255,255,255,0.92)';
    ctx.font = '600 18px "Space Mono"';
    ctx.textAlign = 'center';
    ctx.fillText(stampText, width / 2, height - 68);
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    ctx.font = '500 14px "Space Mono"';
    ctx.fillText(CAMERA_META[preset].name.toUpperCase(), width / 2, height - 38);
  }
}

function drawLaceTheme(ctx, canvases, includeStamp, preset, stampText) {
  const width = 900;
  const height = 1600;
  ctx.canvas.width = width;
  ctx.canvas.height = height;

  const gradient = ctx.createLinearGradient(0, 0, 0, height);
  gradient.addColorStop(0, '#243d64');
  gradient.addColorStop(1, '#0f1a29');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, width, height);

  ctx.save();
  ctx.globalAlpha = 0.18;
  for (let i = -height; i < width; i += 30) {
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + height, height);
    ctx.stroke();
  }
  ctx.restore();

  ctx.fillStyle = '#e5d4b3';
  ctx.fillRect(120, 80, 660, 1400);
  ctx.strokeStyle = 'rgba(255,248,235,0.85)';
  ctx.lineWidth = 10;
  ctx.strokeRect(120, 80, 660, 1400);

  ctx.fillStyle = 'rgba(255,250,240,0.34)';
  for (let y = 100; y < 1480; y += 8) {
    ctx.fillRect(100, y, 14, 4);
    ctx.fillRect(786, y, 14, 4);
  }

  ctx.fillStyle = '#c89a60';
  ctx.fillRect(280, 10, 340, 86);
  ctx.fillStyle = '#9f7244';
  ctx.fillRect(308, 10, 284, 34);
  ctx.fillStyle = '#e8ddcb';
  ctx.font = '600 16px "Space Mono"';
  ctx.textAlign = 'center';
  ctx.fillText('FUJICOLOR CLUB', 450, 65);

  const photoX = 195;
  const photoWidth = 510;
  const photoHeight = 340;
  const startY = 150;
  const gap = 84;

  canvases.forEach((canvas, index) => {
    const y = startY + index * (photoHeight + gap);
    const crop = computeCoverCrop(canvas.width, canvas.height, photoWidth, photoHeight);
    ctx.fillStyle = '#efe2c8';
    ctx.fillRect(photoX - 18, y - 18, photoWidth + 36, photoHeight + 36);
    ctx.shadowColor = 'rgba(0,0,0,0.14)';
    ctx.shadowBlur = 26;
    ctx.shadowOffsetY = 10;
    drawRoundedImage(ctx, canvas, crop, photoX, y, photoWidth, photoHeight, 8);
    ctx.shadowColor = 'transparent';
    ctx.strokeStyle = 'rgba(255,255,255,0.8)';
    ctx.lineWidth = 6;
    ctx.strokeRect(photoX - 8, y - 8, photoWidth + 16, photoHeight + 16);
  });

  if (includeStamp) {
    ctx.fillStyle = '#8b6d4f';
    ctx.font = 'italic 48px Georgia';
    ctx.textAlign = 'center';
    ctx.fillText('Elevate', width / 2, 1440);
    ctx.fillText('Moments', width / 2, 1490);
    ctx.font = '600 18px "Space Mono"';
    ctx.fillText(stampText, width / 2, 1542);
    ctx.fillText(CAMERA_META[preset].name.toUpperCase(), width / 2, 1572);
  }
}

function drawBurgundyTheme(ctx, canvases, includeStamp, preset, stampText) {
  const width = 760;
  const height = 1600;
  ctx.canvas.width = width;
  ctx.canvas.height = height;
  ctx.fillStyle = '#701315';
  ctx.fillRect(0, 0, width, height);

  ctx.strokeStyle = 'rgba(255,230,200,0.62)';
  ctx.lineWidth = 4;
  ctx.strokeRect(50, 24, width - 100, height - 48);
  ctx.strokeStyle = 'rgba(255,230,200,0.24)';
  ctx.lineWidth = 2;
  ctx.strokeRect(66, 24, width - 132, height - 48);
  ctx.strokeRect(42, 24, width - 84, height - 48);

  const photoX = 160;
  const photoWidth = 440;
  const photoHeight = 320;
  const startY = 100;
  const gap = 46;

  canvases.forEach((canvas, index) => {
    const y = startY + index * (photoHeight + gap);
    const crop = computeCoverCrop(canvas.width, canvas.height, photoWidth, photoHeight);
    ctx.fillStyle = '#c7a98d';
    ctx.fillRect(photoX - 14, y - 14, photoWidth + 28, photoHeight + 28);
    drawRoundedImage(ctx, canvas, crop, photoX, y, photoWidth, photoHeight, 2);
    ctx.strokeStyle = 'rgba(255,240,225,0.28)';
    ctx.lineWidth = 4;
    ctx.strokeRect(photoX - 6, y - 6, photoWidth + 12, photoHeight + 12);
  });

  ctx.fillStyle = 'rgba(255,236,219,0.88)';
  ctx.font = '600 14px "Space Mono"';
  ctx.save();
  ctx.translate(78, height / 2);
  ctx.rotate(-Math.PI / 2);
  ctx.fillText('ELEVATE YOUR MOMENTS', 0, 0);
  ctx.restore();

  if (includeStamp) {
    ctx.fillStyle = 'rgba(255,236,219,0.9)';
    ctx.font = 'italic 56px Georgia';
    ctx.textAlign = 'center';
    ctx.fillText('Elevate', width / 2, 1425);
    ctx.fillText('Moments', width / 2, 1475);
    ctx.font = '600 18px "Space Mono"';
    ctx.fillText(stampText, width / 2, 1530);
    ctx.fillText(CAMERA_META[preset].name.toUpperCase(), width / 2, 1560);
  }
}

export function renderPhotoboothStrip({ outputCanvas, sourceCanvases, preset, includeFrame = true, includeStamp = true, theme = 'filmstrip' }) {
  const canvases = normalizeCanvases(sourceCanvases);
  if (!canvases.length) return;

  const stampText = formatVintageStamp(new Date());
  const ctx = outputCanvas.getContext('2d');

  if (!includeFrame) {
    drawPlainTheme(ctx, canvases, includeStamp, preset, stampText);
  } else if (theme === 'lace') {
    drawLaceTheme(ctx, canvases, includeStamp, preset, stampText);
  } else if (theme === 'burgundy') {
    drawBurgundyTheme(ctx, canvases, includeStamp, preset, stampText);
  } else {
    drawFilmTheme(ctx, canvases, includeStamp, preset, stampText);
  }

  addVintagePrintTexture(ctx, outputCanvas.width, outputCanvas.height, includeFrame ? theme : 'plain');
}
