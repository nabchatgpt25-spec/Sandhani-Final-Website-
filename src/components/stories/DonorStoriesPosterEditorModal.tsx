import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  Droplet,
  FileText,
  FlipHorizontal2,
  Image as ImageIcon,
  Layers,
  Loader2,
  Play,
  RotateCcw,
  Star,
  Upload,
  UserRound,
  X,
} from 'lucide-react';
import type { DonorStoriesHeroConfig } from '../../types';
import {
  DEFAULT_DONOR_STORIES_HERO,
  mergeDonorStoriesHero,
} from '../../data/defaultSiteContent';
import {
  DONOR_STORIES_HERO_BG,
  FEATURED_DONOR_DEFAULT_PORTRAIT,
} from '../../data/donorStoriesDefaults';
import { uploadMediaFile } from '../../utils/uploadImage';

type EditorTab = 'portrait' | 'hero' | 'content';
type HeroLayerMode = 'overlay' | 'replace';

interface DonorStoriesPosterEditorModalProps {
  open: boolean;
  initialTab?: EditorTab;
  config?: DonorStoriesHeroConfig;
  defaultPortraitUrl?: string;
  featuredName: string;
  featuredBatch: string;
  featuredDonationLabel: string;
  featuredQuote: string;
  featuredAttribution: string;
  featuredCtaLabel: string;
  accessToken?: string | null;
  onClose: () => void;
  onSave: (nextConfig: DonorStoriesHeroConfig) => Promise<{ ok: boolean; error?: string }>;
}

