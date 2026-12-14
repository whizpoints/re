import { jsPDF } from 'jspdf';
import { A4Template, FontChoice } from './templates/a4-templates';
import {
  QREyeStyle,
  QRDotStyle,
  renderCustomQRToContext,
  generateCustomQRCanvas,
  drawRoundedRectPath,
  drawDiamondStar,
} from './custom-qr-engine';

export interface A4PosterData {
  documentTitle: string;
  slug: string;
  url: string;
  template: A4Template;
  // Custom texts
  customTitle?: string;
  customSubtitle?: string;
  badgeText?: string;
  // Person / Subject & Dates
  personName?: string;
  sunriseDate?: string;
  sunsetDate?: string;
  dateFormat?: 'two-lines' | 'single-line';
  // Notice / Warning (Mandatory prominent red notice)
  noticeText?: string;
  noticeColor?: string;
  showNotice?: boolean;
  // Bottom Scripture / Note
  bottomNote?: string;
  showBottomNote?: boolean;
  // Sizing & Positioning Controls
  titleFontSize?: number; // 80 - 140 (default 118)
  qrSize?: number;        // 1400 - 2200 (default 2100!)
  qrCardOffsetY?: number; // -150 to +150 (default 0)
  photoSize?: number;     // 240 - 650 (default 460)
  showBadge?: boolean;
  showSunriseSunset?: boolean;
  // Photo & Center Logo
  photoUrl?: string | null;
  photoShape?: 'rounded' | 'circle' | 'arch' | 'none';
  showPhotoInQR?: boolean;
  centerLogoUrl?: string | null;
  qrLogoSize?: number; // 0.18 - 0.32 (default 0.26)
  centerPhotoShape?: 'rounded' | 'circle' | 'diamond' | 'shield';
  // Custom QR Styling
  qrEyeStyle?: QREyeStyle;
  qrDotStyle?: QRDotStyle;
  customQrColor?: string;
  customEyeColor?: string;
  // Typography
  fontFamily?: FontChoice;
  // Name Banner Styling
  bannerBg?: string;
  bannerBorder?: string;
  bannerTextColor?: string;
  bannerStyle?: 'pill' | 'slab-shadow' | 'bordered' | 'minimal';
  // Custom Background
  customBgUrl?: string | null;
  customBgOpacity?: number; // 0.1 to 1.0 (default 0.6)
  // Hosting notice (mandated for non-pro)
  showHostingNotice?: boolean;
  isProUser?: boolean;
  // Pre-rendered canvas / data URL fallback (optional)
  qrDataUrl?: string;
}

// 300 DPI A4 Dimensions (210mm x 297mm @ 300 DPI)
export const A4_WIDTH = 2480;
export const A4_HEIGHT = 3508;

/**
 * Ensures Google Fonts are 100% loaded and parsed before rasterizing onto canvas.
 * Prevents canvas from falling back to generic system Arial / Times.
 */
export async function ensureFontsLoaded(): Promise<void> {
  if (typeof document !== 'undefined' && document.fonts) {
    try {
      await document.fonts.ready;
      await Promise.allSettled([
        document.fonts.load('900 110px "Fredericka the Great"'),
        document.fonts.load('900 110px "Cinzel Decorative"'),
        document.fonts.load('900 110px "Rye"'),
        document.fonts.load('900 110px "Abril Fatface"'),
        document.fonts.load('900 110px "Alfa Slab One"'),
        document.fonts.load('900 110px "Roboto Slab"'),
        document.fonts.load('900 110px "Cinzel"'),
        document.fonts.load('900 110px "Playfair Display"'),
        document.fonts.load('900 110px "Cormorant Garamond"'),
        document.fonts.load('900 110px "Montserrat"'),
      ]);
    } catch (e) {
      console.warn('Font preload warning:', e);
    }
  }
}

/**
 * Loads an image with CORS handling and graceful error recovery
 */
export function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    if (!src) {
      reject(new Error('Empty image src'));
      return;
    }
    const img = new Image();
    if (!src.startsWith('data:')) {
      img.crossOrigin = 'anonymous';
    }
    img.onload = () => resolve(img);
    img.onerror = (e) => reject(e);
    img.src = src;
  });
}

