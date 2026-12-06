import * as THREE from 'three';

export interface ProceduralTextureSet {
  terrainDetail: THREE.CanvasTexture;
  terrainBump: THREE.CanvasTexture;
  concrete: THREE.CanvasTexture;
  concreteBump: THREE.CanvasTexture;
  corrugatedBump: THREE.CanvasTexture;
  woodCrate: THREE.CanvasTexture;
  sandbag: THREE.CanvasTexture;
  blueZone: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
  dispose: () => void;
}

function createCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

function finalizeTexture(
  canvas: HTMLCanvasElement,
  isColor: boolean,
  anisotropy: number,
  repeatX = 1,
  repeatY = 1,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  if (isColor) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  tex.anisotropy = Math.max(1, anisotropy);
  tex.needsUpdate = true;
  return tex;
}

export function createProceduralTextures(maxAnisotropy: number): ProceduralTextureSet {
  const created: THREE.Texture[] = [];

  // 1. Organic neutral terrain micro-detail (blends cleanly with vertex-colored grass/dirt/sand)
  const [tCanvas, tCtx] = createCanvas(256, 256);
  tCtx.fillStyle = '#ebebea';
  tCtx.fillRect(0, 0, 256, 256);
  let seed = 1337;
  const rnd = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  for (let i = 0; i < 420; i++) {
    const x = rnd() * 256;
    const y = rnd() * 256;
    const r = 6 + rnd() * 18;
    const shade = 222 + Math.floor(rnd() * 28);
    tCtx.fillStyle = `rgba(${shade},${shade},${shade - 4},0.22)`;
    tCtx.beginPath();
    tCtx.arc(x, y, r, 0, Math.PI * 2);
    tCtx.fill();
  }
  for (let i = 0; i < 1800; i++) {
    const x = rnd() * 256;
    const y = rnd() * 256;
    const v = 205 + Math.floor(rnd() * 44);
    tCtx.fillStyle = `rgba(${v},${v},${v - 4},0.35)`;
    tCtx.fillRect(x, y, 2, 2);
  }
  const terrainDetail = finalizeTexture(tCanvas, true, maxAnisotropy, 28, 28);
  created.push(terrainDetail);

  // 2. Terrain micro-relief bump map
  const [tbCanvas, tbCtx] = createCanvas(256, 256);
  tbCtx.fillStyle = '#808080';
  tbCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 2400; i++) {
    const x = rnd() * 256;
    const y = rnd() * 256;
    const g = 104 + Math.floor(rnd() * 52);
    tbCtx.fillStyle = `rgb(${g},${g},${g})`;
    tbCtx.fillRect(x, y, 3, 3);
  }
  const terrainBump = finalizeTexture(tbCanvas, false, maxAnisotropy, 28, 28);
  created.push(terrainBump);

  // 3. Weathered military concrete
  const [cCanvas, cCtx] = createCanvas(256, 256);
  cCtx.fillStyle = '#b4b1a6';
  cCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 2400; i++) {
    const x = (i * 41) % 256;
    const y = (i * 113) % 256;
    const g = 152 + ((i * 23) % 45);
    cCtx.fillStyle = `rgb(${g},${g - 2},${g - 8})`;
    cCtx.fillRect(x, y, 3, 2);
  }
  // Panel seam lines & bolts
  cCtx.strokeStyle = 'rgba(65, 62, 55, 0.45)';
  cCtx.lineWidth = 2;
  cCtx.strokeRect(1, 1, 254, 126);
  cCtx.strokeRect(1, 129, 254, 126);
  cCtx.fillStyle = 'rgba(55, 52, 48, 0.45)';
  for (let py = 16; py < 256; py += 128) {
    for (let px = 16; px < 256; px += 64) {
      cCtx.beginPath();
      cCtx.arc(px, py, 2.5, 0, Math.PI * 2);
      cCtx.fill();
    }
  }
  const concrete = finalizeTexture(cCanvas, true, maxAnisotropy, 2, 2);
  created.push(concrete);

  const concreteBump = finalizeTexture(cCanvas, false, maxAnisotropy, 2, 2);
  created.push(concreteBump);

  // 4. Corrugated shipping container / hangar steel ribbing bump
  const [ribCanvas, ribCtx] = createCanvas(256, 256);
  for (let x = 0; x < 256; x++) {
    const wave = Math.sin((x / 16) * Math.PI * 2);
    const v = Math.round(128 + wave * 95);
    ribCtx.fillStyle = `rgb(${v},${v},${v})`;
    ribCtx.fillRect(x, 0, 1, 256);
  }
  // Horizontal reinforcement ribs
  ribCtx.fillStyle = 'rgb(210,210,210)';
  ribCtx.fillRect(0, 0, 256, 14);
  ribCtx.fillRect(0, 242, 256, 14);
  const corrugatedBump = finalizeTexture(ribCanvas, false, maxAnisotropy, 3, 1);
  created.push(corrugatedBump);

  // 5. Wooden military supply crate
  const [wCanvas, wCtx] = createCanvas(256, 256);
  wCtx.fillStyle = '#9c784c';
  wCtx.fillRect(0, 0, 256, 256);
  // Plank lines
  for (let y = 0; y < 256; y += 32) {
    wCtx.fillStyle = y % 64 === 0 ? '#8e6b41' : '#a37e50';
    wCtx.fillRect(0, y, 256, 30);
    wCtx.fillStyle = '#4e3921';
    wCtx.fillRect(0, y + 30, 256, 2);
  }
  // Outer framing & diagonal cross brace
  wCtx.strokeStyle = '#6b4e2b';
  wCtx.lineWidth = 18;
  wCtx.strokeRect(9, 9, 238, 238);
  wCtx.beginPath();
  wCtx.moveTo(18, 18);
  wCtx.lineTo(238, 238);
  wCtx.stroke();
  // Stencil mark
  wCtx.fillStyle = 'rgba(32, 26, 18, 0.55)';
  wCtx.fillRect(92, 114, 72, 28);
  const woodCrate = finalizeTexture(wCanvas, true, maxAnisotropy, 1, 1);
  created.push(woodCrate);

  // 6. Sandbag woven burlap texture
  const [sbCanvas, sbCtx] = createCanvas(128, 128);
  sbCtx.fillStyle = '#9e8f6b';
  sbCtx.fillRect(0, 0, 128, 128);
  for (let y = 0; y < 128; y += 16) {
    const offset = (y / 16) % 2 === 0 ? 0 : 16;
    for (let x = -16; x < 144; x += 32) {
      sbCtx.fillStyle = (x + y) % 32 === 0 ? '#a99974' : '#90815f';
      sbCtx.fillRect(x + offset + 2, y + 2, 28, 12);
      sbCtx.strokeStyle = '#5e533c';
      sbCtx.lineWidth = 2;
      sbCtx.strokeRect(x + offset + 2, y + 2, 28, 12);
    }
  }
  const sandbag = finalizeTexture(sbCanvas, true, maxAnisotropy, 2, 1);
  created.push(sandbag);

  // 7. Subtle shimmering Blue Zone energy wall (fades cleanly to transparent skyward)
  const [bzCanvas, bzCtx] = createCanvas(256, 256);
  const grad = bzCtx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0.0, 'rgba(40, 150, 255, 0.0)');
  grad.addColorStop(0.42, 'rgba(40, 155, 255, 0.05)');
  grad.addColorStop(0.75, 'rgba(42, 165, 255, 0.24)');
  grad.addColorStop(0.94, 'rgba(65, 190, 255, 0.58)');
  grad.addColorStop(1.0, 'rgba(145, 232, 255, 0.85)');
  bzCtx.fillStyle = grad;
  bzCtx.fillRect(0, 0, 256, 256);
  bzCtx.strokeStyle = 'rgba(170, 230, 255, 0.22)';
  bzCtx.lineWidth = 1;
  for (let y = 132; y < 256; y += 18) {
    bzCtx.beginPath();
    bzCtx.moveTo(0, y);
    bzCtx.lineTo(256, y);
    bzCtx.stroke();
  }
  const blueZone = finalizeTexture(bzCanvas, true, maxAnisotropy, 16, 1);
  blueZone.wrapT = THREE.ClampToEdgeWrapping;
  created.push(blueZone);

  // 8. Soft radial contact shadow disc
  const [shCanvas, shCtx] = createCanvas(128, 128);
  const rGrad = shCtx.createRadialGradient(64, 64, 8, 64, 64, 60);
  rGrad.addColorStop(0, 'rgba(0, 0, 0, 0.62)');
  rGrad.addColorStop(0.55, 'rgba(0, 0, 0, 0.28)');
  rGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  shCtx.fillStyle = rGrad;
  shCtx.fillRect(0, 0, 128, 128);
  const contactShadow = new THREE.CanvasTexture(shCanvas);
  contactShadow.needsUpdate = true;
  created.push(contactShadow);

  return {
    terrainDetail,
    terrainBump,
    concrete,
    concreteBump,
    corrugatedBump,
    woodCrate,
    sandbag,
    blueZone,
    contactShadow,
    dispose: () => {
      created.forEach((t) => t.dispose());
    },
  };
}
