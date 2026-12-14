'use client';

import React, { useState, useRef, useEffect, useMemo, useCallback } from 'react';
import {
  X,
  Download,
  Printer,
  Sparkles,
  Search,
  Upload,
  Layers,
  Sliders,
  FileText,
  Image as ImageIcon,
  Check,
  Info,
  ZoomIn,
  ZoomOut,
  Eye,
  Edit3,
  Move,
  Type,
  QrCode,
  Palette,
  AlertCircle,
  Trash2,
  Calendar,
  User,
  ShieldAlert,
} from 'lucide-react';
import { A4_TEMPLATES, A4Template, FontChoice } from '@/lib/templates/a4-templates';
import {
  A4PosterData,
  renderA4PosterToCanvas,
  downloadA4PDF,
  downloadA4PNG,
  printA4Poster,
} from '@/lib/a4-generator';
import { QREyeStyle, QRDotStyle } from '@/lib/custom-qr-engine';
import toast from 'react-hot-toast';

interface A4PosterStudioProps {
  isOpen: boolean;
  onClose: () => void;
  documentTitle: string;
  slug: string;
  url: string;
  initialLogoUrl?: string;
  isProUser?: boolean;
}

export function A4PosterStudio({
  isOpen,
  onClose,
  documentTitle,
  slug,
  url,
  initialLogoUrl,
  isProUser = false,
}: A4PosterStudioProps) {
  // Mounting for React Portal
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    setMounted(true);
  }, []);

  // View Mode: 'view' vs 'edit'
  const [isEditMode, setIsEditMode] = useState(true);
  const [mobileTab, setMobileTab] = useState<'canvas' | 'editor'>('canvas');

  // Active Customization Section
  const [activeTab, setActiveTab] = useState<'templates' | 'qr' | 'typography' | 'photo' | 'background' | 'hosting'>('templates');

  // Selected Template (Default: First Memorial template redesigned like user's upload)
  const [selectedTemplate, setSelectedTemplate] = useState<A4Template>(A4_TEMPLATES[0]);
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Customizable Texts
  const [customTitle, setCustomTitle] = useState(A4_TEMPLATES[0].defaultTitle);
  const [personName, setPersonName] = useState(A4_TEMPLATES[0].defaultPersonName || 'JOHN NJENGA KOMU');
  const [sunriseDate, setSunriseDate] = useState(A4_TEMPLATES[0].defaultSunrise || '1958');
  const [sunsetDate, setSunsetDate] = useState(A4_TEMPLATES[0].defaultSunset || '16/06/2026');
  const [dateFormat, setDateFormat] = useState<'two-lines' | 'single-line'>('two-lines');
  const [noticeText, setNoticeText] = useState(A4_TEMPLATES[0].defaultNotice || 'INTERNET CONNECTION REQUIRED!!');
  const [noticeColor, setNoticeColor] = useState(A4_TEMPLATES[0].noticeColor || '#dc2626');
  const [showNotice, setShowNotice] = useState(true);
  const [bottomNote, setBottomNote] = useState(A4_TEMPLATES[0].defaultBottomNote || '');
  const [showBottomNote, setShowBottomNote] = useState(true);

  // Sizing & Positioning Controls (Default Large QR Code: 2100px! Full-Bleed Dominant Hero)
  const [titleFontSize, setTitleFontSize] = useState<number>(118);
  const [qrSize, setQrSize] = useState<number>(2100);
  const [qrCardOffsetY, setQrCardOffsetY] = useState<number>(0);
  const [qrLogoSize, setQrLogoSize] = useState<number>(0.26);

  // QR Customization
  const [qrEyeStyle, setQrEyeStyle] = useState<QREyeStyle>(A4_TEMPLATES[0].qrEyeStyle || 'circle-star');
  const [qrDotStyle, setQrDotStyle] = useState<QRDotStyle>(A4_TEMPLATES[0].qrDotStyle || 'squares');
  const [customQrColor, setCustomQrColor] = useState<string>(A4_TEMPLATES[0].qrColor);
  const [customEyeColor, setCustomEyeColor] = useState<string>(A4_TEMPLATES[0].qrEyeColor || A4_TEMPLATES[0].qrColor);

  // Typography & Styling
  const [fontFamily, setFontFamily] = useState<FontChoice>(A4_TEMPLATES[0].fontFamily || 'tribal-ornate');
  const [bannerBg, setBannerBg] = useState<string>(A4_TEMPLATES[0].bannerBg || '#cbd5e1');
  const [bannerBorder, setBannerBorder] = useState<string>(A4_TEMPLATES[0].bannerBorder || '#64748b');
  const [bannerTextColor, setBannerTextColor] = useState<string>(A4_TEMPLATES[0].bannerTextColor || '#1e3a8a');

  // Layout Visibility Toggles
  const [showSunriseSunset, setShowSunriseSunset] = useState(true);
  const [showHostingNotice, setShowHostingNotice] = useState(true);

  // Photo / Center Avatar (Embedded inside QR code by default, matching user's template)
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);
  const [showPhotoInQR, setShowPhotoInQR] = useState(true);
  const [centerPhotoShape, setCenterPhotoShape] = useState<'rounded' | 'circle' | 'diamond' | 'shield'>('rounded');
  const [centerLogoUrl, setCenterLogoUrl] = useState<string | null>(initialLogoUrl || null);

  // Custom Background & Transparency
  const [customBgUrl, setCustomBgUrl] = useState<string | null>(null);
  const [customBgOpacity, setCustomBgOpacity] = useState<number>(0.6);

  // Canvas Zoom: Defaults directly to 70%
  const [canvasZoom, setCanvasZoom] = useState<number>(0.7);

  // Loading states
  const [isExportingPDF, setIsExportingPDF] = useState(false);
  const [isExportingPNG, setIsExportingPNG] = useState(false);
  const [isPrinting, setIsPrinting] = useState(false);
  const [isRenderingPreview, setIsRenderingPreview] = useState(false);

  // Live Canvas Viewport Ref (100% WYSIWYG match to PDF)
  const previewCanvasRef = useRef<HTMLCanvasElement>(null);

  // Build Payload
  const buildPosterData = useCallback((): A4PosterData => ({
    documentTitle,
    slug,
    url,
    template: selectedTemplate,
    customTitle,
    personName,
    sunriseDate,
    sunsetDate,
    dateFormat,
    noticeText,
    noticeColor,
    showNotice,
    bottomNote,
    showBottomNote,
    titleFontSize,
    qrSize,
    qrCardOffsetY,
    showSunriseSunset,
    photoUrl,
    showPhotoInQR,
    centerPhotoShape,
    centerLogoUrl,
    qrLogoSize,
    qrEyeStyle,
    qrDotStyle,
    customQrColor,
    customEyeColor,
    fontFamily,
    bannerBg,
    bannerBorder,
    bannerTextColor,
    customBgUrl,
    customBgOpacity,
    showHostingNotice: isProUser ? showHostingNotice : true,
    isProUser,
  }), [
    documentTitle,
    slug,
    url,
    selectedTemplate,
    customTitle,
    personName,
    sunriseDate,
    sunsetDate,
    dateFormat,
    noticeText,
    noticeColor,
    showNotice,
    bottomNote,
    showBottomNote,
    titleFontSize,
    qrSize,
    qrCardOffsetY,
    showSunriseSunset,
    photoUrl,
    showPhotoInQR,
    centerPhotoShape,
    centerLogoUrl,
    qrLogoSize,
    qrEyeStyle,
    qrDotStyle,
    customQrColor,
    customEyeColor,
    fontFamily,
    bannerBg,
    bannerBorder,
    bannerTextColor,
    customBgUrl,
    customBgOpacity,
    showHostingNotice,
    isProUser,
  ]);

  // Live Canvas Renderer (Draws the exact output canvas onto the on-screen preview)
  const updatePreviewCanvas = useCallback(async () => {
    if (!previewCanvasRef.current) return;

    try {
      setIsRenderingPreview(true);
      const data = buildPosterData();
      const highResCanvas = await renderA4PosterToCanvas(data);

      const previewCanvas = previewCanvasRef.current;
      previewCanvas.width = 1240; // High resolution preview width (1:2 ratio)
      previewCanvas.height = 1754; // High resolution preview height

      const pCtx = previewCanvas.getContext('2d');
      if (pCtx) {
        pCtx.imageSmoothingEnabled = true;
        pCtx.imageSmoothingQuality = 'high';
        pCtx.clearRect(0, 0, previewCanvas.width, previewCanvas.height);
        pCtx.drawImage(highResCanvas, 0, 0, previewCanvas.width, previewCanvas.height);
      }
    } catch (e) {
      console.warn('Error rendering live preview canvas:', e);
    } finally {
      setIsRenderingPreview(false);
    }
  }, [buildPosterData]);

  // Update preview canvas whenever any setting changes
  useEffect(() => {
    if (isOpen) {
      updatePreviewCanvas();
    }
  }, [isOpen, updatePreviewCanvas]);

  // Filter templates
  const filteredTemplates = useMemo(() => {
    return A4_TEMPLATES.filter((tpl) => {
      const matchesCategory = selectedCategory === 'all' || tpl.category === selectedCategory;
      const matchesSearch =
        tpl.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        tpl.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
        tpl.badgeText.toLowerCase().includes(searchQuery.toLowerCase());
      return matchesCategory && matchesSearch;
    });
  }, [selectedCategory, searchQuery]);

  // Handle template selection
  const handleSelectTemplate = (tpl: A4Template) => {
    setSelectedTemplate(tpl);
    setCustomTitle(tpl.defaultTitle);
    if (tpl.defaultPersonName) setPersonName(tpl.defaultPersonName);
    if (tpl.defaultSunrise) setSunriseDate(tpl.defaultSunrise);
    if (tpl.defaultSunset) setSunsetDate(tpl.defaultSunset);
    if (tpl.defaultNotice) setNoticeText(tpl.defaultNotice);
    setNoticeColor(tpl.noticeColor || '#dc2626');
    setBottomNote(tpl.defaultBottomNote || '');
    setCustomQrColor(tpl.qrColor);
    setCustomEyeColor(tpl.qrEyeColor || tpl.qrColor);
    setQrEyeStyle(tpl.qrEyeStyle || 'circle-star');
    setQrDotStyle(tpl.qrDotStyle || 'squares');
    setFontFamily(tpl.fontFamily || 'tribal-ornate');
    setBannerBg(tpl.bannerBg || '#cbd5e1');
    setBannerBorder(tpl.bannerBorder || '#64748b');
    setBannerTextColor(tpl.bannerTextColor || tpl.titleColor);
  };

  // Photo Upload Handler (for Center of QR or Portrait)
  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        setPhotoUrl(event.target?.result as string);
        setShowPhotoInQR(true);
      };
      reader.readAsDataURL(file);
    }
  };

  // QR Center Logo Upload Handler
  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        setCenterLogoUrl(event.target?.result as string);
        setShowPhotoInQR(true);
      };
      reader.readAsDataURL(file);
    }
  };

  // Custom Background Upload Handler
  const handleCustomBgUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        setCustomBgUrl(event.target?.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  // Export handlers
  const handleDownloadPDF = async () => {
    try {
      setIsExportingPDF(true);
      toast.loading('Compiling 300 DPI A4 PDF...', { id: 'pdf-export' });
      const data = buildPosterData();
      await downloadA4PDF(data);
      toast.success('Print-ready A4 PDF downloaded!', { id: 'pdf-export' });
    } catch (err) {
      console.error(err);
      toast.error('Failed to generate PDF. Please try again.', { id: 'pdf-export' });
    } finally {
      setIsExportingPDF(false);
    }
  };

  const handleDownloadPNG = async () => {
    try {
      setIsExportingPNG(true);
      toast.loading('Generating 300 DPI Poster...', { id: 'png-export' });
      const data = buildPosterData();
      await downloadA4PNG(data);
      toast.success('300 DPI Poster downloaded!', { id: 'png-export' });
    } catch (err) {
      console.error(err);
      toast.error('Failed to generate image. Please try again.', { id: 'png-export' });
    } finally {
      setIsExportingPNG(false);
    }
  };

  const handlePrint = async () => {
    try {
      setIsPrinting(true);
      const data = buildPosterData();
      await printA4Poster(data);
    } catch (err) {
      console.error(err);
      toast.error('Unable to open print dialog.');
    } finally {
      setIsPrinting(false);
    }
  };

  if (!isOpen || !mounted) return null;

  return (
    <div className="fixed inset-0 z-[99999] bg-slate-950/92 backdrop-blur-xl flex flex-col w-screen h-screen overflow-hidden select-none animate-in fade-in duration-200">
      
      {/* ================================================================= */}
      {/* 1. TOP HEADER APP BAR                                             */}
      {/* ================================================================= */}
      <header className="h-16 px-4 sm:px-6 bg-white border-b border-slate-200 flex items-center justify-between shrink-0 z-50">
        
        {/* Left: Branding & Publication Title */}
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-2xl bg-blue-600 text-white flex items-center justify-center shadow-xs shrink-0">
            <FileText className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h2 className="text-sm sm:text-base font-bold text-slate-900 tracking-tight truncate">
                Whizpoint A4 Standee Studio
              </h2>
              <span className="hidden md:inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-blue-50 text-blue-700 border border-blue-200">
                300 DPI Vector PDF
              </span>
            </div>
            <p className="text-[11px] text-slate-500 truncate max-w-xs md:max-w-md">
              Publication: <span className="font-semibold text-slate-700">{documentTitle}</span>
            </p>
          </div>
        </div>

        {/* Center: Exact Zoom Controls (Default 70%) */}
        <div className="hidden lg:flex items-center gap-1.5 bg-slate-100 p-1 rounded-xl border border-slate-200">
          <button
            onClick={() => setCanvasZoom((prev) => Math.max(0.4, Number((prev - 0.1).toFixed(1))))}
            className="p-1.5 rounded-lg text-slate-600 hover:text-slate-900 hover:bg-white transition-colors cursor-pointer"
            title="Zoom Out"
          >
            <ZoomOut className="w-3.5 h-3.5" />
          </button>
          <span className="text-[11px] font-mono font-bold text-slate-700 px-2 min-w-[50px] text-center">
            {Math.round(canvasZoom * 100)}%
          </span>
          <button
            onClick={() => setCanvasZoom((prev) => Math.min(1.2, Number((prev + 0.1).toFixed(1))))}
            className="p-1.5 rounded-lg text-slate-600 hover:text-slate-900 hover:bg-white transition-colors cursor-pointer"
            title="Zoom In"
          >
            <ZoomIn className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => setCanvasZoom(0.7)}
            className="px-2 py-1 rounded-lg text-[10px] font-bold text-slate-600 hover:text-blue-600 hover:bg-white transition-colors cursor-pointer"
            title="Reset to standard 70%"
          >
            70%
          </button>
        </div>

        {/* Right: Actions */}
        <div className="flex items-center gap-2 sm:gap-2.5">
          
          {/* Toggle Customizer Drawer */}
          <button
            onClick={() => setIsEditMode(!isEditMode)}
            className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition-all shadow-2xs cursor-pointer ${
              isEditMode
                ? 'bg-blue-50 border border-blue-300 text-blue-700'
                : 'bg-slate-100 hover:bg-slate-200 text-slate-700 border border-transparent'
            }`}
          >
            <Sliders className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">{isEditMode ? 'Hide Editor' : 'Customize & Edit'}</span>
          </button>

          {/* Print */}
          <button
            onClick={handlePrint}
            disabled={isPrinting}
            className="hidden sm:flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 transition-colors shadow-2xs cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>{isPrinting ? 'Preparing...' : 'Print'}</span>
          </button>

          {/* Poster PNG */}
          <button
            onClick={handleDownloadPNG}
            disabled={isExportingPNG}
            className="hidden md:flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 transition-colors shadow-2xs cursor-pointer"
          >
            <ImageIcon className="w-3.5 h-3.5 text-blue-600" />
            <span>Poster PNG</span>
          </button>

          {/* Download 300 DPI PDF */}
          <button
            onClick={handleDownloadPDF}
            disabled={isExportingPDF}
            className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 transition-colors shadow-sm cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>{isExportingPDF ? 'Generating...' : 'Download A4 PDF'}</span>
          </button>

          <div className="h-6 w-px bg-slate-200 mx-0.5 sm:mx-1" />

          {/* Close Studio */}
          <button
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-slate-800 hover:bg-slate-100 transition-colors cursor-pointer"
            aria-label="Close Studio"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </header>

      {/* ================================================================= */}
      {/* 2. MOBILE VIEW SWITCHER                                           */}
      {/* ================================================================= */}
      <div className="lg:hidden flex bg-white border-b border-slate-200 p-1 shrink-0 z-40">
        <button
          onClick={() => setMobileTab('canvas')}
          className={`flex-1 py-2 text-xs font-bold rounded-xl transition-all flex items-center justify-center gap-2 ${
            mobileTab === 'canvas' ? 'bg-blue-50 text-blue-700 shadow-2xs' : 'text-slate-600 hover:bg-slate-50'
          }`}
        >
          <Eye className="w-3.5 h-3.5" />
          <span>View A4 Poster</span>
        </button>
        <button
          onClick={() => setMobileTab('editor')}
          className={`flex-1 py-2 text-xs font-bold rounded-xl transition-all flex items-center justify-center gap-2 ${
            mobileTab === 'editor' ? 'bg-blue-50 text-blue-700 shadow-2xs' : 'text-slate-600 hover:bg-slate-50'
          }`}
        >
          <Edit3 className="w-3.5 h-3.5" />
          <span>Edit & Customize</span>
        </button>
      </div>

      {/* ================================================================= */}
      {/* 3. MAIN WORKSPACE                                                 */}
      {/* ================================================================= */}
      <div className="flex-1 flex overflow-hidden relative">
        
        {/* --------------------------------------------------------------- */}
        {/* A. PIXEL-PERFECT LIVE A4 CANVAS PREVIEW (100% MATCHES PDF)      */}
        {/* --------------------------------------------------------------- */}
        <div
          className={`flex-1 bg-slate-950/80 p-4 sm:p-6 lg:p-8 flex items-center justify-center overflow-auto custom-scrollbar relative transition-all duration-300 ${
            mobileTab === 'editor' ? 'hidden lg:flex' : 'flex'
          }`}
        >
          {/* Canvas Wrapper scaled with canvasZoom */}
          <div
            className="relative transition-transform duration-200 shadow-[0_30px_90px_rgba(0,0,0,0.65)] rounded-2xl overflow-hidden border border-white/20 shrink-0"
            style={{
              transform: `scale(${canvasZoom})`,
              transformOrigin: 'center center',
              width: '620px',
              maxWidth: '92vw',
              aspectRatio: '210 / 297',
            }}
          >
            {/* The Actual Rendered Output Canvas */}
            <canvas
              ref={previewCanvasRef}
              className="w-full h-full object-contain block bg-white"
            />

            {/* Rendering spinner indicator */}
            {isRenderingPreview && (
              <div className="absolute top-3 right-3 bg-black/60 backdrop-blur-md px-2.5 py-1 rounded-full text-[10px] font-mono text-white flex items-center gap-1.5 shadow-md">
                <span className="w-2 h-2 rounded-full bg-blue-400 animate-ping" />
                <span>Syncing 300 DPI Canvas</span>
              </div>
            )}
          </div>
        </div>

        {/* --------------------------------------------------------------- */}
        {/* B. SLIDING CUSTOMIZER & EDIT DRAWER                             */}
        {/* --------------------------------------------------------------- */}
        {isEditMode && (
          <aside
            className={`w-full lg:w-[480px] xl:w-[510px] bg-white border-t lg:border-t-0 lg:border-l border-slate-200 flex flex-col h-full shrink-0 z-30 transition-all ${
              mobileTab === 'canvas' ? 'hidden lg:flex' : 'flex'
            }`}
          >
            {/* Sub-Tabs Navigation */}
            <div className="flex border-b border-slate-200 bg-slate-50/80 p-1.5 gap-1 shrink-0 overflow-x-auto custom-scrollbar">
              {[
                { id: 'templates', label: '50 Templates', icon: Layers },
                { id: 'qr', label: 'QR & Eyes', icon: QrCode },
                { id: 'typography', label: 'Typography', icon: Type },
                { id: 'photo', label: 'Photo & Media', icon: ImageIcon },
                { id: 'background', label: 'Frame & Border', icon: Palette },
                { id: 'hosting', label: 'Archival Policy', icon: Info },
              ].map((tab) => {
                const Icon = tab.icon;
                const isActive = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id as any)}
                    className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                      isActive
                        ? 'bg-white text-blue-600 shadow-xs border border-slate-200 font-bold'
                        : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Tab Body */}
            <div className="flex-1 p-5 overflow-y-auto custom-scrollbar space-y-6">
              
              {/* TAB 1: 50 TEMPLATES */}
              {activeTab === 'templates' && (
                <div className="space-y-4">
                  {/* Category Filter Pills */}
                  <div className="flex flex-wrap gap-1.5">
                    {[
                      { id: 'all', label: 'All (50)' },
                      { id: 'memorial', label: 'Memorial' },
                      { id: 'wedding', label: 'Weddings' },
                      { id: 'corporate', label: 'Corporate' },
                      { id: 'restaurant', label: 'Menus' },
                      { id: 'realestate', label: 'Real Estate' },
                      { id: 'events', label: 'Galas' },
                    ].map((cat) => (
                      <button
                        key={cat.id}
                        onClick={() => setSelectedCategory(cat.id)}
                        className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                          selectedCategory === cat.id
                            ? 'bg-blue-600 text-white font-semibold'
                            : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                        }`}
                      >
                        {cat.label}
                      </button>
                    ))}
                  </div>

                  {/* Search */}
                  <div className="relative">
                    <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input
                      type="text"
                      placeholder="Search templates (e.g. dawn, starburst, marble)..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                    />
                  </div>

                  {/* Grid of Redesigned Templates */}
                  <div className="grid grid-cols-2 gap-2.5 max-h-[58vh] overflow-y-auto pr-1 custom-scrollbar">
                    {filteredTemplates.map((tpl) => {
                      const isSelected = selectedTemplate.id === tpl.id;
                      return (
                        <button
                          key={tpl.id}
                          onClick={() => handleSelectTemplate(tpl)}
                          className={`text-left p-3 rounded-2xl border transition-all relative flex flex-col justify-between h-32 group overflow-hidden cursor-pointer ${
                            isSelected
                              ? 'border-blue-600 ring-2 ring-blue-500/20 shadow-md bg-white'
                              : 'border-slate-200 bg-white hover:border-slate-300 hover:shadow-xs'
                          }`}
                        >
                          <div
                            className="absolute inset-0 opacity-20 pointer-events-none group-hover:opacity-30 transition-opacity"
                            style={{ background: tpl.bgGradient }}
                          />
                          <div className="relative z-10">
                            <div className="flex items-center gap-1">
                              <span className="text-[9px] font-mono uppercase font-bold tracking-wider px-1.5 py-0.5 rounded bg-slate-100 text-slate-700">
                                {tpl.category}
                              </span>
                              <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-blue-50 text-blue-700 border border-blue-200/60 truncate max-w-[100px]">
                                {tpl.qrEyeStyle}
                              </span>
                            </div>
                            <div className="text-xs font-bold text-slate-900 mt-1 leading-snug line-clamp-1">
                              {tpl.name}
                            </div>
                            <p className="text-[10px] text-slate-500 line-clamp-2 mt-0.5 leading-tight">
                              {tpl.description}
                            </p>
                          </div>
                          <div className="relative z-10 text-[9px] text-slate-400 font-mono flex items-center justify-between">
                            <span>{tpl.defaultTitle}</span>
                          </div>
                          {isSelected && (
                            <div className="absolute top-2 right-2 w-5 h-5 rounded-full bg-blue-600 text-white flex items-center justify-center shadow-xs">
                              <Check className="w-3 h-3 stroke-[3]" />
                            </div>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* TAB 2: QR CODE & EYES CUSTOMIZATION */}
              {activeTab === 'qr' && (
                <div className="space-y-5">
                  
                  {/* Hero QR Code Size Slider */}
                  <div className="space-y-2 p-3.5 rounded-2xl bg-slate-50 border border-slate-200">
                    <div className="flex justify-between items-center">
                      <label className="text-xs font-bold text-slate-800">QR Code Size (Dominant Hero)</label>
                      <span className="text-xs font-mono font-bold text-blue-600">{qrSize} px</span>
                    </div>
                    <input
                      type="range"
                      min={1400}
                      max={2250}
                      step={25}
                      value={qrSize}
                      onChange={(e) => setQrSize(Number(e.target.value))}
                      className="w-full accent-blue-600 cursor-pointer"
                    />
                    <div className="flex justify-between text-[10px] text-slate-400">
                      <span>Standard (1400)</span>
                      <span className="font-bold text-blue-600">Full Hero (2100)</span>
                      <span>Max Fill (2250)</span>
                    </div>
                  </div>

                  {/* QR Eye Style Selector (Featuring Diamond Star from user's upload!) */}
                  <div className="space-y-2.5 p-3.5 rounded-2xl bg-slate-50 border border-slate-200">
                    <label className="text-xs font-bold text-slate-800 flex items-center justify-between">
                      <span>QR Corner Eye Design</span>
                      <span className="text-[10px] font-mono text-blue-600 font-bold uppercase">{qrEyeStyle}</span>
                    </label>
                    <div className="grid grid-cols-2 gap-2">
                      {[
                        { id: 'circle-star', label: '✦ Starburst Ring', desc: 'User Design (Image 1)' },
                        { id: 'circle-dot', label: 'Circular Dot', desc: 'Thick ring & round center' },
                        { id: 'rounded-star', label: '✦ Rounded Star', desc: 'Soft square with star' },
                        { id: 'rounded-dot', label: 'Rounded Dot', desc: 'Smooth rounded eye' },
                        { id: 'square-square', label: 'Classic Square', desc: 'Sharp architectural' },
                        { id: 'double-ring', label: 'Double Ring', desc: 'Concentric circular rings' },
                        { id: 'leaf-petal', label: 'Leaf Petals', desc: 'Curved botanical corners' },
                        { id: 'shield', label: 'Heraldic Shield', desc: 'Royal crest shape' },
                        { id: 'octagon', label: 'Luxury Octagon', desc: 'Diamond-cut 8-sided' },
                        { id: 'heart', label: 'Romantic Heart', desc: 'Wedding & loving tribute' },
                        { id: 'pillow-dot', label: 'Pillow Dot', desc: 'Extra rounded pillow' },
                        { id: 'tech-corner', label: 'Tech Crosshairs', desc: 'Conference & summit' },
                      ].map((eye) => (
                        <button
                          key={eye.id}
                          onClick={() => setQrEyeStyle(eye.id as any)}
                          className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                            qrEyeStyle === eye.id
                              ? 'border-blue-600 bg-blue-50/70 shadow-xs ring-1 ring-blue-500'
                              : 'border-slate-200 bg-white hover:border-slate-300'
                          }`}
                        >
                          <div className="text-xs font-bold text-slate-900">{eye.label}</div>
                          <div className="text-[10px] text-slate-500">{eye.desc}</div>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* QR Module Dots Style */}
                  <div className="space-y-2 p-3.5 rounded-2xl bg-slate-50 border border-slate-200">
                    <label className="text-xs font-bold text-slate-800">QR Module Pattern</label>
                    <div className="grid grid-cols-3 gap-2">
                      {[
                        { id: 'squares', label: 'Squares' },
                        { id: 'rounded', label: 'Rounded' },
                        { id: 'dots', label: 'Full Dots' },
                        { id: 'classy', label: 'Classy' },
                        { id: 'diamonds', label: 'Diamonds' },
                      ].map((m) => (
                        <button
                          key={m.id}
                          onClick={() => setQrDotStyle(m.id as any)}
                          className={`py-2 px-2.5 rounded-xl text-xs font-semibold border text-center transition-all cursor-pointer ${
                            qrDotStyle === m.id
                              ? 'border-blue-600 bg-blue-600 text-white shadow-xs'
                              : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                          }`}
                        >
                          {m.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Colors: Main QR Color & Eye Accent Color */}
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1.5 p-3 rounded-2xl bg-slate-50 border border-slate-200">
                      <label className="text-xs font-bold text-slate-800">QR Code Color</label>
                      <div className="flex items-center gap-2">
                        <input
                          type="color"
                          value={customQrColor}
                          onChange={(e) => setCustomQrColor(e.target.value)}
                          className="w-8 h-8 rounded-lg cursor-pointer border border-slate-300 p-0"
                        />
                        <span className="text-xs font-mono font-bold text-slate-700 uppercase">{customQrColor}</span>
                      </div>
                    </div>

                    <div className="space-y-1.5 p-3 rounded-2xl bg-slate-50 border border-slate-200">
                      <label className="text-xs font-bold text-slate-800">Corner Eye Color</label>
                      <div className="flex items-center gap-2">
                        <input
                          type="color"
                          value={customEyeColor}
                          onChange={(e) => setCustomEyeColor(e.target.value)}
                          className="w-8 h-8 rounded-lg cursor-pointer border border-slate-300 p-0"
                        />
                        <span className="text-xs font-mono font-bold text-slate-700 uppercase">{customEyeColor}</span>
                      </div>
                    </div>
                  </div>

                  {/* QR Vertical Offset Position */}
                  <div className="space-y-2 p-3.5 rounded-2xl bg-slate-50 border border-slate-200">
                    <div className="flex justify-between items-center">
                      <label className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                        <Move className="w-3.5 h-3.5 text-blue-600" />
                        <span>Shift QR Card Position (Up / Down)</span>
                      </label>
                      <span className="text-xs font-mono font-bold text-slate-700">{qrCardOffsetY} px</span>
                    </div>
                    <input
                      type="range"
                      min={-150}
                      max={150}
                      step={10}
                      value={qrCardOffsetY}
                      onChange={(e) => setQrCardOffsetY(Number(e.target.value))}
                      className="w-full accent-blue-600 cursor-pointer"
                    />
                  </div>

                  {/* Center Photo / Avatar in QR Code */}
                  <div className="space-y-3 p-3.5 rounded-2xl bg-slate-50 border border-slate-200">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-bold text-slate-800">Center Photo in QR Code</label>
                      <button
                        onClick={() => setShowPhotoInQR(!showPhotoInQR)}
                        className={`px-2.5 py-1 rounded-lg text-xs font-bold cursor-pointer transition-colors ${
                          showPhotoInQR ? 'bg-blue-600 text-white' : 'bg-slate-200 text-slate-600'
                        }`}
                      >
                        {showPhotoInQR ? 'Enabled' : 'Disabled'}
                      </button>
                    </div>

                    {showPhotoInQR && (
                      <div className="space-y-3 pt-2 border-t border-slate-200">
                        <div className="flex items-center gap-3">
                          <label className="flex-1 flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl border border-dashed border-blue-400 bg-blue-50 text-blue-700 text-xs font-bold hover:bg-blue-100 transition-colors cursor-pointer">
                            <Upload className="w-3.5 h-3.5" />
                            <span>Upload Avatar / Photo</span>
                            <input
                              type="file"
                              accept="image/*"
                              onChange={handlePhotoUpload}
                              className="hidden"
                            />
                          </label>

                          {(photoUrl || centerLogoUrl) && (
                            <button
                              onClick={() => {
                                setPhotoUrl(null);
                                setCenterLogoUrl(null);
                              }}
                              className="p-2.5 rounded-xl border border-red-200 bg-red-50 text-red-600 hover:bg-red-100 transition-colors cursor-pointer"
                              title="Remove center image"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>

                        {/* Center shape */}
                        <div className="flex gap-2">
                          {[
                            { id: 'rounded', label: 'Rounded Square' },
                            { id: 'circle', label: 'Circle' },
                            { id: 'diamond', label: 'Diamond' },
                          ].map((shape) => (
                            <button
                              key={shape.id}
                              onClick={() => setCenterPhotoShape(shape.id as any)}
                              className={`flex-1 py-1.5 rounded-lg text-xs font-medium border text-center transition-all cursor-pointer ${
                                centerPhotoShape === shape.id
                                  ? 'border-blue-600 bg-white text-blue-600 font-bold shadow-2xs'
                                  : 'border-slate-200 bg-slate-100 text-slate-600'
                              }`}
                            >
                              {shape.label}
                            </button>
                          ))}
                        </div>

                        {/* Center image size slider */}
                        <div className="space-y-1">
                          <div className="flex justify-between text-[11px]">
                            <span className="font-semibold text-slate-600">Center Photo Size</span>
                            <span className="font-mono text-slate-800">{Math.round(qrLogoSize * 100)}%</span>
                          </div>
                          <input
                            type="range"
                            min={0.18}
                            max={0.30}
                            step={0.01}
                            value={qrLogoSize}
                            onChange={(e) => setQrLogoSize(Number(e.target.value))}
                            className="w-full accent-blue-600 cursor-pointer"
                          />
                        </div>
                      </div>
                    )}
                  </div>

                </div>
              )}

              {/* TAB 3: TYPOGRAPHY, TEXTS & WARNING NOTICE */}
              {activeTab === 'typography' && (
                <div className="space-y-5">
                  
                  {/* Top Header Prompt (e.g. SCAN ME FOR EULOGY) */}
                  <div className="space-y-2 p-3.5 rounded-2xl bg-slate-50 border border-slate-200">
                    <label className="text-xs font-bold text-slate-800">Top Header Prompt</label>
                    <input
                      type="text"
                      value={customTitle}
                      onChange={(e) => setCustomTitle(e.target.value)}
                      placeholder="e.g. SCAN ME FOR EULOGY"
                      className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                    />
                    <div className="space-y-1 pt-1">
                      <div className="flex justify-between text-[11px]">
                        <span className="text-slate-500">Header Size</span>
                        <span className="font-mono font-bold text-slate-700">{titleFontSize} px</span>
                      </div>
                      <input
                        type="range"
                        min={80}
                        max={140}
                        step={2}
                        value={titleFontSize}
                        onChange={(e) => setTitleFontSize(Number(e.target.value))}
                        className="w-full accent-blue-600 cursor-pointer"
                      />
                    </div>
                  </div>

                  {/* Font Family Selector (Including user's bold slab & decorative styles) */}
                  <div className="space-y-2 p-3.5 rounded-2xl bg-slate-50 border border-slate-200">
                    <label className="text-xs font-bold text-slate-800">Typography Font Family</label>
                    <div className="grid grid-cols-2 gap-2">
                      {[
                        { id: 'tribal-ornate', label: '✦ Tribal Patterned', desc: 'Fredericka (User Design)' },
                        { id: 'western-slab', label: 'Western Ornate Slab', desc: 'Rye distinctive display' },
                        { id: 'cinzel-ornate', label: 'Royal Roman Ornate', desc: 'Cinzel Decorative' },
                        { id: 'abril-fatface', label: 'Luxury Editorial Serif', desc: 'Abril Fatface high-contrast' },
                        { id: 'alfa-slab', label: 'Ultra-Bold Heavy Slab', desc: 'Alfa Slab One maximum impact' },
                        { id: 'serif-slab', label: 'Classic Slab Serif', desc: 'Roboto Slab (Name Banner)' },
                        { id: 'serif-display', label: 'Roman Display', desc: 'Cinzel & Playfair Display' },
                        { id: 'garamond', label: 'Cathedral Serif', desc: 'Cormorant Garamond' },
                        { id: 'sans-black', label: 'Heavy Modern Sans', desc: 'Montserrat Black' },
                        { id: 'sans-clean', label: 'Swiss Minimal Clean', desc: 'Inter Modern Sans' },
                        { id: 'mono', label: 'Technical Monospace', desc: 'Consolas / SF Mono' },
                      ].map((f) => (
                        <button
                          key={f.id}
                          onClick={() => setFontFamily(f.id as any)}
                          className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                            fontFamily === f.id
                              ? 'border-blue-600 bg-blue-50/70 shadow-xs ring-1 ring-blue-500'
                              : 'border-slate-200 bg-white hover:border-slate-300'
                          }`}
                        >
                          <div className="text-xs font-bold text-slate-900">{f.label}</div>
                          <div className="text-[10px] text-slate-500">{f.desc}</div>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Person / Subject Name Banner */}
                  <div className="space-y-2.5 p-3.5 rounded-2xl bg-slate-50 border border-slate-200">
                    <label className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                      <User className="w-3.5 h-3.5 text-blue-600" />
                      <span>Name Banner Pill Text</span>
                    </label>
                    <input
                      type="text"
                      value={personName}
                      onChange={(e) => setPersonName(e.target.value)}
                      placeholder="e.g. JOHN NJENGA KOMU"
                      className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                    />

                    {/* Name Pill Colors */}
                    <div className="grid grid-cols-3 gap-2 pt-1">
                      <div>
                        <label className="text-[10px] font-semibold text-slate-500">Pill Background</label>
                        <input
                          type="color"
                          value={bannerBg}
                          onChange={(e) => setBannerBg(e.target.value)}
                          className="w-full h-8 rounded-lg cursor-pointer border border-slate-300 p-0 block mt-1"
                        />
                      </div>
                      <div>
                        <label className="text-[10px] font-semibold text-slate-500">Pill Border</label>
                        <input
                          type="color"
                          value={bannerBorder}
                          onChange={(e) => setBannerBorder(e.target.value)}
                          className="w-full h-8 rounded-lg cursor-pointer border border-slate-300 p-0 block mt-1"
                        />
                      </div>
                      <div>
                        <label className="text-[10px] font-semibold text-slate-500">Text Color</label>
                        <input
                          type="color"
                          value={bannerTextColor}
                          onChange={(e) => setBannerTextColor(e.target.value)}
                          className="w-full h-8 rounded-lg cursor-pointer border border-slate-300 p-0 block mt-1"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Sunrise & Sunset / Event Dates */}
                  <div className="space-y-3 p-3.5 rounded-2xl bg-slate-50 border border-slate-200">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                        <Calendar className="w-3.5 h-3.5 text-blue-600" />
                        <span>Dates / Metadata</span>
                      </label>
                      <button
                        onClick={() => setShowSunriseSunset(!showSunriseSunset)}
                        className={`px-2 py-0.5 rounded-lg text-[11px] font-bold cursor-pointer ${
                          showSunriseSunset ? 'bg-blue-600 text-white' : 'bg-slate-200 text-slate-600'
                        }`}
                      >
                        {showSunriseSunset ? 'Show' : 'Hide'}
                      </button>
                    </div>

                    {showSunriseSunset && (
                      <div className="space-y-2 pt-1">
                        <div className="grid grid-cols-2 gap-2">
                          <div>
                            <label className="text-[10px] font-bold text-slate-500">Sunrise / Date</label>
                            <input
                              type="text"
                              value={sunriseDate}
                              onChange={(e) => setSunriseDate(e.target.value)}
                              placeholder="e.g. 1958"
                              className="w-full px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-semibold text-slate-800 focus:outline-none"
                            />
                          </div>
                          <div>
                            <label className="text-[10px] font-bold text-slate-500">Sunset / Date</label>
                            <input
                              type="text"
                              value={sunsetDate}
                              onChange={(e) => setSunsetDate(e.target.value)}
                              placeholder="e.g. 16/06/2026"
                              className="w-full px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-semibold text-slate-800 focus:outline-none"
                            />
                          </div>
                        </div>

                        {/* Format: 2-Lines vs 1-Line */}
                        <div className="flex gap-2 pt-1">
                          <button
                            onClick={() => setDateFormat('two-lines')}
                            className={`flex-1 py-1 rounded-lg text-xs font-semibold border cursor-pointer ${
                              dateFormat === 'two-lines'
                                ? 'bg-blue-50 text-blue-700 border-blue-400'
                                : 'bg-white text-slate-600 border-slate-200'
                            }`}
                          >
                            Two Lines (User's style)
                          </button>
                          <button
                            onClick={() => setDateFormat('single-line')}
                            className={`flex-1 py-1 rounded-lg text-xs font-semibold border cursor-pointer ${
                              dateFormat === 'single-line'
                                ? 'bg-blue-50 text-blue-700 border-blue-400'
                                : 'bg-white text-slate-600 border-slate-200'
                            }`}
                          >
                            Single Line
                          </button>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Red Internet Connection Notice */}
                  <div className="space-y-2.5 p-3.5 rounded-2xl bg-red-50/70 border border-red-200">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-bold text-red-900 flex items-center gap-1.5">
                        <ShieldAlert className="w-3.5 h-3.5 text-red-600" />
                        <span>Prominent Scan Notice (Bold Red)</span>
                      </label>
                      <button
                        onClick={() => setShowNotice(!showNotice)}
                        className={`px-2 py-0.5 rounded-lg text-[11px] font-bold cursor-pointer ${
                          showNotice ? 'bg-red-600 text-white' : 'bg-slate-200 text-slate-600'
                        }`}
                      >
                        {showNotice ? 'Active' : 'Hidden'}
                      </button>
                    </div>

                    {showNotice && (
                      <div className="space-y-2 pt-1">
                        <input
                          type="text"
                          value={noticeText}
                          onChange={(e) => setNoticeText(e.target.value)}
                          placeholder="INTERNET CONNECTION REQUIRED!!"
                          className="w-full px-3 py-2 bg-white border border-red-300 rounded-xl text-xs font-bold text-red-700 focus:outline-none"
                        />
                        <div className="flex items-center justify-between">
                          <span className="text-[11px] text-red-700 font-medium">Notice Color:</span>
                          <div className="flex items-center gap-2">
                            <input
                              type="color"
                              value={noticeColor}
                              onChange={(e) => setNoticeColor(e.target.value)}
                              className="w-7 h-7 rounded-lg cursor-pointer border border-red-300 p-0"
                            />
                            <span className="text-xs font-mono font-bold text-red-700 uppercase">{noticeColor}</span>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Scripture / Quote Note */}
                  <div className="space-y-2 p-3.5 rounded-2xl bg-slate-50 border border-slate-200">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-bold text-slate-800">Scripture / Bottom Quote</label>
                      <button
                        onClick={() => setShowBottomNote(!showBottomNote)}
                        className={`px-2 py-0.5 rounded-lg text-[11px] font-bold cursor-pointer ${
                          showBottomNote ? 'bg-blue-600 text-white' : 'bg-slate-200 text-slate-600'
                        }`}
                      >
                        {showBottomNote ? 'Show' : 'Hide'}
                      </button>
                    </div>
                    {showBottomNote && (
                      <textarea
                        rows={2}
                        value={bottomNote}
                        onChange={(e) => setBottomNote(e.target.value)}
                        placeholder="e.g. “I have fought the good fight...”"
                        className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none"
                      />
                    )}
                  </div>

                </div>
              )}

              {/* TAB 4: PHOTO & MEDIA */}
              {activeTab === 'photo' && (
                <div className="space-y-4">
                  <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
                    <h3 className="text-xs font-bold text-slate-800">Portrait Photo of Subject</h3>
                    <p className="text-[11px] text-slate-500">
                      Upload a photo of the deceased, wedding couple, or business logo. In the redesigned templates, the photo is automatically embedded right inside the center of the giant QR code with high contrast, exactly as shown in your uploaded design!
                    </p>

                    <label className="flex flex-col items-center justify-center p-6 rounded-2xl border-2 border-dashed border-blue-400 bg-blue-50/60 hover:bg-blue-50 cursor-pointer transition-colors text-center">
                      <Upload className="w-8 h-8 text-blue-600 mb-2" />
                      <span className="text-xs font-bold text-blue-900">Choose Subject Photo (JPG/PNG)</span>
                      <span className="text-[10px] text-blue-600 mt-1">High resolution portrait recommended</span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handlePhotoUpload}
                        className="hidden"
                      />
                    </label>

                    {photoUrl && (
                      <div className="flex items-center justify-between p-3 rounded-xl bg-white border border-slate-200">
                        <div className="flex items-center gap-3">
                          <img
                            src={photoUrl}
                            alt="Uploaded portrait"
                            className="w-12 h-12 rounded-xl object-cover border border-slate-200"
                          />
                          <div>
                            <div className="text-xs font-bold text-slate-800">Photo Loaded</div>
                            <div className="text-[10px] text-emerald-600 font-bold">Embedded in QR Center</div>
                          </div>
                        </div>
                        <button
                          onClick={() => setPhotoUrl(null)}
                          className="p-2 text-red-600 hover:bg-red-50 rounded-lg cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* TAB 5: FRAME & BACKGROUND */}
              {activeTab === 'background' && (
                <div className="space-y-4">
                  <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
                    <h3 className="text-xs font-bold text-slate-800">Outer Card Border & Background</h3>
                    <p className="text-[11px] text-slate-500">
                      The outer framed border gives your standee an official, structured print look matching your design.
                    </p>

                    <div>
                      <label className="text-xs font-bold text-slate-700 block mb-1">Outer Border Color</label>
                      <div className="flex items-center gap-2">
                        <input
                          type="color"
                          value={selectedTemplate.cardBorder}
                          onChange={(e) => {
                            setSelectedTemplate((prev) => ({ ...prev, cardBorder: e.target.value }));
                          }}
                          className="w-8 h-8 rounded-lg cursor-pointer border border-slate-300 p-0"
                        />
                        <span className="text-xs font-mono font-bold text-slate-700 uppercase">
                          {selectedTemplate.cardBorder}
                        </span>
                      </div>
                    </div>

                    <div className="pt-2 border-t border-slate-200">
                      <label className="text-xs font-bold text-slate-700 block mb-1">Custom Background Watermark Image</label>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleCustomBgUpload}
                        className="text-xs text-slate-600 file:mr-2 file:py-1.5 file:px-3 file:rounded-xl file:border-0 file:text-xs file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100 cursor-pointer"
                      />

                      {customBgUrl && (
                        <div className="mt-3 space-y-1">
                          <div className="flex justify-between text-[11px]">
                            <span className="text-slate-600">Background Opacity</span>
                            <span className="font-mono text-slate-800">{Math.round(customBgOpacity * 100)}%</span>
                          </div>
                          <input
                            type="range"
                            min={0.1}
                            max={1.0}
                            step={0.05}
                            value={customBgOpacity}
                            onChange={(e) => setCustomBgOpacity(Number(e.target.value))}
                            className="w-full accent-blue-600 cursor-pointer"
                          />
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 6: ARCHIVAL POLICY */}
              {activeTab === 'hosting' && (
                <div className="space-y-4">
                  <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
                    <h3 className="text-xs font-bold text-slate-800">Verified Publication Notice</h3>
                    <p className="text-[11px] text-slate-500 leading-relaxed">
                      All generated A4 standees display the official Whizpoint verification line at the base to authenticate the publication link and provide technical hosting details for attendees.
                    </p>

                    <div className="p-3 rounded-xl bg-white border border-slate-200 space-y-1.5 text-xs text-slate-700">
                      <div className="font-bold text-blue-700">Publication URL:</div>
                      <div className="font-mono text-slate-800 bg-slate-100 p-2 rounded-lg break-all">
                        {url}
                      </div>
                    </div>
                  </div>
                </div>
              )}

            </div>

            {/* Drawer Footer Actions */}
            <div className="p-4 border-t border-slate-200 bg-slate-50 flex items-center justify-between gap-3 shrink-0">
              <button
                onClick={() => setIsEditMode(false)}
                className="px-4 py-2.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-700 hover:bg-white transition-colors cursor-pointer"
              >
                Done Editing
              </button>

              <button
                onClick={handleDownloadPDF}
                disabled={isExportingPDF}
                className="flex-1 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-xs transition-colors cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>{isExportingPDF ? 'Rendering PDF...' : 'Download A4 PDF'}</span>
              </button>
            </div>
          </aside>
        )}

      </div>
    </div>
  );
}