/**
 * Returns distinct canvas font string based on font choice and size
 */
export function getCanvasFont(fontChoice: FontChoice, size: number, weight: string = '900'): string {
  switch (fontChoice) {
    case 'tribal-ornate':
      // Fredericka the Great: Bespoke decorative patterned glyphs matching user's Image 1!
      return `${weight} ${size}px "Fredericka the Great", "Cinzel Decorative", serif`;
    case 'western-slab':
      // Rye: Distinctive decorative Western slab display
      return `${weight} ${size}px "Rye", "Roboto Slab", serif`;
    case 'cinzel-ornate':
      // Cinzel Decorative: Regal Roman with ornate capital flourishes
      return `${weight} ${size}px "Cinzel Decorative", "Cinzel", serif`;
    case 'abril-fatface':
      // Abril Fatface: Ultra-luxury editorial curves
      return `${weight} ${size}px "Abril Fatface", "Playfair Display", serif`;
    case 'alfa-slab':
      // Alfa Slab One: Massive punchy modern slab
      return `${weight} ${size}px "Alfa Slab One", "Roboto Slab", serif`;
    case 'serif-slab':
      // Roboto Slab: User's name banner slab serif
      return `${weight} ${size}px "Roboto Slab", "Rockwell", Georgia, serif`;
    case 'serif-display':
      // Cinzel & Playfair: Classical Roman prestige
      return `${weight} ${size}px "Cinzel", "Playfair Display", Georgia, serif`;
    case 'garamond':
      // Cormorant Garamond: Traditional cathedral serif
      return `${weight} ${size}px "Cormorant Garamond", Georgia, serif`;
    case 'sans-black':
      // Montserrat: Heavy geometric black sans
      return `${weight} ${size}px "Montserrat", -apple-system, sans-serif`;
    case 'sans-clean':
      return `${weight} ${size}px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`;
    case 'mono':
      return `${weight} ${size}px "SF Mono", Consolas, monospace`;
    default:
      return `${weight} ${size}px "Fredericka the Great", "Roboto Slab", serif`;
  }
}

/**
 * Draws celestial radiant sunburst rays behind the QR code (divine halo effect)
 */
