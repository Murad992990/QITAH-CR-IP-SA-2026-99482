import fs from 'fs';
import zlib from 'zlib';

function createRGBA_PNG(width, height, maskable = false) {
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);

  // IHDR: 8-bit RGBA (colorType 6) for maximum compatibility with Android TWA & Windows MSIX packagers
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr.writeUInt8(8, 8); // bit depth
  ihdr.writeUInt8(6, 9); // color type: Truecolor with alpha (RGBA)
  ihdr.writeUInt8(0, 10); // compression
  ihdr.writeUInt8(0, 11); // filter
  ihdr.writeUInt8(0, 12); // interlace

  const ihdrChunk = makeChunk('IHDR', ihdr);
  const srgbChunk = makeChunk('sRGB', Buffer.from([0])); // Perceptual sRGB

  const lineLength = 1 + width * 4;
  const rawData = Buffer.alloc(lineLength * height);

  const cx = width / 2;
  const cy = height / 2;
  // Maskable icons keep artwork comfortably inside the 80% safe zone
  const radius = width * (maskable ? 0.34 : 0.41);

  for (let y = 0; y < height; y++) {
    const lineStart = y * lineLength;
    rawData[lineStart] = 0; // Filter: None
    for (let x = 0; x < width; x++) {
      const px = lineStart + 1 + x * 4;
      const dx = x - cx;
      const dy = y - cy;
      const dist = Math.sqrt(dx * dx + dy * dy);

      let r = 12;
      let g = 13;
      let b = 18;
      const a = 255;

      // Subtle inner obsidian dial plate
      if (dist < radius) {
        r = 20;
        g = 22;
        b = 31;
      }

      // Outer gold compass ring
      if (Math.abs(dist - radius) < width * 0.042) {
        r = 255;
        g = 184;
        b = 0;
      } else if (dist < radius * 0.24) {
        // Bright amber core
        r = 251;
        g = 191;
        b = 36;
      } else if (
        (Math.abs(dx) < width * 0.022 && dist < radius * 0.82) ||
        (Math.abs(dy) < width * 0.022 && dist < radius * 0.82)
      ) {
        // Compass cardinal crosshairs
        r = 217;
        g = 119;
        b = 6;
      } else if (Math.abs(dist - radius * 0.62) < width * 0.012) {
        // Precision inner calibration ring
        r = 245;
        g = 158;
        b = 11;
      }

      rawData[px] = r;
      rawData[px + 1] = g;
      rawData[px + 2] = b;
      rawData[px + 3] = a;
    }
  }

  const compressedData = zlib.deflateSync(rawData, { level: 9 });
  const idatChunk = makeChunk('IDAT', compressedData);
  const iendChunk = makeChunk('IEND', Buffer.alloc(0));

  return Buffer.concat([signature, ihdrChunk, srgbChunk, idatChunk, iendChunk]);
}

function crc32(buf) {
  let crc = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    crc ^= buf[i];
    for (let j = 0; j < 8; j++) {
      crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
    }
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function makeChunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);

  const typeBuf = Buffer.from(type, 'ascii');
  const crcPayload = Buffer.concat([typeBuf, data]);
  const crcVal = crc32(crcPayload);

  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crcVal, 0);

  return Buffer.concat([len, typeBuf, data, crcBuf]);
}

fs.mkdirSync('./public', { recursive: true });

fs.writeFileSync('./public/pwa-192x192.png', createRGBA_PNG(192, 192, false));
fs.writeFileSync('./public/pwa-512x512.png', createRGBA_PNG(512, 512, false));
fs.writeFileSync('./public/pwa-maskable-512x512.png', createRGBA_PNG(512, 512, true));
fs.writeFileSync('./public/apple-touch-icon.png', createRGBA_PNG(180, 180, false));

console.log('32-bit RGBA sRGB PNG icons created successfully in ./public!');