export const DonorStoriesPosterEditorModal: React.FC<DonorStoriesPosterEditorModalProps> = ({
  open,
  initialTab = 'portrait',
  config,
  defaultPortraitUrl,
  featuredName,
  featuredBatch,
  featuredDonationLabel,
  featuredQuote,
  featuredAttribution,
  featuredCtaLabel,
  accessToken,
  onClose,
  onSave,
}) => {
  const [activeTab, setActiveTab] = useState<EditorTab>(initialTab);
  const [draft, setDraft] = useState<DonorStoriesHeroConfig>(() => mergeDonorStoriesHero(config));
  const [heroLayerMode, setHeroLayerMode] = useState<HeroLayerMode>(
    config?.heroPersonOverlayUrl ? 'overlay' : config?.heroBgUrl ? 'replace' : 'overlay'
  );

  // Pending local files (uploaded only when the Super Admin clicks Save)
  const [pendingPortraitFile, setPendingPortraitFile] = useState<File | null>(null);
  const [pendingPortraitPreview, setPendingPortraitPreview] = useState<string | null>(null);
  const [pendingHeroBgFile, setPendingHeroBgFile] = useState<File | null>(null);
  const [pendingHeroBgPreview, setPendingHeroBgPreview] = useState<string | null>(null);
  const [pendingOverlayFile, setPendingOverlayFile] = useState<File | null>(null);
  const [pendingOverlayPreview, setPendingOverlayPreview] = useState<string | null>(null);

  const [isDragging, setIsDragging] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const portraitInputRef = useRef<HTMLInputElement | null>(null);
  const heroInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!open) return;
    setActiveTab(initialTab);
    const merged = mergeDonorStoriesHero(config);
    setDraft(merged);
    setHeroLayerMode(merged.heroPersonOverlayUrl ? 'overlay' : merged.heroBgUrl ? 'replace' : 'overlay');
    setError(null);
    setPendingPortraitFile(null);
    setPendingHeroBgFile(null);
    setPendingOverlayFile(null);
    setPendingPortraitPreview((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return null;
    });
    setPendingHeroBgPreview((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return null;
    });
    setPendingOverlayPreview((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return null;
    });
  }, [open, initialTab, config]);

  useEffect(() => {
    return () => {
      if (pendingPortraitPreview) URL.revokeObjectURL(pendingPortraitPreview);
      if (pendingHeroBgPreview) URL.revokeObjectURL(pendingHeroBgPreview);
      if (pendingOverlayPreview) URL.revokeObjectURL(pendingOverlayPreview);
    };
  }, [pendingPortraitPreview, pendingHeroBgPreview, pendingOverlayPreview]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !saving) onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, saving, onClose]);

  if (!open) return null;

  const validateFile = (file: File): string | null => {
    const allowed = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
    if (!allowed.includes(file.type)) {
      return 'Please upload a JPG, PNG, WebP, or GIF image from your computer.';
    }
    if (file.size > 8 * 1024 * 1024) {
      return 'Image must be 8 MB or smaller.';
    }
    return null;
  };

  const handleSelectPortraitFile = (file: File | undefined) => {
    if (!file) return;
    const issue = validateFile(file);
    if (issue) {
      setError(issue);
      return;
    }
    setError(null);
    setPendingPortraitPreview((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return URL.createObjectURL(file);
    });
    setPendingPortraitFile(file);
  };

  const handleSelectHeroFile = (file: File | undefined) => {
    if (!file) return;
    const issue = validateFile(file);
    if (issue) {
      setError(issue);
      return;
    }
    setError(null);
    if (heroLayerMode === 'overlay') {
      setPendingOverlayPreview((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return URL.createObjectURL(file);
      });
      setPendingOverlayFile(file);
    } else {
      setPendingHeroBgPreview((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return URL.createObjectURL(file);
      });
      setPendingHeroBgFile(file);
    }
  };

  const handleDrop = (e: React.DragEvent, target: EditorTab) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (!file) return;
    if (target === 'portrait') handleSelectPortraitFile(file);
    else handleSelectHeroFile(file);
  };

  const handleRestorePortraitDefault = () => {
    setPendingPortraitFile(null);
    setPendingPortraitPreview((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return null;
    });
    setDraft((prev) => ({
      ...prev,
      portraitUrl: '',
      portraitPosX: DEFAULT_DONOR_STORIES_HERO.portraitPosX,
      portraitPosY: DEFAULT_DONOR_STORIES_HERO.portraitPosY,
      portraitScale: DEFAULT_DONOR_STORIES_HERO.portraitScale,
      portraitFlipX: DEFAULT_DONOR_STORIES_HERO.portraitFlipX,
      portraitBrightness: DEFAULT_DONOR_STORIES_HERO.portraitBrightness,
    }));
    setError(null);
  };

  const handleRestoreHeroDefault = () => {
    setPendingHeroBgFile(null);
    setPendingOverlayFile(null);
    setPendingHeroBgPreview((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return null;
    });
    setPendingOverlayPreview((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return null;
    });
    setDraft((prev) => ({
      ...prev,
      heroBgUrl: '',
      heroBgPosX: DEFAULT_DONOR_STORIES_HERO.heroBgPosX,
      heroBgPosY: DEFAULT_DONOR_STORIES_HERO.heroBgPosY,
      heroBgScale: DEFAULT_DONOR_STORIES_HERO.heroBgScale,
      heroBgFlipX: DEFAULT_DONOR_STORIES_HERO.heroBgFlipX,
      heroPersonOverlayUrl: '',
      heroPersonPosX: DEFAULT_DONOR_STORIES_HERO.heroPersonPosX,
      heroPersonPosY: DEFAULT_DONOR_STORIES_HERO.heroPersonPosY,
      heroPersonScale: DEFAULT_DONOR_STORIES_HERO.heroPersonScale,
      heroPersonFlipX: DEFAULT_DONOR_STORIES_HERO.heroPersonFlipX,
      heroPersonBrightness: DEFAULT_DONOR_STORIES_HERO.heroPersonBrightness,
    }));
    setError(null);
  };

  const handleSave = async () => {
    setSaving(true);
    setError(null);
    try {
      const next: DonorStoriesHeroConfig = { ...draft };

      if (pendingPortraitFile) {
        const uploaded = await uploadMediaFile(pendingPortraitFile, 'cms', accessToken);
        next.portraitUrl = uploaded.url;
      }
      if (pendingHeroBgFile) {
        const uploaded = await uploadMediaFile(pendingHeroBgFile, 'cms', accessToken);
        next.heroBgUrl = uploaded.url;
      }
      if (pendingOverlayFile) {
        const uploaded = await uploadMediaFile(pendingOverlayFile, 'cms', accessToken);
        next.heroPersonOverlayUrl = uploaded.url;
      }

      const result = await onSave(next);
      if (!result.ok) {
        setError(result.error || 'Could not save poster settings.');
        return;
      }
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to upload poster image.');
    } finally {
      setSaving(false);
    }
  };

  const previewPortraitSrc =
    pendingPortraitPreview ||
    draft.portraitUrl ||
    defaultPortraitUrl ||
    FEATURED_DONOR_DEFAULT_PORTRAIT;

  const previewHeroBgSrc = pendingHeroBgPreview || draft.heroBgUrl || DONOR_STORIES_HERO_BG;
  const previewOverlaySrc = pendingOverlayPreview || draft.heroPersonOverlayUrl || '';

  return (
    <div
      className="fixed inset-0 z-[90] flex items-center justify-center p-3 sm:p-5 bg-black/70 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="poster-editor-title"
      onClick={() => {
        if (!saving) onClose();
      }}
    >
      <div
        className="w-full max-w-[920px] max-h-[92vh] overflow-hidden rounded-[24px] bg-white dark:bg-[#171115] border border-[#EADCE0] dark:border-white/14 shadow-[0_32px_90px_rgba(0,0,0,0.48)] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 sm:px-6 py-4 border-b border-[#EFE3E6] dark:border-white/10 flex items-center justify-between gap-4 bg-[#FAF4F6] dark:bg-[#1E151B]">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#9B1125] dark:text-[#FF8DA6]">
              Super Admin • Poster Editor
            </p>
            <h2
              id="poster-editor-title"
              className="font-jakarta text-[19px] sm:text-[21px] font-extrabold text-[#1E1015] dark:text-white tracking-tight"
            >
              Edit Donor Stories Poster Person
            </h2>
            <p className="text-[12.5px] text-[#5F4B52] dark:text-white/65 mt-0.5">
              Upload directly from your computer. Keeps the exact poster background frame and typography intact.
            </p>
          </div>
          <button
            type="button"
            disabled={saving}
            onClick={onClose}
            aria-label="Close poster editor"
            className="w-9 h-9 rounded-full bg-white dark:bg-white/10 border border-[#E5D5DA] dark:border-white/15 text-[#3A242B] dark:text-white flex items-center justify-center hover:bg-[#F3E6EA] dark:hover:bg-white/20 transition-colors cursor-pointer shrink-0 disabled:opacity-50"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Mode Tabs */}
        <div className="px-5 sm:px-6 pt-3.5 pb-2 border-b border-[#EFE3E6] dark:border-white/10 flex flex-wrap gap-2 bg-white dark:bg-[#171115]">
          <button
            type="button"
            onClick={() => setActiveTab('portrait')}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-[13px] font-bold transition-colors cursor-pointer ${
              activeTab === 'portrait'
                ? 'bg-[#9B1125] text-white shadow-sm'
                : 'bg-[#F5EEF0] dark:bg-white/8 text-[#462F36] dark:text-white/75 hover:bg-[#EDE1E5] dark:hover:bg-white/14'
            }`}
          >
            <UserRound className="w-4 h-4" />
            <span>Featured Person Portrait</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('hero')}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-[13px] font-bold transition-colors cursor-pointer ${
              activeTab === 'hero'
                ? 'bg-[#9B1125] text-white shadow-sm'
                : 'bg-[#F5EEF0] dark:bg-white/8 text-[#462F36] dark:text-white/75 hover:bg-[#EDE1E5] dark:hover:bg-white/14'
            }`}
          >
            <Layers className="w-4 h-4" />
            <span>Hero Studio Person</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('content')}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-[13px] font-bold transition-colors cursor-pointer ${
              activeTab === 'content'
                ? 'bg-[#9B1125] text-white shadow-sm'
                : 'bg-[#F5EEF0] dark:bg-white/8 text-[#462F36] dark:text-white/75 hover:bg-[#EDE1E5] dark:hover:bg-white/14'
            }`}
          >
            <FileText className="w-4 h-4" />
            <span>Page Text &amp; Links</span>
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6">
          {error && (
            <div className="mb-4 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-500/30 px-4 py-2.5 text-[13px] font-medium text-rose-800 dark:text-rose-200">
              {error}
            </div>
          )}

          {activeTab === 'portrait' ? (
            <div className="grid grid-cols-1 lg:grid-cols-[1.08fr_1fr] gap-6 items-start">
              {/* Live Poster Card Preview */}
              <div className="space-y-2">
                <span className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#6E565E] dark:text-white/55">
                  Live Poster Card Preview
                </span>
                <div className="relative rounded-[20px] p-5 sm:p-6 pt-9 overflow-hidden bg-[#1B0409] border border-white/10 shadow-xl">
                  <img
                    src={previewHeroBgSrc}
                    alt=""
                    aria-hidden="true"
                    className="absolute inset-0 w-full h-full object-cover object-[56%_20%] opacity-55 pointer-events-none select-none"
                  />
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 bg-[linear-gradient(120deg,rgba(26,3,8,0.88)_0%,rgba(88,12,28,0.65)_100%)] pointer-events-none"
                  />

                  <div className="relative max-w-[390px] mx-auto">
                    <div className="absolute -top-3.5 left-4 z-20 inline-flex items-center gap-1.5 rounded-full bg-[#B91026] text-white text-[11.5px] font-bold px-3 py-1 shadow-md">
                      <Star className="w-3 h-3 fill-white" />
                      <span>Featured Donor</span>
                    </div>

                    <div className="rounded-[20px] bg-[#6B2736]/50 backdrop-blur-xl border border-white/25 p-4 pt-6">
                      <div className="flex items-stretch gap-3.5">
                        <div className="w-[122px] h-[176px] rounded-[13px] overflow-hidden shrink-0 border border-white/22 bg-[#2B0C14] shadow-md">
                          <img
                            src={previewPortraitSrc}
                            alt={featuredName}
                            className="w-full h-full object-cover"
                            style={{
                              objectPosition: `${draft.portraitPosX ?? 50}% ${draft.portraitPosY ?? 0}%`,
                              transform: `scale(${draft.portraitScale ?? 1}) scaleX(${draft.portraitFlipX ? -1 : 1})`,
                              filter: `brightness(${draft.portraitBrightness ?? 1})`,
                            }}
                          />
                        </div>

                        <div className="flex-1 min-w-0 flex flex-col justify-between text-white">
                          <div>
                            <p className="font-jakarta text-[16px] font-bold leading-tight truncate">
                              {featuredName}
                            </p>
                            <p className="text-[11.5px] text-white/80 mt-0.5 truncate">
                              {featuredBatch}
                            </p>
                            <div className="flex items-center gap-1.5 mt-2">
                              <Droplet className="w-4 h-4 text-[#E11D48] fill-[#E11D48]" />
                              <span className="text-[17px] font-extrabold tabular-nums">
                                {featuredDonationLabel}
                              </span>
                            </div>
                          </div>

                          <p className="font-serif italic text-[12px] leading-snug text-white/92 line-clamp-2">
                            “{featuredQuote}”
                          </p>
                          <p className="text-[11px] text-white/75 truncate">{featuredAttribution}</p>

                          <div className="w-fit inline-flex items-center gap-1.5 rounded-full bg-white text-[#1E0A0F] font-bold text-[11px] px-3 py-1.5">
                            <span className="w-3.5 h-3.5 rounded-full bg-[#B91026] text-white flex items-center justify-center">
                              <Play className="w-2 h-2 fill-white ml-[0.5px]" />
                            </span>
                            <span>{featuredCtaLabel}</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Upload & Controls */}
              <div className="space-y-4">
                <div
                  onDragOver={(e) => {
                    e.preventDefault();
                    setIsDragging(true);
                  }}
                  onDragLeave={() => setIsDragging(false)}
                  onDrop={(e) => handleDrop(e, 'portrait')}
                  className={`rounded-2xl border-2 border-dashed p-5 text-center transition-colors ${
                    isDragging
                      ? 'border-[#9B1125] bg-[#FDF2F4] dark:bg-[#9B1125]/15'
                      : 'border-[#DCC9CF] dark:border-white/20 bg-[#FCF9FA] dark:bg-white/[0.04]'
                  }`}
                >
                  <input
                    ref={portraitInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/gif"
                    className="hidden"
                    onChange={(e) => {
                      handleSelectPortraitFile(e.target.files?.[0]);
                      e.target.value = '';
                    }}
                  />
                  <div className="w-11 h-11 rounded-full bg-[#9B1125]/10 text-[#9B1125] dark:text-[#FF8DA6] flex items-center justify-center mx-auto mb-2.5">
                    <Upload className="w-5 h-5" />
                  </div>
                  <p className="text-[13.5px] font-bold text-[#241319] dark:text-white">
                    {pendingPortraitFile
                      ? pendingPortraitFile.name
                      : 'Upload person portrait from computer'}
                  </p>
                  <p className="text-[12px] text-[#6B545C] dark:text-white/60 mt-1">
                    JPG, PNG, WebP, or GIF • Max 8 MB • Drag & drop or browse
                  </p>
                  <button
                    type="button"
                    onClick={() => portraitInputRef.current?.click()}
                    className="mt-3 inline-flex items-center gap-2 rounded-full bg-[#9B1125] hover:bg-[#820E1F] text-white text-[12.5px] font-bold px-4 py-2 transition-colors cursor-pointer"
                  >
                    <ImageIcon className="w-3.5 h-3.5" />
                    <span>{pendingPortraitFile ? 'Choose Different Photo' : 'Choose Photo'}</span>
                  </button>
                </div>

                {/* Framing Controls */}
                <div className="rounded-2xl border border-[#ECE0E4] dark:border-white/10 bg-[#FCF9FA] dark:bg-white/[0.03] p-4 space-y-3.5">
                  <div className="grid grid-cols-2 gap-3">
                    <label className="block space-y-1">
                      <span className="flex justify-between text-[11.5px] font-semibold text-[#4B353C] dark:text-white/80">
                        <span>Horizontal (X)</span>
                        <span className="tabular-nums">{draft.portraitPosX ?? 50}%</span>
                      </span>
                      <input
                        type="range"
                        min={0}
                        max={100}
                        value={draft.portraitPosX ?? 50}
                        onChange={(e) =>
                          setDraft((prev) => ({ ...prev, portraitPosX: Number(e.target.value) }))
                        }
                        className="w-full accent-[#9B1125]"
                      />
                    </label>
                    <label className="block space-y-1">
                      <span className="flex justify-between text-[11.5px] font-semibold text-[#4B353C] dark:text-white/80">
                        <span>Vertical (Y)</span>
                        <span className="tabular-nums">{draft.portraitPosY ?? 0}%</span>
                      </span>
                      <input
                        type="range"
                        min={0}
                        max={100}
                        value={draft.portraitPosY ?? 0}
                        onChange={(e) =>
                          setDraft((prev) => ({ ...prev, portraitPosY: Number(e.target.value) }))
                        }
                        className="w-full accent-[#9B1125]"
                      />
                    </label>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <label className="block space-y-1">
                      <span className="flex justify-between text-[11.5px] font-semibold text-[#4B353C] dark:text-white/80">
                        <span>Zoom</span>
                        <span className="tabular-nums">{(draft.portraitScale ?? 1).toFixed(2)}×</span>
                      </span>
                      <input
                        type="range"
                        min={1}
                        max={2.2}
                        step={0.05}
                        value={draft.portraitScale ?? 1}
                        onChange={(e) =>
                          setDraft((prev) => ({ ...prev, portraitScale: Number(e.target.value) }))
                        }
                        className="w-full accent-[#9B1125]"
                      />
                    </label>
                    <label className="block space-y-1">
                      <span className="flex justify-between text-[11.5px] font-semibold text-[#4B353C] dark:text-white/80">
                        <span>Brightness</span>
                        <span className="tabular-nums">
                          {Math.round((draft.portraitBrightness ?? 1) * 100)}%
                        </span>
                      </span>
                      <input
                        type="range"
                        min={0.65}
                        max={1.35}
                        step={0.02}
                        value={draft.portraitBrightness ?? 1}
                        onChange={(e) =>
                          setDraft((prev) => ({
                            ...prev,
                            portraitBrightness: Number(e.target.value),
                          }))
                        }
                        className="w-full accent-[#9B1125]"
                      />
                    </label>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() =>
                        setDraft((prev) => ({ ...prev, portraitFlipX: !prev.portraitFlipX }))
                      }
                      className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-[12px] font-semibold border transition-colors cursor-pointer ${
                        draft.portraitFlipX
                          ? 'bg-[#9B1125]/10 border-[#9B1125]/40 text-[#9B1125] dark:text-[#FF8DA6]'
                          : 'bg-white dark:bg-white/5 border-[#E2D3D8] dark:border-white/15 text-[#4B353C] dark:text-white/80'
                      }`}
                    >
                      <FlipHorizontal2 className="w-3.5 h-3.5" />
                      <span>Flip Horizontal</span>
                    </button>

                    <button
                      type="button"
                      onClick={handleRestorePortraitDefault}
                      className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-[#6D525B] dark:text-white/65 hover:text-[#9B1125] dark:hover:text-white transition-colors cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>Restore Default Portrait</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ) : activeTab === 'hero' ? (
            <div className="grid grid-cols-1 lg:grid-cols-[1.15fr_1fr] gap-6 items-start">
              {/* Live Hero Backdrop Preview */}
              <div className="space-y-2">
                <span className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#6E565E] dark:text-white/55">
                  Live Hero Poster Frame Preview
                </span>
                <div className="relative aspect-[16/9] rounded-[20px] overflow-hidden bg-[#1B0409] border border-white/10 shadow-xl">
                  <img
                    src={previewHeroBgSrc}
                    alt="Hero background preview"
                    className="absolute inset-0 w-full h-full object-cover pointer-events-none select-none"
                    style={{
                      objectPosition: `${draft.heroBgPosX ?? 56}% ${draft.heroBgPosY ?? 20}%`,
                      transform: `scale(${draft.heroBgScale ?? 1}) scaleX(${draft.heroBgFlipX ? -1 : 1})`,
                    }}
                  />
                  {previewOverlaySrc && (
                    <img
                      src={previewOverlaySrc}
                      alt="Hero person overlay preview"
                      className="absolute pointer-events-none select-none max-w-none h-[96%] w-auto object-contain"
                      style={{
                        left: `${draft.heroPersonPosX ?? 64}%`,
                        bottom: `${draft.heroPersonPosY ?? 0}%`,
                        transform: `translateX(-50%) scale(${draft.heroPersonScale ?? 1}) scaleX(${draft.heroPersonFlipX ? -1 : 1})`,
                        transformOrigin: 'bottom center',
                        filter: `brightness(${draft.heroPersonBrightness ?? 1})`,
                      }}
                    />
                  )}
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 bg-[linear-gradient(90deg,#1A0308_0%,rgba(44,5,14,0.92)_32%,rgba(74,9,24,0.52)_56%,rgba(88,12,28,0.42)_78%,rgba(104,16,35,0.68)_100%)] pointer-events-none"
                  />
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 bg-[linear-gradient(180deg,rgba(18,2,6,0.72)_0%,rgba(18,2,6,0.08)_28%,rgba(18,2,6,0.22)_72%,rgba(22,3,8,0.65)_100%)] pointer-events-none"
                  />
                  <div className="relative z-10 h-full p-5 flex items-center justify-between gap-4">
                    <div className="space-y-1.5 max-w-[52%]">
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#9B1125] px-2.5 py-0.5 text-[9px] font-bold uppercase tracking-[0.12em] text-white">
                        Sondhani Originals
                      </span>
                      <p className="font-jakarta font-extrabold text-[22px] sm:text-[26px] leading-none tracking-tight">
                        <span className="text-white">Donor </span>
                        <span className="text-[#F26472]">Stories</span>
                      </p>
                      <p className="text-[10.5px] text-white/80 leading-snug">
                        The Stories Behind Every Drop
                      </p>
                    </div>
                    <div className="w-[34%] h-[72%] rounded-[14px] bg-[#6B2736]/45 backdrop-blur-md border border-white/25 p-2 flex items-center gap-2">
                      <div className="w-[44%] h-full rounded-[9px] overflow-hidden bg-[#2B0C14] shrink-0">
                        <img
                          src={previewPortraitSrc}
                          alt=""
                          className="w-full h-full object-cover"
                          style={{
                            objectPosition: `${draft.portraitPosX ?? 50}% ${draft.portraitPosY ?? 0}%`,
                          }}
                        />
                      </div>
                      <div className="space-y-1.5 flex-1 min-w-0">
                        <div className="h-2 rounded bg-white/75 w-4/5" />
                        <div className="h-1.5 rounded bg-white/40 w-3/5" />
                        <div className="h-1.5 rounded bg-white/30 w-full mt-2" />
                        <div className="h-3.5 rounded-full bg-white w-4/5 mt-3" />
                      </div>
                    </div>
                  </div>
                </div>
                <p className="text-[11.5px] text-[#6B545C] dark:text-white/55">
                  Tip: Use a transparent PNG cutout in <strong>Overlay Cutout</strong> mode to keep the exact studio podcast background, or choose <strong>Replace Hero Photo</strong> to swap the photo inside the same burgundy frame and typography.
                </p>
              </div>

              {/* Hero Mode + Upload + Controls */}
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-[#F4ECEF] dark:bg-white/8">
                  <button
                    type="button"
                    onClick={() => setHeroLayerMode('overlay')}
                    className={`rounded-lg py-1.5 px-2.5 text-[12px] font-bold transition-colors cursor-pointer ${
                      heroLayerMode === 'overlay'
                        ? 'bg-white dark:bg-[#2A1C23] text-[#9B1125] dark:text-white shadow-sm'
                        : 'text-[#624851] dark:text-white/65'
                    }`}
                  >
                    Overlay Cutout (Same BG)
                  </button>
                  <button
                    type="button"
                    onClick={() => setHeroLayerMode('replace')}
                    className={`rounded-lg py-1.5 px-2.5 text-[12px] font-bold transition-colors cursor-pointer ${
                      heroLayerMode === 'replace'
                        ? 'bg-white dark:bg-[#2A1C23] text-[#9B1125] dark:text-white shadow-sm'
                        : 'text-[#624851] dark:text-white/65'
                    }`}
                  >
                    Replace Hero Photo
                  </button>
                </div>

                <div
                  onDragOver={(e) => {
                    e.preventDefault();
                    setIsDragging(true);
                  }}
                  onDragLeave={() => setIsDragging(false)}
                  onDrop={(e) => handleDrop(e, 'hero')}
                  className={`rounded-2xl border-2 border-dashed p-4 text-center transition-colors ${
                    isDragging
                      ? 'border-[#9B1125] bg-[#FDF2F4] dark:bg-[#9B1125]/15'
                      : 'border-[#DCC9CF] dark:border-white/20 bg-[#FCF9FA] dark:bg-white/[0.04]'
                  }`}
                >
                  <input
                    ref={heroInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/gif"
                    className="hidden"
                    onChange={(e) => {
                      handleSelectHeroFile(e.target.files?.[0]);
                      e.target.value = '';
                    }}
                  />
                  <p className="text-[13px] font-bold text-[#241319] dark:text-white">
                    {heroLayerMode === 'overlay'
                      ? pendingOverlayFile?.name || 'Upload transparent PNG person cutout'
                      : pendingHeroBgFile?.name || 'Upload replacement hero photo'}
                  </p>
                  <p className="text-[11.5px] text-[#6B545C] dark:text-white/60 mt-0.5">
                    {heroLayerMode === 'overlay'
                      ? 'PNG/WebP with transparent background works best'
                      : 'JPG, PNG, WebP • Keeps exact maroon scrims & typography'}
                  </p>
                  <button
                    type="button"
                    onClick={() => heroInputRef.current?.click()}
                    className="mt-2.5 inline-flex items-center gap-2 rounded-full bg-[#9B1125] hover:bg-[#820E1F] text-white text-[12px] font-bold px-4 py-1.5 transition-colors cursor-pointer"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>Choose From Computer</span>
                  </button>
                </div>

                {heroLayerMode === 'overlay' ? (
                  <div className="rounded-2xl border border-[#ECE0E4] dark:border-white/10 bg-[#FCF9FA] dark:bg-white/[0.03] p-4 space-y-3">
                    <div className="grid grid-cols-2 gap-3">
                      <label className="block space-y-1">
                        <span className="flex justify-between text-[11.5px] font-semibold text-[#4B353C] dark:text-white/80">
                          <span>Horizontal (X)</span>
                          <span className="tabular-nums">{draft.heroPersonPosX ?? 64}%</span>
                        </span>
                        <input
                          type="range"
                          min={0}
                          max={100}
                          value={draft.heroPersonPosX ?? 64}
                          onChange={(e) =>
                            setDraft((prev) => ({
                              ...prev,
                              heroPersonPosX: Number(e.target.value),
                            }))
                          }
                          className="w-full accent-[#9B1125]"
                        />
                      </label>
                      <label className="block space-y-1">
                        <span className="flex justify-between text-[11.5px] font-semibold text-[#4B353C] dark:text-white/80">
                          <span>Vertical (Y)</span>
                          <span className="tabular-nums">{draft.heroPersonPosY ?? 0}%</span>
                        </span>
                        <input
                          type="range"
                          min={-20}
                          max={40}
                          value={draft.heroPersonPosY ?? 0}
                          onChange={(e) =>
                            setDraft((prev) => ({
                              ...prev,
                              heroPersonPosY: Number(e.target.value),
                            }))
                          }
                          className="w-full accent-[#9B1125]"
                        />
                      </label>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <label className="block space-y-1">
                        <span className="flex justify-between text-[11.5px] font-semibold text-[#4B353C] dark:text-white/80">
                          <span>Scale</span>
                          <span className="tabular-nums">
                            {(draft.heroPersonScale ?? 1).toFixed(2)}×
                          </span>
                        </span>
                        <input
                          type="range"
                          min={0.4}
                          max={1.8}
                          step={0.05}
                          value={draft.heroPersonScale ?? 1}
                          onChange={(e) =>
                            setDraft((prev) => ({
                              ...prev,
                              heroPersonScale: Number(e.target.value),
                            }))
                          }
                          className="w-full accent-[#9B1125]"
                        />
                      </label>
                      <label className="block space-y-1">
                        <span className="flex justify-between text-[11.5px] font-semibold text-[#4B353C] dark:text-white/80">
                          <span>Brightness</span>
                          <span className="tabular-nums">
                            {Math.round((draft.heroPersonBrightness ?? 1) * 100)}%
                          </span>
                        </span>
                        <input
                          type="range"
                          min={0.6}
                          max={1.4}
                          step={0.02}
                          value={draft.heroPersonBrightness ?? 1}
                          onChange={(e) =>
                            setDraft((prev) => ({
                              ...prev,
                              heroPersonBrightness: Number(e.target.value),
                            }))
                          }
                          className="w-full accent-[#9B1125]"
                        />
                      </label>
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() =>
                          setDraft((prev) => ({
                            ...prev,
                            heroPersonFlipX: !prev.heroPersonFlipX,
                          }))
                        }
                        className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-[12px] font-semibold border transition-colors cursor-pointer ${
                          draft.heroPersonFlipX
                            ? 'bg-[#9B1125]/10 border-[#9B1125]/40 text-[#9B1125] dark:text-[#FF8DA6]'
                            : 'bg-white dark:bg-white/5 border-[#E2D3D8] dark:border-white/15 text-[#4B353C] dark:text-white/80'
                        }`}
                      >
                        <FlipHorizontal2 className="w-3.5 h-3.5" />
                        <span>Flip Horizontal</span>
                      </button>
                      <button
                        type="button"
                        onClick={handleRestoreHeroDefault}
                        className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-[#6D525B] dark:text-white/65 hover:text-[#9B1125] dark:hover:text-white transition-colors cursor-pointer"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>Reset Hero</span>
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="rounded-2xl border border-[#ECE0E4] dark:border-white/10 bg-[#FCF9FA] dark:bg-white/[0.03] p-4 space-y-3">
                    <div className="grid grid-cols-2 gap-3">
                      <label className="block space-y-1">
                        <span className="flex justify-between text-[11.5px] font-semibold text-[#4B353C] dark:text-white/80">
                          <span>Focus X</span>
                          <span className="tabular-nums">{draft.heroBgPosX ?? 56}%</span>
                        </span>
                        <input
                          type="range"
                          min={0}
                          max={100}
                          value={draft.heroBgPosX ?? 56}
                          onChange={(e) =>
                            setDraft((prev) => ({
                              ...prev,
                              heroBgPosX: Number(e.target.value),
                            }))
                          }
                          className="w-full accent-[#9B1125]"
                        />
                      </label>
                      <label className="block space-y-1">
                        <span className="flex justify-between text-[11.5px] font-semibold text-[#4B353C] dark:text-white/80">
                          <span>Focus Y</span>
                          <span className="tabular-nums">{draft.heroBgPosY ?? 20}%</span>
                        </span>
                        <input
                          type="range"
                          min={0}
                          max={100}
                          value={draft.heroBgPosY ?? 20}
                          onChange={(e) =>
                            setDraft((prev) => ({
                              ...prev,
                              heroBgPosY: Number(e.target.value),
                            }))
                          }
                          className="w-full accent-[#9B1125]"
                        />
                      </label>
                    </div>
                    <label className="block space-y-1">
                      <span className="flex justify-between text-[11.5px] font-semibold text-[#4B353C] dark:text-white/80">
                        <span>Zoom</span>
                        <span className="tabular-nums">{(draft.heroBgScale ?? 1).toFixed(2)}×</span>
                      </span>
                      <input
                        type="range"
                        min={1}
                        max={2}
                        step={0.05}
                        value={draft.heroBgScale ?? 1}
                        onChange={(e) =>
                          setDraft((prev) => ({
                            ...prev,
                            heroBgScale: Number(e.target.value),
                          }))
                        }
                        className="w-full accent-[#9B1125]"
                      />
                    </label>
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() =>
                          setDraft((prev) => ({ ...prev, heroBgFlipX: !prev.heroBgFlipX }))
                        }
                        className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-[12px] font-semibold border transition-colors cursor-pointer ${
                          draft.heroBgFlipX
                            ? 'bg-[#9B1125]/10 border-[#9B1125]/40 text-[#9B1125] dark:text-[#FF8DA6]'
                            : 'bg-white dark:bg-white/5 border-[#E2D3D8] dark:border-white/15 text-[#4B353C] dark:text-white/80'
                        }`}
                      >
                        <FlipHorizontal2 className="w-3.5 h-3.5" />
                        <span>Flip Horizontal</span>
                      </button>
                      <button
                        type="button"
                        onClick={handleRestoreHeroDefault}
                        className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-[#6D525B] dark:text-white/65 hover:text-[#9B1125] dark:hover:text-white transition-colors cursor-pointer"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>Reset Hero</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="space-y-5">
              {/* Hero Text Section */}
              <div className="rounded-2xl border border-[#ECE0E4] dark:border-white/10 bg-[#FCF9FA] dark:bg-white/[0.03] p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-[13px] font-extrabold text-[#241319] dark:text-white">
                    Hero Section Text &amp; Button
                  </h3>
                  <button
                    type="button"
                    onClick={() =>
                      setDraft((prev) => ({
                        ...prev,
                        heroBadgeText: DEFAULT_DONOR_STORIES_HERO.heroBadgeText,
                        heroTitleMain: DEFAULT_DONOR_STORIES_HERO.heroTitleMain,
                        heroTitleAccent: DEFAULT_DONOR_STORIES_HERO.heroTitleAccent,
                        heroSubtitle: DEFAULT_DONOR_STORIES_HERO.heroSubtitle,
                        heroDescription: DEFAULT_DONOR_STORIES_HERO.heroDescription,
                        heroCtaLabel: DEFAULT_DONOR_STORIES_HERO.heroCtaLabel,
                        galleryTabLabel: DEFAULT_DONOR_STORIES_HERO.galleryTabLabel,
                        shareButtonLabel: DEFAULT_DONOR_STORIES_HERO.shareButtonLabel,
                        showShareButton: DEFAULT_DONOR_STORIES_HERO.showShareButton,
                        viewAllButtonLabel: DEFAULT_DONOR_STORIES_HERO.viewAllButtonLabel,
                        showBottomCtaCard: DEFAULT_DONOR_STORIES_HERO.showBottomCtaCard,
                        bottomCtaHeading: DEFAULT_DONOR_STORIES_HERO.bottomCtaHeading,
                        bottomCtaSubheading: DEFAULT_DONOR_STORIES_HERO.bottomCtaSubheading,
                        bottomCtaDescription: DEFAULT_DONOR_STORIES_HERO.bottomCtaDescription,
                        bottomCtaButtonLabel: DEFAULT_DONOR_STORIES_HERO.bottomCtaButtonLabel,
                        bottomCtaTargetTab: DEFAULT_DONOR_STORIES_HERO.bottomCtaTargetTab,
                        bottomCtaExternalUrl: DEFAULT_DONOR_STORIES_HERO.bottomCtaExternalUrl,
                      }))
                    }
                    className="inline-flex items-center gap-1 text-[11.5px] font-semibold text-[#6D525B] dark:text-white/65 hover:text-[#9B1125] cursor-pointer"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>Restore Text Defaults</span>
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <label className="block space-y-1">
                    <span className="text-[11.5px] font-semibold text-[#4B353C] dark:text-white/80">
                      Pill Badge
                    </span>
                    <input
                      type="text"
                      value={draft.heroBadgeText ?? ''}
                      onChange={(e) => setDraft((p) => ({ ...p, heroBadgeText: e.target.value }))}
                      className="w-full rounded-xl border border-[#DFCFD5] dark:border-white/15 bg-white dark:bg-white/[0.05] px-3 py-1.5 text-[12.5px] text-[#1C1216] dark:text-white"
                    />
                  </label>
                  <label className="block space-y-1">
                    <span className="text-[11.5px] font-semibold text-[#4B353C] dark:text-white/80">
                      Heading Word 1 (White)
                    </span>
                    <input
                      type="text"
                      value={draft.heroTitleMain ?? ''}
                      onChange={(e) => setDraft((p) => ({ ...p, heroTitleMain: e.target.value }))}
                      className="w-full rounded-xl border border-[#DFCFD5] dark:border-white/15 bg-white dark:bg-white/[0.05] px-3 py-1.5 text-[12.5px] text-[#1C1216] dark:text-white"
                    />
                  </label>
                  <label className="block space-y-1">
                    <span className="text-[11.5px] font-semibold text-[#4B353C] dark:text-white/80">
                      Heading Word 2 (Rose)
                    </span>
                    <input
                      type="text"
                      value={draft.heroTitleAccent ?? ''}
                      onChange={(e) => setDraft((p) => ({ ...p, heroTitleAccent: e.target.value }))}
                      className="w-full rounded-xl border border-[#DFCFD5] dark:border-white/15 bg-white dark:bg-white/[0.05] px-3 py-1.5 text-[12.5px] text-[#1C1216] dark:text-white"
                    />
                  </label>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <label className="block space-y-1">
                    <span className="text-[11.5px] font-semibold text-[#4B353C] dark:text-white/80">
                      Hero Subtitle
                    </span>
                    <input
                      type="text"
                      value={draft.heroSubtitle ?? ''}
                      onChange={(e) => setDraft((p) => ({ ...p, heroSubtitle: e.target.value }))}
                      className="w-full rounded-xl border border-[#DFCFD5] dark:border-white/15 bg-white dark:bg-white/[0.05] px-3 py-1.5 text-[12.5px] text-[#1C1216] dark:text-white"
                    />
                  </label>
                  <label className="block space-y-1">
                    <span className="text-[11.5px] font-semibold text-[#4B353C] dark:text-white/80">
                      Hero Button Label
                    </span>
                    <input
                      type="text"
                      value={draft.heroCtaLabel ?? ''}
                      onChange={(e) => setDraft((p) => ({ ...p, heroCtaLabel: e.target.value }))}
                      className="w-full rounded-xl border border-[#DFCFD5] dark:border-white/15 bg-white dark:bg-white/[0.05] px-3 py-1.5 text-[12.5px] text-[#1C1216] dark:text-white"
                    />
                  </label>
                </div>

                <label className="block space-y-1">
                  <span className="text-[11.5px] font-semibold text-[#4B353C] dark:text-white/80">
                    Hero Description
                  </span>
                  <textarea
                    rows={2}
                    value={draft.heroDescription ?? ''}
                    onChange={(e) => setDraft((p) => ({ ...p, heroDescription: e.target.value }))}
                    className="w-full rounded-xl border border-[#DFCFD5] dark:border-white/15 bg-white dark:bg-white/[0.05] px-3 py-1.5 text-[12.5px] text-[#1C1216] dark:text-white"
                  />
                </label>
              </div>

              {/* Gallery Labels */}
              <div className="rounded-2xl border border-[#ECE0E4] dark:border-white/10 bg-[#FCF9FA] dark:bg-white/[0.03] p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-[13px] font-extrabold text-[#241319] dark:text-white">
                    Gallery Toolbar Labels
                  </h3>
                  <label className="inline-flex items-center gap-2 text-[12px] font-semibold text-[#4B353C] dark:text-white/80 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={draft.showShareButton !== false}
                      onChange={(e) => setDraft((p) => ({ ...p, showShareButton: e.target.checked }))}
                      className="accent-[#9B1125]"
                    />
                    <span>Show Share Button</span>
                  </label>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <label className="block space-y-1">
                    <span className="text-[11.5px] font-semibold text-[#4B353C] dark:text-white/80">
                      Tab Title
                    </span>
                    <input
                      type="text"
                      value={draft.galleryTabLabel ?? ''}
                      onChange={(e) => setDraft((p) => ({ ...p, galleryTabLabel: e.target.value }))}
                      className="w-full rounded-xl border border-[#DFCFD5] dark:border-white/15 bg-white dark:bg-white/[0.05] px-3 py-1.5 text-[12.5px] text-[#1C1216] dark:text-white"
                    />
                  </label>
                  <label className="block space-y-1">
                    <span className="text-[11.5px] font-semibold text-[#4B353C] dark:text-white/80">
                      Share Button Text
                    </span>
                    <input
                      type="text"
                      value={draft.shareButtonLabel ?? ''}
                      onChange={(e) => setDraft((p) => ({ ...p, shareButtonLabel: e.target.value }))}
                      className="w-full rounded-xl border border-[#DFCFD5] dark:border-white/15 bg-white dark:bg-white/[0.05] px-3 py-1.5 text-[12.5px] text-[#1C1216] dark:text-white"
                    />
                  </label>
                  <label className="block space-y-1">
                    <span className="text-[11.5px] font-semibold text-[#4B353C] dark:text-white/80">
                      View All Label
                    </span>
                    <input
                      type="text"
                      value={draft.viewAllButtonLabel ?? ''}
                      onChange={(e) => setDraft((p) => ({ ...p, viewAllButtonLabel: e.target.value }))}
                      className="w-full rounded-xl border border-[#DFCFD5] dark:border-white/15 bg-white dark:bg-white/[0.05] px-3 py-1.5 text-[12.5px] text-[#1C1216] dark:text-white"
                    />
                  </label>
                </div>
              </div>

              {/* Trailing CTA Card */}
              <div className="rounded-2xl border border-[#ECE0E4] dark:border-white/10 bg-[#FCF9FA] dark:bg-white/[0.03] p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-[13px] font-extrabold text-[#241319] dark:text-white">
                    Bottom Promo CTA Card &amp; Link
                  </h3>
                  <label className="inline-flex items-center gap-2 text-[12px] font-semibold text-[#4B353C] dark:text-white/80 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={draft.showBottomCtaCard !== false}
                      onChange={(e) =>
                        setDraft((p) => ({ ...p, showBottomCtaCard: e.target.checked }))
                      }
                      className="accent-[#9B1125]"
                    />
                    <span>Visible on Page</span>
                  </label>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <label className="block space-y-1">
                    <span className="text-[11.5px] font-semibold text-[#4B353C] dark:text-white/80">
                      Heading
                    </span>
                    <input
                      type="text"
                      value={draft.bottomCtaHeading ?? ''}
                      onChange={(e) => setDraft((p) => ({ ...p, bottomCtaHeading: e.target.value }))}
                      className="w-full rounded-xl border border-[#DFCFD5] dark:border-white/15 bg-white dark:bg-white/[0.05] px-3 py-1.5 text-[12.5px] text-[#1C1216] dark:text-white"
                    />
                  </label>
                  <label className="block space-y-1">
                    <span className="text-[11.5px] font-semibold text-[#4B353C] dark:text-white/80">
                      Bold Subheading
                    </span>
                    <input
                      type="text"
                      value={draft.bottomCtaSubheading ?? ''}
                      onChange={(e) =>
                        setDraft((p) => ({ ...p, bottomCtaSubheading: e.target.value }))
                      }
                      className="w-full rounded-xl border border-[#DFCFD5] dark:border-white/15 bg-white dark:bg-white/[0.05] px-3 py-1.5 text-[12.5px] text-[#1C1216] dark:text-white"
                    />
                  </label>
                </div>
                <label className="block space-y-1">
                  <span className="text-[11.5px] font-semibold text-[#4B353C] dark:text-white/80">
                    Description
                  </span>
                  <input
                    type="text"
                    value={draft.bottomCtaDescription ?? ''}
                    onChange={(e) =>
                      setDraft((p) => ({ ...p, bottomCtaDescription: e.target.value }))
                    }
                    className="w-full rounded-xl border border-[#DFCFD5] dark:border-white/15 bg-white dark:bg-white/[0.05] px-3 py-1.5 text-[12.5px] text-[#1C1216] dark:text-white"
                  />
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <label className="block space-y-1">
                    <span className="text-[11.5px] font-semibold text-[#4B353C] dark:text-white/80">
                      Button Text
                    </span>
                    <input
                      type="text"
                      value={draft.bottomCtaButtonLabel ?? ''}
                      onChange={(e) =>
                        setDraft((p) => ({ ...p, bottomCtaButtonLabel: e.target.value }))
                      }
                      className="w-full rounded-xl border border-[#DFCFD5] dark:border-white/15 bg-white dark:bg-white/[0.05] px-3 py-1.5 text-[12.5px] text-[#1C1216] dark:text-white"
                    />
                  </label>
                  <label className="block space-y-1">
                    <span className="text-[11.5px] font-semibold text-[#4B353C] dark:text-white/80">
                      Internal Page Link
                    </span>
                    <select
                      value={draft.bottomCtaTargetTab ?? 'find_blood'}
                      onChange={(e) =>
                        setDraft((p) => ({ ...p, bottomCtaTargetTab: e.target.value }))
                      }
                      className="w-full rounded-xl border border-[#DFCFD5] dark:border-white/15 bg-white dark:bg-[#231920] px-3 py-1.5 text-[12.5px] text-[#1C1216] dark:text-white"
                    >
                      <option value="find_blood">Find Blood / Donate</option>
                      <option value="blood_requests">Blood Requests</option>
                      <option value="camps">Camps &amp; Drives</option>
                      <option value="leaderboard">Leaderboard</option>
                      <option value="about">About Sondhani</option>
                      <option value="contact">Contact &amp; Help</option>
                      <option value="home">Home</option>
                    </select>
                  </label>
                  <label className="block space-y-1">
                    <span className="text-[11.5px] font-semibold text-[#4B353C] dark:text-white/80">
                      Or External URL
                    </span>
                    <input
                      type="url"
                      placeholder="https://..."
                      value={draft.bottomCtaExternalUrl ?? ''}
                      onChange={(e) =>
                        setDraft((p) => ({ ...p, bottomCtaExternalUrl: e.target.value }))
                      }
                      className="w-full rounded-xl border border-[#DFCFD5] dark:border-white/15 bg-white dark:bg-white/[0.05] px-3 py-1.5 text-[12.5px] text-[#1C1216] dark:text-white"
                    />
                  </label>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 sm:px-6 py-3.5 border-t border-[#EFE3E6] dark:border-white/10 bg-[#FAF4F6] dark:bg-[#1E151B] flex items-center justify-end gap-2.5">
          <button
            type="button"
            disabled={saving}
            onClick={onClose}
            className="rounded-full px-4 py-2 text-[13px] font-semibold text-[#543A42] dark:text-white/80 hover:bg-[#EDE0E4] dark:hover:bg-white/10 transition-colors cursor-pointer disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={handleSave}
            className="inline-flex items-center gap-2 rounded-full bg-[#9B1125] hover:bg-[#820E1F] text-white text-[13px] font-bold px-5 py-2 shadow-sm transition-colors cursor-pointer disabled:opacity-60"
          >
            {saving ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Saving Poster...</span>
              </>
            ) : (
              <>
                <Check className="w-4 h-4" />
                <span>Save Poster Changes</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