function drawCelestialSunburst(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  color: string = '#d97706',
  alpha: number = 0.08
) {
  ctx.save();
  ctx.translate(cx, cy);
  const rays = 28;
  const angleStep = (Math.PI * 2) / rays;

  ctx.fillStyle = color;
  ctx.globalAlpha = alpha;

  for (let i = 0; i < rays; i++) {
    ctx.beginPath();
    ctx.moveTo(0, 0);
    const a1 = i * angleStep;
    const a2 = a1 + angleStep * 0.42;
    ctx.lineTo(Math.cos(a1) * radius, Math.sin(a1) * radius);
    ctx.lineTo(Math.cos(a2) * radius, Math.sin(a2) * radius);
    ctx.closePath();
    ctx.fill();
  }

  // Soft glowing radial wash over the rays
  const radial = ctx.createRadialGradient(0, 0, 100, 0, 0, radius);
  radial.addColorStop(0, 'rgba(255, 255, 255, 0.4)');
  radial.addColorStop(0.5, 'rgba(254, 243, 199, 0.15)');
  radial.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = radial;
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

/**
 * Draws ornate corner filigree rosettes in all 4 corners of the outer frame
 */
function drawCornerFiligree(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  accentColor: string
) {
  const corners = [
    { cx: x + 42, cy: y + 42 },
    { cx: x + w - 42, cy: y + 42 },
    { cx: x + 42, cy: y + h - 42 },
    { cx: x + w - 42, cy: y + h - 42 },
  ];

  ctx.save();
  for (const c of corners) {
    // 4-point gold star rosette
    drawDiamondStar(ctx, c.cx, c.cy, 22, accentColor);

    // Surrounding fine ring
    ctx.beginPath();
    ctx.arc(c.cx, c.cy, 30, 0, Math.PI * 2);
    ctx.lineWidth = 2;
    ctx.strokeStyle = accentColor;
    ctx.globalAlpha = 0.55;
    ctx.stroke();

    // 4 small accent dots
    ctx.globalAlpha = 0.85;
    ctx.fillStyle = accentColor;
    const d = 36;
    ctx.beginPath();
    ctx.arc(c.cx, c.cy - d, 3, 0, Math.PI * 2);
    ctx.arc(c.cx + d, c.cy, 3, 0, Math.PI * 2);
    ctx.arc(c.cx, c.cy + d, 3, 0, Math.PI * 2);
    ctx.arc(c.cx - d, c.cy, 3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/**
 * Draws typographic section flourish divider: ✦ ─────────── ❖ ─────────── ✦
 */
function drawSectionFlourish(
  ctx: CanvasRenderingContext2D,
  y: number,
  width: number,
  color: string
) {
  ctx.save();
  const halfW = width / 2;
  const startX = (A4_WIDTH - width) / 2;
  const midX = A4_WIDTH / 2;

  // Center diamond motif
  drawDiamondStar(ctx, midX, y, 16, color);

  // Left and right thin accent lines
  ctx.strokeStyle = color;
  ctx.lineWidth = 2.5;
  ctx.globalAlpha = 0.45;

  ctx.beginPath();
  ctx.moveTo(startX, y);
  ctx.lineTo(midX - 35, y);
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(midX + 35, y);
  ctx.lineTo(startX + width, y);
  ctx.stroke();

  // End stars
  ctx.globalAlpha = 0.75;
  drawDiamondStar(ctx, startX, y, 10, color);
  drawDiamondStar(ctx, startX + width, y, 10, color);

  ctx.restore();
}

/**
 * Renders the entire A4 poster onto a 2480x3508 canvas at 300 DPI.
 * Beautiful, luxurious background design with zero wasted dead space.
 */
export async function renderA4PosterToCanvas(data: A4PosterData): Promise<HTMLCanvasElement> {
  // Ensure web fonts are completely ready before canvas renders
  await ensureFontsLoaded();

  const canvas = document.createElement('canvas');
  canvas.width = A4_WIDTH;
  canvas.height = A4_HEIGHT;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Could not get 2D canvas context');

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  const { template } = data;
  const fontChoice: FontChoice = data.fontFamily || template.fontFamily || 'tribal-ornate';

  // 1. Draw Rich Multi-Stop Background Gradient
  drawRichBackground(ctx, template.bgGradient, template.bgTheme);

  // 2. Draw Custom Background Image with Opacity (if uploaded)
  if (data.customBgUrl) {
    try {
      const customImg = await loadImage(data.customBgUrl);
      ctx.save();
      ctx.globalAlpha = typeof data.customBgOpacity === 'number' ? data.customBgOpacity : 0.6;
      ctx.drawImage(customImg, 0, 0, A4_WIDTH, A4_HEIGHT);
      ctx.restore();
    } catch (e) {
      console.warn('Failed to draw custom background image:', e);
    }
  }

  // 3. FULL-BLEED LUXURY CARD CONTAINER (Leaves NO large empty margins!)
  // Inset: 36px from all sides. Card Width = 2408px, Card Height = 3436px!
  const cardInset = 36;
  const cardW = A4_WIDTH - cardInset * 2;
  const cardH = A4_HEIGHT - cardInset * 2;
  const cardBorderColor = template.cardBorder || '#1e3a8a';
  const accentColor = template.accentColor || template.cardInnerBorder || '#d97706';

  ctx.save();
  // Outer Card Fill & Primary Border
  drawRoundedRectPath(ctx, cardInset, cardInset, cardW, cardH, 44);
  ctx.fillStyle = template.cardBg || '#ffffff';
  ctx.fill();
  ctx.lineWidth = 8;
  ctx.strokeStyle = cardBorderColor;
  ctx.stroke();

  // Inner Decorative Hairline Border (14px inside primary border)
  const innerInset = cardInset + 14;
  const innerW = cardW - 28;
  const innerH = cardH - 28;
  drawRoundedRectPath(ctx, innerInset, innerInset, innerW, innerH, 36);
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = template.cardInnerBorder || accentColor;
  ctx.globalAlpha = 0.55;
  ctx.stroke();
  ctx.restore();

  // Draw Ornate Corner Filigree Rosettes in the 4 corners
  drawCornerFiligree(ctx, innerInset, innerInset, innerW, innerH, accentColor);

  // 4. CELESTIAL BACKGROUND ACCENTS
  // If template is sunburst-gold or dawn or memorial: draw radiant sunburst behind the QR code
  const isRadiantTheme =
    template.bgTheme === 'sunburst-gold' ||
    template.bgTheme === 'sunset-radiant' ||
    template.motifType === 'sunrise' ||
    template.category === 'memorial';

  if (isRadiantTheme) {
    drawCelestialSunburst(ctx, A4_WIDTH / 2, 1400, 1300, accentColor, 0.08);
  }

  // 5. Section: TOP TITLE ("SCAN ME FOR EULOGY")
  // Towering, bold, expressive typography filling the top width!
  const titleY = 115;
  const titleSize = data.titleFontSize || 118;
  const mainTitle = (data.customTitle || template.defaultTitle || 'SCAN ME FOR EULOGY').toUpperCase();

  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.fillStyle = template.titleColor || '#1e3a8a';
  ctx.font = getCanvasFont(fontChoice, titleSize, '900');

  // Letter spacing for distinct display presence
  wrapText(ctx, mainTitle, A4_WIDTH / 2, titleY, cardW - 120, titleSize * 1.25);
  ctx.restore();

  // 6. Section: GIGANTIC HERO QR CODE
  // Takes up ~90% of the entire card width (2180px!). Towering presence!
  const chosenQrSize = Math.max(1400, Math.min(2250, data.qrSize || 2100));
  const qrFrameSize = chosenQrSize + 60; // 30px internal frame margin
  const qrFrameX = (A4_WIDTH - qrFrameSize) / 2;
  
  // Y Position: Starts below the title with smooth offset adjustment
  const baseQrY = 275;
  const qrFrameY = Math.max(220, baseQrY + (data.qrCardOffsetY || 0));

  // Determine Center Image for QR code:
  // Embedded photo of subject (John Njenga Komu) or logo in QR center
  let centerImageObj: HTMLImageElement | null = null;
  const candidateCenterImg = data.showPhotoInQR !== false
    ? (data.photoUrl || data.centerLogoUrl || null)
    : (data.centerLogoUrl || null);

  if (candidateCenterImg) {
    try {
      centerImageObj = await loadImage(candidateCenterImg);
    } catch (e) {
      console.warn('Could not load center QR image, continuing without center photo:', e);
    }
  }

  // Draw the QR Code directly to context using our custom vector QR engine
  const eyeStyle = data.qrEyeStyle || template.qrEyeStyle || 'circle-star';
  const dotStyle = data.qrDotStyle || template.qrDotStyle || 'squares';
  const qrColor = data.customQrColor || template.qrColor || '#1e293b';
  const eyeColor = data.customEyeColor || template.qrEyeColor || qrColor;
  const qrBorderColor = template.qrBorderColor || template.cardBorder || 'rgba(0,0,0,0.14)';

  renderCustomQRToContext(ctx, qrFrameX, qrFrameY, qrFrameSize, {
    url: data.url,
    size: qrFrameSize,
    eyeStyle,
    dotStyle,
    qrColor,
    eyeColor,
    bgColor: '#ffffff',
    centerImage: centerImageObj,
    centerImageRatio: data.qrLogoSize || 0.26,
    centerShape: data.centerPhotoShape || 'rounded',
    showFrameBorder: true,
    frameBorderColor: qrBorderColor,
    frameBorderRadius: 40,
  });

  // 7. SECTION DIVIDER FLOURISH
  const flourishY = qrFrameY + qrFrameSize + 30;
  drawSectionFlourish(ctx, flourishY, qrFrameSize * 0.95, accentColor);

  // 8. Section: PROMINENT NAME BANNER PILL ("JOHN NJENGA KOMU")
  // Full-width luxury pill matching QR frame width, bold and prominent!
  const bannerY = flourishY + 28;
  const bannerH = 175;
  const bannerW = qrFrameSize;
  const bannerX = (A4_WIDTH - bannerW) / 2;

  const rawPersonName = data.personName || template.defaultPersonName || data.documentTitle || 'JOHN NJENGA KOMU';
  const personName = rawPersonName.trim().toUpperCase();

  ctx.save();
  // Drop shadow behind name pill
  ctx.shadowColor = 'rgba(0, 0, 0, 0.18)';
  ctx.shadowBlur = 28;
  ctx.shadowOffsetY = 12;

  // Banner background pill
  drawRoundedRectPath(ctx, bannerX, bannerY, bannerW, bannerH, 36);
  ctx.fillStyle = data.bannerBg || template.bannerBg || '#cbd5e1';
  ctx.fill();

  // Banner border stroke
  ctx.shadowColor = 'transparent';
  ctx.lineWidth = 4.5;
  ctx.strokeStyle = data.bannerBorder || template.bannerBorder || '#64748b';
  ctx.stroke();

  // Name inside banner
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = data.bannerTextColor || template.bannerTextColor || template.titleColor || '#1e3a8a';
  // Use authoritative slab font for name
  ctx.font = getCanvasFont('alfa-slab', 106, '900');
  ctx.fillText(personName, A4_WIDTH / 2, bannerY + bannerH / 2 + 4);
  ctx.restore();

  // 9. Section: SUNRISE & SUNSET DATES / EVENT METADATA
  // Formatted in two prominent aligned lines (or single line if configured)
  const shouldShowDates = data.showSunriseSunset !== false;
  let nextSectionY = bannerY + bannerH + 40;

  if (shouldShowDates) {
    const isMemorial = template.category === 'memorial';
    const sunriseVal = data.sunriseDate || template.defaultSunrise || (isMemorial ? '1958' : 'Saturday, 18 July 2026');
    const sunsetVal = data.sunsetDate || template.defaultSunset || (isMemorial ? '16/06/2026' : 'Safari Park Hotel & Casino');

    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillStyle = template.textColor || '#1e293b';

    if (data.dateFormat === 'single-line') {
      ctx.font = getCanvasFont('serif-slab', 76, 'bold');
      const label1 = isMemorial ? 'SUNRISE:' : 'DATE:';
      const label2 = isMemorial ? 'SUNSET:' : 'VENUE:';
      ctx.fillText(`${label1} ${sunriseVal}   •   ${label2} ${sunsetVal}`, A4_WIDTH / 2, nextSectionY);
      nextSectionY += 95;
    } else {
      // TWO CLEAN PROMINENT LINES WITH COLON ALIGNMENT (User's Exact Design!)
      ctx.font = getCanvasFont('serif-slab', 84, 'bold');
      const label1 = isMemorial ? 'Sunrise : ' : 'Date : ';
      const label2 = isMemorial ? 'Sunset  : ' : 'Venue : ';
      ctx.fillText(`${label1} ${sunriseVal}`, A4_WIDTH / 2, nextSectionY);
      nextSectionY += 94;
      ctx.fillText(`${label2} ${sunsetVal}`, A4_WIDTH / 2, nextSectionY);
      nextSectionY += 105;
    }
    ctx.restore();
  }

  // 10. Section: PROMINENT SCAN NOTICE ("INTERNET CONNECTION REQUIRED!!")
  // Bold vibrant red alert font filling the width as in user's design!
  if (data.showNotice !== false) {
    const noticeText = (data.noticeText || template.defaultNotice || 'INTERNET CONNECTION REQUIRED!!').toUpperCase();
    const noticeColor = data.noticeColor || template.noticeColor || '#dc2626';

    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillStyle = noticeColor;
    ctx.font = 'bold 78px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
    ctx.fillText(noticeText, A4_WIDTH / 2, nextSectionY);
    nextSectionY += 95;
    ctx.restore();
  }

  // 11. Optional Scripture / Quote / Bottom Note
  const noteText = data.bottomNote || template.defaultBottomNote;
  if (data.showBottomNote !== false && noteText && noteText.trim()) {
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillStyle = template.subtitleColor || '#64748b';
    ctx.font = 'italic 50px "Playfair Display", Georgia, serif';
    wrapText(ctx, noteText, A4_WIDTH / 2, nextSectionY, cardW - 180, 68);
    ctx.restore();
  }

  // 12. Official Whizpoint Archival & Publication Verification Footer
  const isNoticeMandatory = !data.isProUser;
  if (isNoticeMandatory || data.showHostingNotice !== false) {
    drawOfficialFooter(ctx, data.slug, accentColor);
  }

  return canvas;
}

/**
 * Draws rich multi-stop background gradient matching chosen theme
 */
function drawRichBackground(
  ctx: CanvasRenderingContext2D,
  bgGradient: string,
  theme?: string
) {
  // If gradient already provided, draw radial/linear sweep
  const grad = ctx.createLinearGradient(0, 0, 0, A4_HEIGHT);
  if (theme === 'midnight-gold') {
    grad.addColorStop(0, '#090d16');
    grad.addColorStop(0.4, '#1e1b4b');
    grad.addColorStop(1, '#050811');
  } else if (theme === 'botanical-sage') {
    grad.addColorStop(0, '#f0fdf4');
    grad.addColorStop(0.4, '#dcfce7');
    grad.addColorStop(1, '#ecfdf5');
  } else if (theme === 'sunset-radiant') {
    grad.addColorStop(0, '#fff7ed');
    grad.addColorStop(0.35, '#ffedd5');
    grad.addColorStop(0.7, '#fed7aa');
    grad.addColorStop(1, '#fbcfe8');
  } else if (theme === 'emerald-luxe') {
    grad.addColorStop(0, '#064e3b');
    grad.addColorStop(0.5, '#022c22');
    grad.addColorStop(1, '#052e16');
  } else if (theme === 'burgundy-velvet') {
    grad.addColorStop(0, '#fff1f2');
    grad.addColorStop(0.4, '#ffe4e6');
    grad.addColorStop(1, '#fdf2f8');
  } else if (theme === 'ocean-deep') {
    grad.addColorStop(0, '#ecfeff');
    grad.addColorStop(0.4, '#cffafe');
    grad.addColorStop(1, '#eff6ff');
  } else if (theme === 'onyx-platinum') {
    grad.addColorStop(0, '#27272a');
    grad.addColorStop(0.5, '#18181b');
    grad.addColorStop(1, '#09090b');
  } else {
    // Default Sunburst Gold / Heavenly Dawn
    grad.addColorStop(0, '#fffbeb');
    grad.addColorStop(0.25, '#fef3c7');
    grad.addColorStop(0.65, '#eff6ff');
    grad.addColorStop(1, '#dbeafe');
  }

  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, A4_WIDTH, A4_HEIGHT);
}

/**
 * Draws Whizpoint official verified publication footer
 */
function drawOfficialFooter(
  ctx: CanvasRenderingContext2D,
  slug: string,
  accentColor: string = '#ca8a04'
) {
  ctx.save();
  const noticeY = A4_HEIGHT - 110;

  // Thin subtle divider line with centered star
  ctx.beginPath();
  ctx.moveTo(350, noticeY - 30);
  ctx.lineTo(A4_WIDTH / 2 - 25, noticeY - 30);
  ctx.moveTo(A4_WIDTH / 2 + 25, noticeY - 30);
  ctx.lineTo(A4_WIDTH - 350, noticeY - 30);
  ctx.strokeStyle = 'rgba(100, 116, 139, 0.32)';
  ctx.lineWidth = 2;
  ctx.stroke();

  drawDiamondStar(ctx, A4_WIDTH / 2, noticeY - 30, 9, accentColor);

  // Verification text
  ctx.textAlign = 'center';
  ctx.font = 'bold 28px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
  ctx.fillStyle = '#64748b';
  ctx.fillText(
    'WHIZPOINT DIGITAL PUBLISHING ENGINE  •  OFFICIAL VERIFIED PUBLICATION',
    A4_WIDTH / 2,
    noticeY
  );

  // Link
  ctx.font = '24px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, monospace';
  ctx.fillStyle = '#94a3b8';
  ctx.fillText(
    `e.whizpoint.app/${slug || 'publication'}  •  whizpoint.app`,
    A4_WIDTH / 2,
    noticeY + 38
  );

  ctx.restore();
}

/**
 * Wraps text cleanly on canvas
 */
function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number
) {
  const words = text.split(' ');
  let line = '';
  let currentY = y;

  for (let n = 0; n < words.length; n++) {
    const testLine = line + words[n] + ' ';
    const metrics = ctx.measureText(testLine);
    const testWidth = metrics.width;
    if (testWidth > maxWidth && n > 0) {
      ctx.fillText(line.trim(), x, currentY);
      line = words[n] + ' ';
      currentY += lineHeight;
    } else {
      line = testLine;
    }
  }
  ctx.fillText(line.trim(), x, currentY);
}

// ---------------------------------------------------------------------------
// EXPORT DISPATCHERS (PDF, PNG, PRINT)
// ---------------------------------------------------------------------------

/**
 * Downloads the A4 Poster as a high-resolution 300 DPI PDF with Whizpoint metadata
 */
export async function downloadA4PDF(data: A4PosterData) {
  const canvas = await renderA4PosterToCanvas(data);
  const imgData = canvas.toDataURL('image/jpeg', 0.96);

  const pdf = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
    compress: true,
  });

  pdf.setProperties({
    title: `${data.documentTitle} - Whizpoint A4 Standee`,
    subject: 'Whizpoint Flipbook Interactive Publication Standee / QR Poster',
    author: 'Whizpoint Solutions (https://whizpoint.app)',
    keywords: 'Whizpoint, Flipbook, A4 Poster, QR Code, Digital Publishing',
    creator: 'Whizpoint Digital Publishing Engine (e.whizpoint.app)',
  });

  // 210mm x 297mm full bleed
  pdf.addImage(imgData, 'JPEG', 0, 0, 210, 297, undefined, 'FAST');

  const cleanTitle = (data.documentTitle || 'Publication').replace(/[^a-zA-Z0-9_-]/g, '_');
  pdf.save(`Whizpoint-A4-${cleanTitle}.pdf`);
}

