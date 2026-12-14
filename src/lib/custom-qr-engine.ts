import QRCode from 'qrcode';

export type QREyeStyle =
  | 'circle-star'   // Outer circular ring + 4-point diamond star (User's uploaded design!)
  | 'circle-dot'    // Outer circular ring + solid circular dot
  | 'rounded-star'  // Rounded square frame + 4-point diamond star
  | 'rounded-dot'   // Rounded square frame + solid round dot
  | 'square-square' // Sharp square frame + sharp square
  | 'double-ring'   // Concentric circular double rings
  | 'leaf-petal'    // Botanical leaf frame + petal dot
  | 'shield'        // Heraldic shield frame + diamond dot
  | 'octagon'       // Luxury octagon frame + faceted diamond
  | 'heart'         // Romantic heart frame + heart dot
  | 'pillow-dot'    // Soft pillow frame + round dot
  | 'tech-corner';  // Tech crosshair corners

export type QRDotStyle =
  | 'squares'
  | 'rounded'
  | 'dots'
  | 'classy'
  | 'diamonds';

export interface CustomQROptions {
  url: string;
  size: number;
  eyeStyle?: QREyeStyle;
  dotStyle?: QRDotStyle;
  qrColor?: string;
  eyeColor?: string;
  bgColor?: string;
  centerImage?: HTMLImageElement | null;
  centerImageRatio?: number; // default 0.26
  centerShape?: 'rounded' | 'circle' | 'diamond' | 'shield';
  showFrameBorder?: boolean;
  frameBorderColor?: string;
  frameBorderRadius?: number;
}

/**
 * Draws rounded rectangle path
 */
export function drawRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

/**
 * Draws 4-pointed diamond star (✦) — identical to user's uploaded template
 */
export function drawDiamondStar(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  color: string
) {
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(cx, cy - radius);
  ctx.quadraticCurveTo(cx, cy, cx + radius, cy);
  ctx.quadraticCurveTo(cx, cy, cx, cy + radius);
  ctx.quadraticCurveTo(cx, cy, cx - radius, cy);
  ctx.quadraticCurveTo(cx, cy, cx, cy - radius);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
  ctx.restore();
}

/**
 * Draws a single QR finder eye (7x7 module area) with chosen style
 */
