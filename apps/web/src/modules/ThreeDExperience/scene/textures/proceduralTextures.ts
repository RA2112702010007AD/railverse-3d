import * as THREE from 'three';

function makeCanvas(width: number, height: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Unable to initialize 2D canvas context');
  return [canvas, ctx];
}

function finalizeTexture(
  canvas: HTMLCanvasElement,
  repeatX = 1,
  repeatY = 1,
  srgb = true
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = 8;
  tex.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function createCoachFlankTexture(
  coachNumber: string,
  classTitle: string,
  trainName = 'THAR HERITAGE EXPRESS'
): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(1024, 256);

  // Brushed ivory-pearl upper livery
  const bodyGrad = ctx.createLinearGradient(0, 0, 0, 256);
  bodyGrad.addColorStop(0, '#F1EEE7');
  bodyGrad.addColorStop(0.58, '#E4DEC9');
  bodyGrad.addColorStop(0.62, '#D7B96B');
  bodyGrad.addColorStop(0.84, '#C69F4E');
  bodyGrad.addColorStop(0.88, '#1B2F2A');
  bodyGrad.addColorStop(1, '#181A1F');
  ctx.fillStyle = bodyGrad;
  ctx.fillRect(0, 0, 1024, 256);

  // Subtle heritage pinstripe
  ctx.fillStyle = '#B85233';
  ctx.fillRect(0, 148, 1024, 6);

  // Indian Railways style circular emblem
  ctx.strokeStyle = '#6E5020';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(512, 118, 20, 0, Math.PI * 2);
  ctx.stroke();

  // Brand & Train Name
  ctx.fillStyle = '#2B251D';
  ctx.font = '700 20px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(trainName, 512, 168);

  // Coach Number & Class Board
  ctx.fillStyle = '#14171A';
  ctx.fillRect(68, 174, 150, 44);
  ctx.strokeStyle = '#E6D38A';
  ctx.lineWidth = 2;
  ctx.strokeRect(68, 174, 150, 44);

  ctx.fillStyle = '#E6D38A';
  ctx.font = '800 22px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.fillText(coachNumber, 143, 204);

  ctx.fillStyle = '#F7F3E9';
  ctx.font = '700 18px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`INDIAN RAILWAYS · ${classTitle.toUpperCase()}`, 240, 204);

  ctx.textAlign = 'right';
  ctx.fillText('12490 · JU–JSM', 956, 204);

  return finalizeTexture(canvas, 1, 1, true);
}

export function createLocoLiveryTexture(roadNumber = 'WAP-7 · 30412'): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(1024, 256);

  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, '#F3F4F6');
  grad.addColorStop(0.55, '#E4E5E9');
  grad.addColorStop(0.58, '#E6D38A');
  grad.addColorStop(0.75, '#C4452B');
  grad.addColorStop(0.82, '#146C56');
  grad.addColorStop(1, '#171B22');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1024, 256);

  // Louver vents
  ctx.fillStyle = 'rgba(20,24,30,0.35)';
  for (let x = 220; x < 760; x += 28) {
    ctx.fillRect(x, 68, 16, 62);
  }

  ctx.fillStyle = '#111419';
  ctx.font = '800 32px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.fillText(roadNumber, 512, 182);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '700 18px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('INDIAN RAILWAYS · SWARNA HERITAGE', 512, 224);

  return finalizeTexture(canvas, 1, 1, true);
}

export function createDiamondRunnerTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256, 512);
  ctx.fillStyle = '#EFE6D5';
  ctx.fillRect(0, 0, 256, 512);

  // Border stripes
  ctx.fillStyle = '#7A2528';
  ctx.fillRect(10, 0, 14, 512);
  ctx.fillRect(232, 0, 14, 512);

  // Jaipur diamond motifs
  for (let y = 32; y < 512; y += 64) {
    ctx.fillStyle = (y / 64) % 2 === 0 ? '#7A2528' : '#1E5B4C';
    ctx.beginPath();
    ctx.moveTo(128, y - 20);
    ctx.lineTo(156, y);
    ctx.lineTo(128, y + 20);
    ctx.lineTo(100, y);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = '#C9A253';
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  return finalizeTexture(canvas, 1, 10, true);
}

export function createJharokhaMarquetryTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512, 512);
  ctx.fillStyle = '#4E2615';
  ctx.fillRect(0, 0, 512, 512);

  // Wood grain streaks
  ctx.strokeStyle = 'rgba(28, 12, 5, 0.35)';
  for (let y = 0; y < 512; y += 6) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(512, y + ((y % 18) - 9) * 0.4);
    ctx.stroke();
  }

  // Geometric diamond inlay grid
  ctx.strokeStyle = '#E6D38A';
  ctx.lineWidth = 4;
  ctx.strokeRect(18, 18, 476, 476);

  const cx = 256;
  const cy = 256;
  [160, 118, 76].forEach((r, idx) => {
    ctx.strokeStyle = idx === 1 ? '#F7EFE1' : '#E6D38A';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx, cy - r);
    ctx.lineTo(cx + r, cy);
    ctx.lineTo(cx, cy + r);
    ctx.lineTo(cx - r, cy);
    ctx.closePath();
    ctx.stroke();
  });

  // Inner diamond tiles
  for (let dx = -2; dx <= 2; dx += 1) {
    for (let dy = -2; dy <= 2; dy += 1) {
      if (Math.abs(dx) + Math.abs(dy) > 2) continue;
      const x = cx + dx * 28;
      const y = cy + dy * 28;
      ctx.fillStyle = (dx + dy) % 2 === 0 ? '#E6D38A' : '#D9572A';
      ctx.beginPath();
      ctx.moveTo(x, y - 9);
      ctx.lineTo(x + 9, y);
      ctx.lineTo(x, y + 9);
      ctx.lineTo(x - 9, y);
      ctx.closePath();
      ctx.fill();
    }
  }

  return finalizeTexture(canvas, 1, 1, true);
}

export function createGroundTexture(
  baseHex: string,
  accentHex: string,
  speckleHex: string
): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512, 512);
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 512, 512);

  // Organic wind ripples / terrain streaks
  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 3;
  for (let y = 0; y < 512; y += 14) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    for (let x = 0; x <= 512; x += 32) {
      ctx.lineTo(x, y + Math.sin((x + y) * 0.04) * 3.5);
    }
    ctx.stroke();
  }

  // Deterministic grain speckles
  ctx.fillStyle = speckleHex;
  for (let i = 0; i < 1600; i += 1) {
    const x = (i * 73) % 512;
    const y = (i * 139) % 512;
    const r = (i % 3) + 1;
    ctx.fillRect(x, y, r, r);
  }

  return finalizeTexture(canvas, 28, 22, true);
}

export function createBallastTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#5D5A5B';
  ctx.fillRect(0, 0, 256, 256);

  const tones = ['#797576', '#464344', '#8D8987', '#353233'];
  for (let i = 0; i < 2400; i += 1) {
    ctx.fillStyle = tones[i % tones.length] ?? '#666';
    const x = (i * 53) % 256;
    const y = (i * 97) % 256;
    ctx.fillRect(x, y, 2 + (i % 3), 2 + ((i + 1) % 3));
  }

  return finalizeTexture(canvas, 36, 2, true);
}
