const fs = require('fs');
const path = require('path');

function createIco(size) {
  const icoHeader = Buffer.alloc(6);
  icoHeader.writeUInt16LE(0, 0); // reserved
  icoHeader.writeUInt16LE(1, 2); // ICO type (1 = icon)
  icoHeader.writeUInt16LE(1, 4); // 1 image

  const bmpHeaderSize = 40;
  const pixelDataSize = size * size * 4;
  const andMaskSize = Math.ceil(size / 32) * 4 * size;
  const imageSize = bmpHeaderSize + pixelDataSize + andMaskSize;

  const icoEntry = Buffer.alloc(16);
  icoEntry.writeUInt8(size, 0); // width
  icoEntry.writeUInt8(size, 1); // height
  icoEntry.writeUInt8(0, 2);    // colors
  icoEntry.writeUInt8(0, 3);    // reserved
  icoEntry.writeUInt16LE(1, 4); // color planes
  icoEntry.writeUInt16LE(32, 6);// bits per pixel
  icoEntry.writeUInt32LE(imageSize, 8); // image byte size
  icoEntry.writeUInt32LE(22, 12);       // offset in file

  const bmpHeader = Buffer.alloc(40);
  bmpHeader.writeUInt32LE(40, 0);
  bmpHeader.writeInt32LE(size, 4);
  bmpHeader.writeInt32LE(size * 2, 8); // double height for ICO mask
  bmpHeader.writeUInt16LE(1, 12);
  bmpHeader.writeUInt16LE(32, 14);
  bmpHeader.writeUInt32LE(0, 16); // BI_RGB
  bmpHeader.writeUInt32LE(pixelDataSize + andMaskSize, 20);

  const pixels = Buffer.alloc(pixelDataSize);
  const andMask = Buffer.alloc(andMaskSize);

  // Background: Deep Sage Green #315446 (R:49, G:84, B:70)
  // Petals & Center: Warm Cream #ECEAE3 (R:236, G:234, B:227)
  const bgR = 49, bgG = 84, bgB = 70;
  const fgR = 236, fgG = 234, fgB = 227;
  const cx = size / 2, cy = size / 2;

  for (let y = 0; y < size; y++) {
    // BMP scanlines are ordered bottom-to-top
    const bmpY = size - 1 - y;
    for (let x = 0; x < size; x++) {
      const idx = (bmpY * size + x) * 4;
      const dx = x - cx + 0.5;
      const dy = y - cy + 0.5;
      const dist = Math.sqrt(dx * dx + dy * dy);
      const angle = Math.atan2(dy, dx);

      // Squircle outer container
      const isInsideCard = Math.pow(Math.abs(dx) / (cx - 1.5), 4) + Math.pow(Math.abs(dy) / (cy - 1.5), 4) <= 1.0;

      if (!isInsideCard) {
        pixels[idx] = 0;
        pixels[idx + 1] = 0;
        pixels[idx + 2] = 0;
        pixels[idx + 3] = 0; // transparent
        const maskRowBytes = Math.ceil(size / 32) * 4;
        const maskByte = bmpY * maskRowBytes + Math.floor(x / 8);
        const maskBit = 7 - (x % 8);
        andMask[maskByte] |= (1 << maskBit);
        continue;
      }

      // Check if pixel is within sunburst center circle or radiating capsules
      let isPetal = dist <= 2.8;

      if (!isPetal && dist >= 3.6 && dist <= 12) {
        // 8 petals at 45 degree intervals
        let a = angle < 0 ? angle + 2 * Math.PI : angle;
        const petalAngle = Math.PI / 4;
        const nearestA = Math.round(a / petalAngle) * petalAngle;
        const diffA = Math.abs(a - nearestA);
        const perpDist = dist * Math.sin(diffA);
        if (perpDist <= 1.8 && dist <= 11.5) {
          isPetal = true;
        }
      }

      if (isPetal) {
        pixels[idx] = fgB;
        pixels[idx + 1] = fgG;
        pixels[idx + 2] = fgR;
        pixels[idx + 3] = 255;
      } else {
        pixels[idx] = bgB;
        pixels[idx + 1] = bgG;
        pixels[idx + 2] = bgR;
        pixels[idx + 3] = 255;
      }
    }
  }

  return Buffer.concat([icoHeader, icoEntry, bmpHeader, pixels, andMask]);
}

const svgContent = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" width="48" height="48">
  <rect width="48" height="48" rx="14" fill="#315446"/>
  <g fill="#ECEAE3">
    <circle cx="24" cy="24" r="3.5" />
    <rect x="22" y="5" width="4" height="11" rx="2" />
    <rect x="22" y="32" width="4" height="11" rx="2" />
    <rect x="5" y="22" width="11" height="4" rx="2" />
    <rect x="32" y="22" width="11" height="4" rx="2" />
    <rect x="22" y="5" width="4" height="11" rx="2" transform="rotate(45 24 24)" />
    <rect x="22" y="5" width="4" height="11" rx="2" transform="rotate(-45 24 24)" />
    <rect x="22" y="32" width="4" height="11" rx="2" transform="rotate(45 24 24)" />
    <rect x="22" y="32" width="4" height="11" rx="2" transform="rotate(-45 24 24)" />
  </g>
</svg>`;

// Generate files
const icoBuffer = createIco(32);

// Ensure public directory exists
const publicDir = path.join(__dirname, '..', 'public');
if (!fs.existsSync(publicDir)) {
  fs.mkdirSync(publicDir, { recursive: true });
}

const appDir = path.join(__dirname, '..', 'src', 'app');

// Write favicon.ico
fs.writeFileSync(path.join(publicDir, 'favicon.ico'), icoBuffer);
fs.writeFileSync(path.join(appDir, 'favicon.ico'), icoBuffer);

// Write icon.svg
fs.writeFileSync(path.join(publicDir, 'icon.svg'), svgContent);
fs.writeFileSync(path.join(appDir, 'icon.svg'), svgContent);

console.log('Successfully generated favicon.ico and icon.svg in public/ and src/app/');