export function drawSingleFinderEye(
  ctx: CanvasRenderingContext2D,
  eyeStyle: QREyeStyle,
  fx: number,
  fy: number,
  moduleSize: number,
  eyeColor: string,
  bgColor: string = '#ffffff'
) {
  const fSize = 7 * moduleSize;
  const cx = fx + fSize / 2;
  const cy = fy + fSize / 2;
  const lineWidth = 1.05 * moduleSize;

  ctx.save();

  // Clear 7x7 area to background color
  ctx.fillStyle = bgColor;
  ctx.fillRect(fx - 0.5, fy - 0.5, fSize + 1, fSize + 1);

  switch (eyeStyle) {
    case 'circle-star': {
      // 1. Outer circle ring
      const outerR = 3.35 * moduleSize;
      ctx.beginPath();
      ctx.arc(cx, cy, outerR - lineWidth / 2, 0, Math.PI * 2);
      ctx.lineWidth = lineWidth;
      ctx.strokeStyle = eyeColor;
      ctx.stroke();

      // 2. Inner 4-point diamond star (User's design!)
      const starR = 1.85 * moduleSize;
      drawDiamondStar(ctx, cx, cy, starR, eyeColor);
      break;
    }

    case 'circle-dot': {
      // Outer circle ring
      const outerR = 3.35 * moduleSize;
      ctx.beginPath();
      ctx.arc(cx, cy, outerR - lineWidth / 2, 0, Math.PI * 2);
      ctx.lineWidth = lineWidth;
      ctx.strokeStyle = eyeColor;
      ctx.stroke();

      // Inner solid circle
      ctx.beginPath();
      ctx.arc(cx, cy, 1.6 * moduleSize, 0, Math.PI * 2);
      ctx.fillStyle = eyeColor;
      ctx.fill();
      break;
    }

    case 'rounded-star': {
      // Outer rounded square
      const inset = lineWidth / 2;
      drawRoundedRectPath(ctx, fx + inset, fy + inset, fSize - lineWidth, fSize - lineWidth, 1.8 * moduleSize);
      ctx.lineWidth = lineWidth;
      ctx.strokeStyle = eyeColor;
      ctx.stroke();

      // Inner 4-point diamond star
      const starR = 1.8 * moduleSize;
      drawDiamondStar(ctx, cx, cy, starR, eyeColor);
      break;
    }

    case 'rounded-dot': {
      // Outer rounded square
      const inset = lineWidth / 2;
      drawRoundedRectPath(ctx, fx + inset, fy + inset, fSize - lineWidth, fSize - lineWidth, 1.8 * moduleSize);
      ctx.lineWidth = lineWidth;
      ctx.strokeStyle = eyeColor;
      ctx.stroke();

      // Inner rounded dot
      drawRoundedRectPath(ctx, cx - 1.5 * moduleSize, cy - 1.5 * moduleSize, 3 * moduleSize, 3 * moduleSize, 0.9 * moduleSize);
      ctx.fillStyle = eyeColor;
      ctx.fill();
      break;
    }

    case 'square-square': {
      // Classic crisp square
      const inset = lineWidth / 2;
      ctx.lineWidth = lineWidth;
      ctx.strokeStyle = eyeColor;
      ctx.strokeRect(fx + inset, fy + inset, fSize - lineWidth, fSize - lineWidth);

      // Inner crisp square
      ctx.fillStyle = eyeColor;
      ctx.fillRect(cx - 1.5 * moduleSize, cy - 1.5 * moduleSize, 3 * moduleSize, 3 * moduleSize);
      break;
    }

    case 'double-ring': {
      // Outer ring
      ctx.beginPath();
      ctx.arc(cx, cy, 3.35 * moduleSize - lineWidth / 2, 0, Math.PI * 2);
      ctx.lineWidth = 0.85 * moduleSize;
      ctx.strokeStyle = eyeColor;
      ctx.stroke();

      // Middle ring
      ctx.beginPath();
      ctx.arc(cx, cy, 2.0 * moduleSize - lineWidth / 2, 0, Math.PI * 2);
      ctx.lineWidth = 0.7 * moduleSize;
      ctx.strokeStyle = eyeColor;
      ctx.stroke();

      // Inner solid dot
      ctx.beginPath();
      ctx.arc(cx, cy, 0.9 * moduleSize, 0, Math.PI * 2);
      ctx.fillStyle = eyeColor;
      ctx.fill();
      break;
    }

    case 'leaf-petal': {
      // Botanical leaf (top-left & bottom-right curved, other two sharp)
      const inset = lineWidth / 2;
      const x = fx + inset;
      const y = fy + inset;
      const w = fSize - lineWidth;
      const h = fSize - lineWidth;
      const leafR = 3.2 * moduleSize;

      ctx.beginPath();
      ctx.moveTo(x + leafR, y);
      ctx.lineTo(x + w, y);
      ctx.lineTo(x + w, y + h - leafR);
      ctx.quadraticCurveTo(x + w, y + h, x + w - leafR, y + h);
      ctx.lineTo(x, y + h);
      ctx.lineTo(x, y + leafR);
      ctx.quadraticCurveTo(x, y, x + leafR, y);
      ctx.closePath();
      ctx.lineWidth = lineWidth;
      ctx.strokeStyle = eyeColor;
      ctx.stroke();

      // Inner mini leaf
      const iw = 3 * moduleSize;
      const ih = 3 * moduleSize;
      const ix = cx - iw / 2;
      const iy = cy - ih / 2;
      const ir = 1.4 * moduleSize;

      ctx.beginPath();
      ctx.moveTo(ix + ir, iy);
      ctx.lineTo(ix + iw, iy);
      ctx.lineTo(ix + iw, iy + ih - ir);
      ctx.quadraticCurveTo(ix + iw, iy + ih, ix + iw - ir, iy + ih);
      ctx.lineTo(ix, iy + ih);
      ctx.lineTo(ix, iy + ir);
      ctx.quadraticCurveTo(ix, iy, ix + ir, iy);
      ctx.closePath();
      ctx.fillStyle = eyeColor;
      ctx.fill();
      break;
    }

    case 'shield': {
      // Heraldic shield outer
      const inset = lineWidth / 2;
      const x = fx + inset;
      const y = fy + inset;
      const w = fSize - lineWidth;
      const h = fSize - lineWidth;

      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + w, y);
      ctx.lineTo(x + w, y + h * 0.6);
      ctx.quadraticCurveTo(x + w, y + h, cx, y + h);
      ctx.quadraticCurveTo(x, y + h, x, y + h * 0.6);
      ctx.closePath();
      ctx.lineWidth = lineWidth;
      ctx.strokeStyle = eyeColor;
      ctx.stroke();

      // Inner shield
      const sw = 3 * moduleSize;
      const sh = 3.2 * moduleSize;
      const sx = cx - sw / 2;
      const sy = cy - sh / 2;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx + sw, sy);
      ctx.lineTo(sx + sw, sy + sh * 0.6);
      ctx.quadraticCurveTo(sx + sw, sy + sh, cx, sy + sh);
      ctx.quadraticCurveTo(sx, sy + sh, sx, sy + sh * 0.6);
      ctx.closePath();
      ctx.fillStyle = eyeColor;
      ctx.fill();
      break;
    }

    case 'octagon': {
      // Luxury diamond-cut 8-sided octagon
      const cut = 2.0 * moduleSize;
      const inset = lineWidth / 2;
      const x1 = fx + inset;
      const y1 = fy + inset;
      const x2 = fx + fSize - inset;
      const y2 = fy + fSize - inset;

      ctx.beginPath();
      ctx.moveTo(x1 + cut, y1);
      ctx.lineTo(x2 - cut, y1);
      ctx.lineTo(x2, y1 + cut);
      ctx.lineTo(x2, y2 - cut);
      ctx.lineTo(x2 - cut, y2);
      ctx.lineTo(x1 + cut, y2);
      ctx.lineTo(x1, y2 - cut);
      ctx.lineTo(x1, y1 + cut);
      ctx.closePath();
      ctx.lineWidth = lineWidth;
      ctx.strokeStyle = eyeColor;
      ctx.stroke();

      // Inner 8-sided filled octagon
      const iCut = 0.9 * moduleSize;
      const ir = 1.5 * moduleSize;
      ctx.beginPath();
      ctx.moveTo(cx - ir + iCut, cy - ir);
      ctx.lineTo(cx + ir - iCut, cy - ir);
      ctx.lineTo(cx + ir, cy - ir + iCut);
      ctx.lineTo(cx + ir, cy + ir - iCut);
      ctx.lineTo(cx + ir - iCut, cy + ir);
      ctx.lineTo(cx - ir + iCut, cy + ir);
      ctx.lineTo(cx - ir, cy + ir - iCut);
      ctx.lineTo(cx - ir, cy - ir + iCut);
      ctx.closePath();
      ctx.fillStyle = eyeColor;
      ctx.fill();
      break;
    }

    case 'heart': {
      // Romantic outer rounded frame
      const inset = lineWidth / 2;
      drawRoundedRectPath(ctx, fx + inset, fy + inset, fSize - lineWidth, fSize - lineWidth, 1.8 * moduleSize);
      ctx.lineWidth = lineWidth;
      ctx.strokeStyle = eyeColor;
      ctx.stroke();

      // Inner heart shape
      const hr = 1.35 * moduleSize;
      ctx.beginPath();
      ctx.moveTo(cx, cy + hr * 1.1);
      ctx.bezierCurveTo(cx - hr * 1.4, cy + hr * 0.2, cx - hr * 1.4, cy - hr * 1.1, cx, cy - hr * 0.4);
      ctx.bezierCurveTo(cx + hr * 1.4, cy - hr * 1.1, cx + hr * 1.4, cy + hr * 0.2, cx, cy + hr * 1.1);
      ctx.closePath();
      ctx.fillStyle = eyeColor;
      ctx.fill();
      break;
    }

    case 'pillow-dot': {
      // Extra-rounded pillow frame
      const inset = lineWidth / 2;
      drawRoundedRectPath(ctx, fx + inset, fy + inset, fSize - lineWidth, fSize - lineWidth, 2.5 * moduleSize);
      ctx.lineWidth = lineWidth;
      ctx.strokeStyle = eyeColor;
      ctx.stroke();

      // Inner solid circle dot
      ctx.beginPath();
      ctx.arc(cx, cy, 1.55 * moduleSize, 0, Math.PI * 2);
      ctx.fillStyle = eyeColor;
      ctx.fill();
      break;
    }

    case 'tech-corner':
    default: {
      // Tech crosshair frame
      const inset = lineWidth / 2;
      ctx.lineWidth = lineWidth;
      ctx.strokeStyle = eyeColor;
      ctx.strokeRect(fx + inset, fy + inset, fSize - lineWidth, fSize - lineWidth);

      // Corner cross ticks
      ctx.beginPath();
      ctx.moveTo(cx - 2.2 * moduleSize, cy);
      ctx.lineTo(cx + 2.2 * moduleSize, cy);
      ctx.moveTo(cx, cy - 2.2 * moduleSize);
      ctx.lineTo(cx, cy + 2.2 * moduleSize);
      ctx.lineWidth = 0.6 * moduleSize;
      ctx.stroke();

      // Inner square
      ctx.fillStyle = eyeColor;
      ctx.fillRect(cx - 1.2 * moduleSize, cy - 1.2 * moduleSize, 2.4 * moduleSize, 2.4 * moduleSize);
      break;
    }
  }

  ctx.restore();
}