/**
 * Downloads the A4 Poster as an Ultra-HD 300 DPI PNG
 */
export async function downloadA4PNG(data: A4PosterData) {
  const canvas = await renderA4PosterToCanvas(data);
  const url = canvas.toDataURL('image/png', 1.0);
  const a = document.createElement('a');
  a.href = url;
  const cleanTitle = (data.documentTitle || 'Publication').replace(/[^a-zA-Z0-9_-]/g, '_');
  a.download = `Whizpoint-A4-${cleanTitle}-300DPI.png`;
  a.click();
}

/**
 * Opens the browser native print dialog with the exact A4 layout
 */
export async function printA4Poster(data: A4PosterData) {
  const canvas = await renderA4PosterToCanvas(data);
  const imgData = canvas.toDataURL('image/png', 1.0);

  const printWindow = window.open('', '_blank');
  if (!printWindow) {
    alert('Please allow popups to open the print dialog.');
    return;
  }

  printWindow.document.write(`
    <!DOCTYPE html>
    <html>
      <head>
        <title>Print ${data.documentTitle} - Whizpoint Flipbook</title>
        <style>
          @page {
            size: A4 portrait;
            margin: 0;
          }
          body {
            margin: 0;
            padding: 0;
            background: #ffffff;
            display: flex;
            align-items: center;
            justify-content: center;
          }
          img {
            width: 100vw;
            height: 100vh;
            object-fit: contain;
          }
        </style>
      </head>
      <body>
        <img src="${imgData}" onload="window.print(); window.close();" />
      </body>
    </html>
  `);
  printWindow.document.close();
}

/**
 * Backward compatibility helper for legacy call sites
 */
export async function generateReliableQRCanvas(
  url: string,
  color: string,
  logoUrl?: string | null,
  logoSizePercent: number = 0.26
): Promise<HTMLCanvasElement> {
  let centerImg: HTMLImageElement | null = null;
  if (logoUrl) {
    try {
      centerImg = await loadImage(logoUrl);
    } catch (e) {
      // Continue without logo
    }
  }

  return generateCustomQRCanvas(1500, {
    url,
    size: 1500,
    eyeStyle: 'circle-star',
    dotStyle: 'squares',
    qrColor: color || '#1e293b',
    eyeColor: color || '#1e293b',
    centerImage: centerImg,
    centerImageRatio: logoSizePercent || 0.26,
    showFrameBorder: true,
  });
}