/**
 * Draws a single QR module according to chosen dot style
 */
export function drawSingleQRModule(
  ctx: CanvasRenderingContext2D,
  dotStyle: QRDotStyle,
  x: number,
  y: number,
  moduleSize: number,
  color: string
) {
  ctx.fillStyle = color;

  switch (dotStyle) {
    case 'rounded': {
      const r = moduleSize * 0.35;
      drawRoundedRectPath(ctx, x, y, moduleSize, moduleSize, r);
      ctx.fill();
      break;
    }

    case 'dots': {
      ctx.beginPath();
      ctx.arc(x + moduleSize / 2, y + moduleSize / 2, moduleSize * 0.46, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'classy': {
      // Diagonal rounded corners
      const r = moduleSize * 0.45;
      ctx.beginPath();
      ctx.moveTo(x + r, y);
      ctx.lineTo(x + moduleSize, y);
      ctx.lineTo(x + moduleSize, y + moduleSize - r);
      ctx.quadraticCurveTo(x + moduleSize, y + moduleSize, x + moduleSize - r, y + moduleSize);
      ctx.lineTo(x, y + moduleSize);
      ctx.lineTo(x, y + r);
      ctx.quadraticCurveTo(x, y, x + r, y);
      ctx.closePath();
      ctx.fill();
      break;
    }

    case 'diamonds': {
      const cx = x + moduleSize / 2;
      const cy = y + moduleSize / 2;
      const d = moduleSize * 0.48;
      ctx.beginPath();
      ctx.moveTo(cx, cy - d);
      ctx.lineTo(cx + d, cy);
      ctx.lineTo(cx, cy + d);
      ctx.lineTo(cx - d, cy);
      ctx.closePath();
      ctx.fill();
      break;
    }

    case 'squares':
    default: {
      ctx.fillRect(x, y, moduleSize, moduleSize);
      break;
    }
  }
}

/**
 * Renders the complete, high-resolution QR code onto the canvas context
 * with 100% vector accuracy, custom eyes, custom modules, and embedded center photo/logo.
 */
export function renderCustomQRToContext(
  ctx: CanvasRenderingContext2D,
  targetX: number,
  targetY: number,
  targetSize: number,
  options: CustomQROptions
) {
  const {
    url,
    eyeStyle = 'circle-star',
    dotStyle = 'squares',
    qrColor = '#0f172a',
    eyeColor = qrColor,
    bgColor = '#ffffff',
    centerImage = null,
    centerImageRatio = 0.25,
    centerShape = 'rounded',
    showFrameBorder = true,
    frameBorderColor = 'rgba(0,0,0,0.12)',
    frameBorderRadius = 40,
  } = options;

  // 1. Generate QR Code Matrix with Level H (30% error correction)
  const qr = QRCode.create(url || 'https://e.whizpoint.app', { errorCorrectionLevel: 'H' });
  const numModules = qr.modules.size;
  const margin = 2; // module padding
  const totalCells = numModules + margin * 2;
  const moduleSize = targetSize / totalCells;

  // 2. Draw outer container card & background
  ctx.save();
  if (showFrameBorder) {
    drawRoundedRectPath(ctx, targetX, targetY, targetSize, targetSize, frameBorderRadius);
    ctx.fillStyle = bgColor;
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = frameBorderColor;
    ctx.stroke();
  } else {
    ctx.fillStyle = bgColor;
    ctx.fillRect(targetX, targetY, targetSize, targetSize);
  }
  ctx.restore();

  // 3. Compute Center Box dimensions to safely clear modules under the center photo
  const hasCenter = Boolean(centerImage);
  let centerRMin = -1;
  let centerRMax = -1;
  let centerCMin = -1;
  let centerCMax = -1;

  if (hasCenter) {
    const centerModules = Math.max(7, Math.round(numModules * centerImageRatio));
    const mid = Math.floor(numModules / 2);
    const half = Math.floor(centerModules / 2);
    centerRMin = mid - half;
    centerRMax = mid + half;
    centerCMin = mid - half;
    centerCMax = mid + half;
  }

  // 4. Draw All Regular QR Modules
  for (let r = 0; r < numModules; r++) {
    for (let c = 0; c < numModules; c++) {
      // Skip finder patterns (7x7) and 1-module separators (8x8)
      const isTopLeftFinder = r < 8 && c < 8;
      const isTopRightFinder = r < 8 && c >= numModules - 8;
      const isBottomLeftFinder = r >= numModules - 8 && c < 8;

      if (isTopLeftFinder || isTopRightFinder || isBottomLeftFinder) {
        continue;
      }

      // Skip center image box
      if (hasCenter && r >= centerRMin && r <= centerRMax && c >= centerCMin && c <= centerCMax) {
        continue;
      }

      // If module is dark, draw it!
      if (qr.modules.get(r, c)) {
        const mx = targetX + (c + margin) * moduleSize;
        const my = targetY + (r + margin) * moduleSize;
        drawSingleQRModule(ctx, dotStyle, mx, my, moduleSize, qrColor);
      }
    }
  }

  // 5. Draw the 3 Custom Finder Eyes
  // Top-Left Finder
  const tlX = targetX + margin * moduleSize;
  const tlY = targetY + margin * moduleSize;
  drawSingleFinderEye(ctx, eyeStyle, tlX, tlY, moduleSize, eyeColor, bgColor);

  // Top-Right Finder
  const trX = targetX + (numModules - 7 + margin) * moduleSize;
  const trY = targetY + margin * moduleSize;
  drawSingleFinderEye(ctx, eyeStyle, trX, trY, moduleSize, eyeColor, bgColor);

  // Bottom-Left Finder
  const blX = targetX + margin * moduleSize;
  const blY = targetY + (numModules - 7 + margin) * moduleSize;
  drawSingleFinderEye(ctx, eyeStyle, blX, blY, moduleSize, eyeColor, bgColor);

  // 6. Draw Center Photo / Logo Badge if provided
  if (hasCenter && centerImage) {
    const centerSize = targetSize * centerImageRatio;
    const cx = targetX + (targetSize - centerSize) / 2;
    const cy = targetY + (targetSize - centerSize) / 2;
    const radius = centerShape === 'circle' ? centerSize / 2 : centerSize * 0.22;

    ctx.save();

    // Subtle drop shadow behind center badge
    ctx.shadowColor = 'rgba(0, 0, 0, 0.22)';
    ctx.shadowBlur = 30;
    ctx.shadowOffsetY = 12;

    // Draw backing card (solid white for maximum contrast & scannability)
    ctx.beginPath();
    if (centerShape === 'circle') {
      ctx.arc(cx + centerSize / 2, cy + centerSize / 2, radius, 0, Math.PI * 2);
    } else {
      drawRoundedRectPath(ctx, cx, cy, centerSize, centerSize, radius);
    }
    ctx.fillStyle = '#ffffff';
    ctx.fill();

    // Border around center badge
    ctx.shadowColor = 'transparent';
    ctx.lineWidth = 6;
    ctx.strokeStyle = eyeColor || qrColor || '#0f172a';
    ctx.stroke();

    // Clip image inside center badge with padding
    ctx.clip();
    const padding = Math.round(centerSize * 0.06);
    ctx.drawImage(
      centerImage,
      cx + padding,
      cy + padding,
      centerSize - padding * 2,
      centerSize - padding * 2
    );

    ctx.restore();
  }
}

/**
 * Creates a standalone high-resolution HTMLCanvasElement for the QR code
 */
export function generateCustomQRCanvas(
  targetSize: number,
  options: CustomQROptions
): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = targetSize;
  canvas.height = targetSize;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Could not get canvas context');

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  renderCustomQRToContext(ctx, 0, 0, targetSize, options);
  return canvas;
}
