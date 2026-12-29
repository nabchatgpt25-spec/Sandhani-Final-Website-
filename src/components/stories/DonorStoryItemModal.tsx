import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  Eye,
  EyeOff,
  Link2,
  Loader2,
  Star,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import type { CommunityPost } from '../../types';
import type { VideoStoryPayload } from '../admin/DonorStoriesPanel';
import {
  parseYouTubeUrl,
  VIDEO_OVERLAY_ACCENTS,
  VIDEO_STORY_CATEGORIES,
  type VideoOverlayAccent,
} from '../../utils/youtubeUtils';
import { uploadMediaFile } from '../../utils/uploadImage';
import { VideoThumbnail } from '../community/SondhaniOriginalsSection';

interface DonorStoryItemModalProps {
  open: boolean;
  story: CommunityPost | null;
  accessToken?: string | null;
  onClose: () => void;
  onCreate: (payload: VideoStoryPayload) => Promise<{ ok: boolean; error?: string }>;
  onUpdate: (id: string, payload: Partial<VideoStoryPayload>) => Promise<{ ok: boolean; error?: string }>;
  onDelete: (id: string) => Promise<{ ok: boolean; error?: string }>;
}

const EMPTY_PAYLOAD: VideoStoryPayload = {
  videoUrl: '',
  videoTitle: '',
  videoDonorName: '',
  videoDonorBatch: '',
  videoCategory: VIDEO_STORY_CATEGORIES[0],
  videoDuration: '',
  videoSeriesLabel: 'Donor Story',
  content: '',
  imageUrl: '',
  overlayLine1: '',
  overlayLine2: '',
  overlayAccent: 'red',
  showOverlayText: true,
  featuredDonorId: '',
  featuredQuote: '',
  featuredPortraitUrl: '',
  featuredDonationLabel: '',
  featuredCtaLabel: 'Watch His Story',
  isFeaturedStory: false,
  isPublished: true,
  showInFeed: true,
};

export const DonorStoryItemModal: React.FC<DonorStoryItemModalProps> = ({
  open,
  story,
  accessToken,
  onClose,
  onCreate,
  onUpdate,
  onDelete,
}) => {
  const [form, setForm] = useState<VideoStoryPayload>(EMPTY_PAYLOAD);
  const [uploading, setUploading] = useState<'imageUrl' | 'featuredPortraitUrl' | null>(null);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const thumbInputRef = useRef<HTMLInputElement | null>(null);
  const portraitInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    setConfirmDelete(false);
    if (story) {
      setForm({
        videoUrl: story.videoUrl || (story.videoId ? `https://www.youtube.com/watch?v=${story.videoId}` : ''),
        videoTitle: story.videoTitle || '',
        videoDonorName: story.videoDonorName || story.authorName || '',
        videoDonorBatch: story.videoDonorBatch || story.authorBatch || '',
        videoCategory: story.videoCategory || VIDEO_STORY_CATEGORIES[0],
        videoDuration: story.videoDuration || '',
        videoSeriesLabel: story.videoSeriesLabel || 'Donor Story',
        content: story.content || '',
        imageUrl: story.imageUrl || '',
        overlayLine1: story.overlayLine1 || '',
        overlayLine2: story.overlayLine2 || '',
        overlayAccent: (story.overlayAccent as VideoOverlayAccent) || 'red',
        showOverlayText: story.showOverlayText !== false,
        featuredDonorId: story.featuredDonorId || '',
        featuredQuote: story.featuredQuote || '',
        featuredPortraitUrl: story.featuredPortraitUrl || '',
        featuredDonationLabel: story.featuredDonationLabel || '',
        featuredCtaLabel: story.featuredCtaLabel || 'Watch His Story',
        isFeaturedStory: Boolean(story.isFeaturedStory),
        isPublished: story.isPublished !== false,
        showInFeed: story.showInFeed !== false,
      });
    } else {
      setForm(EMPTY_PAYLOAD);
    }
  }, [open, story]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !saving && !deleting) onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, saving, deleting, onClose]);

  if (!open) return null;

  const parsedVideo = parseYouTubeUrl(form.videoUrl);

  const handleUpload = async (field: 'imageUrl' | 'featuredPortraitUrl', file?: File) => {
    if (!file) return;
    setUploading(field);
    setError(null);
    try {
      const uploaded = await uploadMediaFile(file, 'cms', accessToken);
      setForm((prev) => ({ ...prev, [field]: uploaded.url }));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to upload image.');
    } finally {
      setUploading(null);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!parsedVideo?.videoId) {
      setError('Please enter a valid YouTube video URL (youtube.com or youtu.be).');
      return;
    }
    if (!form.videoTitle.trim()) {
      setError('Please enter a story title.');
      return;
    }

    setSaving(true);
    try {
      const result = story
        ? await onUpdate(story.id, form)
        : await onCreate(form);
      if (!result.ok) {
        setError(result.error || 'Could not save video story.');
        return;
      }
      onClose();
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!story) return;
    setDeleting(true);
    setError(null);
    try {
      const result = await onDelete(story.id);
      if (!result.ok) {
        setError(result.error || 'Could not delete video story.');
        return;
      }
      onClose();
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[95] flex items-center justify-center p-3 sm:p-5 bg-black/72 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="story-item-modal-title"
      onClick={() => {
        if (!saving && !deleting) onClose();
      }}
    >
      <form
        onSubmit={handleSubmit}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[820px] max-h-[92vh] overflow-hidden rounded-[24px] bg-white dark:bg-[#171115] border border-[#EADCE0] dark:border-white/14 shadow-[0_32px_90px_rgba(0,0,0,0.48)] flex flex-col"
      >
        {/* Header */}
        <div className="px-5 sm:px-6 py-4 border-b border-[#EFE3E6] dark:border-white/10 flex items-center justify-between gap-4 bg-[#FAF4F6] dark:bg-[#1E151B]">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#9B1125] dark:text-[#FF8DA6]">
              Super Admin • Donor Story Editor
            </p>
            <h2
              id="story-item-modal-title"
              className="font-jakarta text-[19px] sm:text-[21px] font-extrabold text-[#1E1015] dark:text-white tracking-tight"
            >
              {story ? 'Edit Video Story, Link & Thumbnail' : 'Add New Donor Video Story'}
            </h2>
          </div>
          <button
            type="button"
            disabled={saving || deleting}
            onClick={onClose}
            aria-label="Close editor"
            className="w-9 h-9 rounded-full bg-white dark:bg-white/10 border border-[#E5D5DA] dark:border-white/15 text-[#3A242B] dark:text-white flex items-center justify-center hover:bg-[#F3E6EA] dark:hover:bg-white/20 cursor-pointer shrink-0 disabled:opacity-50"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-5">
          {error && (
            <div className="rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-500/30 px-4 py-2.5 text-[13px] font-medium text-rose-800 dark:text-rose-200">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-[1.15fr_0.85fr] gap-5 items-start">
            <div className="space-y-3.5">
              <label className="block space-y-1">
                <span className="text-[12px] font-bold text-[#3A232B] dark:text-white/85 flex items-center gap-1.5">
                  <Link2 className="w-3.5 h-3.5 text-[#9B1125] dark:text-[#FF8DA6]" />
                  <span>YouTube Video Link *</span>
                </span>
                <input
                  type="url"
                  required
                  placeholder="https://www.youtube.com/watch?v=..."
                  value={form.videoUrl}
                  onChange={(e) => setForm((p) => ({ ...p, videoUrl: e.target.value }))}
                  className="w-full rounded-xl border border-[#DFCFD5] dark:border-white/15 bg-white dark:bg-white/[0.05] px-3.5 py-2.5 text-[13px] text-[#1C1216] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#9B1125]/35"
                />
              </label>

              <div className="grid grid-cols-1 sm:grid-cols-[1fr_140px] gap-3">
                <label className="block space-y-1">
                  <span className="text-[12px] font-bold text-[#3A232B] dark:text-white/85">
                    Story Title *
                  </span>
                  <input
                    type="text"
                    required
                    value={form.videoTitle}
                    onChange={(e) => setForm((p) => ({ ...p, videoTitle: e.target.value }))}
                    placeholder="My First Donation"
                    className="w-full rounded-xl border border-[#DFCFD5] dark:border-white/15 bg-white dark:bg-white/[0.05] px-3.5 py-2 text-[13px] text-[#1C1216] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#9B1125]/35"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="text-[12px] font-bold text-[#3A232B] dark:text-white/85">
                    Duration
                  </span>
                  <input
                    type="text"
                    value={form.videoDuration}
                    onChange={(e) => setForm((p) => ({ ...p, videoDuration: e.target.value }))}
                    placeholder="03:45"
                    className="w-full rounded-xl border border-[#DFCFD5] dark:border-white/15 bg-white dark:bg-white/[0.05] px-3.5 py-2 text-[13px] text-[#1C1216] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#9B1125]/35"
                  />
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="block space-y-1">
                  <span className="text-[12px] font-bold text-[#3A232B] dark:text-white/85">
                    Speaker / Donor Name
                  </span>
                  <input
                    type="text"
                    value={form.videoDonorName}
                    onChange={(e) => setForm((p) => ({ ...p, videoDonorName: e.target.value }))}
                    placeholder="Dr. Tanim Ahmed"
                    className="w-full rounded-xl border border-[#DFCFD5] dark:border-white/15 bg-white dark:bg-white/[0.05] px-3.5 py-2 text-[13px] text-[#1C1216] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#9B1125]/35"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="text-[12px] font-bold text-[#3A232B] dark:text-white/85">
                    Batch / Role
                  </span>
                  <input
                    type="text"
                    value={form.videoDonorBatch}
                    onChange={(e) => setForm((p) => ({ ...p, videoDonorBatch: e.target.value }))}
                    placeholder="MBBS Batch 60"
                    className="w-full rounded-xl border border-[#DFCFD5] dark:border-white/15 bg-white dark:bg-white/[0.05] px-3.5 py-2 text-[13px] text-[#1C1216] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#9B1125]/35"
                  />
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="block space-y-1">
                  <span className="text-[12px] font-bold text-[#3A232B] dark:text-white/85">
                    Category
                  </span>
                  <select
                    value={form.videoCategory}
                    onChange={(e) => setForm((p) => ({ ...p, videoCategory: e.target.value }))}
                    className="w-full rounded-xl border border-[#DFCFD5] dark:border-white/15 bg-white dark:bg-[#231920] px-3.5 py-2 text-[13px] text-[#1C1216] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#9B1125]/35"
                  >
                    {VIDEO_STORY_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="block space-y-1">
                  <span className="text-[12px] font-bold text-[#3A232B] dark:text-white/85">
                    Series Label
                  </span>
                  <input
                    type="text"
                    value={form.videoSeriesLabel}
                    onChange={(e) => setForm((p) => ({ ...p, videoSeriesLabel: e.target.value }))}
                    placeholder="Donor Story"
                    className="w-full rounded-xl border border-[#DFCFD5] dark:border-white/15 bg-white dark:bg-white/[0.05] px-3.5 py-2 text-[13px] text-[#1C1216] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#9B1125]/35"
                  />
                </label>
              </div>
            </div>

            {/* Live Thumbnail Preview + Local Upload */}
            <div className="space-y-3">
              <span className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#6E565E] dark:text-white/55">
                Live Thumbnail Preview
              </span>
              <div className="aspect-video rounded-2xl overflow-hidden border border-[#E5D7DC] dark:border-white/14 bg-[#1B0409]">
                <VideoThumbnail
                  customThumbnailUrl={form.imageUrl || undefined}
                  videoId={parsedVideo?.videoId || story?.videoId}
                  title={form.videoTitle || 'Preview'}
                  overlayLine1={form.overlayLine1}
                  overlayLine2={form.overlayLine2}
                  overlayAccent={form.overlayAccent}
                  showOverlayText={form.showOverlayText}
                  duration={form.videoDuration}
                  className="w-full h-full"
                />
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[12px] font-bold text-[#3A232B] dark:text-white/85">
                    Custom Thumbnail
                  </span>
                  <input
                    ref={thumbInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/gif"
                    className="hidden"
                    onChange={(e) => {
                      handleUpload('imageUrl', e.target.files?.[0]);
                      e.target.value = '';
                    }}
                  />
                  <button
                    type="button"
                    disabled={uploading === 'imageUrl'}
                    onClick={() => thumbInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 rounded-full bg-[#9B1125]/10 hover:bg-[#9B1125] text-[#9B1125] hover:text-white px-3 py-1 text-[11.5px] font-bold transition-colors cursor-pointer disabled:opacity-60"
                  >
                    {uploading === 'imageUrl' ? (
                      <Loader2 className="w-3 h-3 animate-spin" />
                    ) : (
                      <Upload className="w-3 h-3" />
                    )}
                    <span>Upload Thumbnail</span>
                  </button>
                </div>
                <input
                  type="text"
                  placeholder="Or paste thumbnail image URL (leave blank for YouTube thumbnail)"
                  value={form.imageUrl}
                  onChange={(e) => setForm((p) => ({ ...p, imageUrl: e.target.value }))}
                  className="w-full rounded-xl border border-[#DFCFD5] dark:border-white/15 bg-white dark:bg-white/[0.05] px-3 py-2 text-[12px] text-[#1C1216] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#9B1125]/35"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  placeholder="Overlay line 1"
                  value={form.overlayLine1}
                  onChange={(e) => setForm((p) => ({ ...p, overlayLine1: e.target.value }))}
                  className="rounded-lg border border-[#DFCFD5] dark:border-white/15 bg-white dark:bg-white/[0.05] px-2.5 py-1.5 text-[12px] text-[#1C1216] dark:text-white"
                />
                <input
                  type="text"
                  placeholder="Overlay line 2"
                  value={form.overlayLine2}
                  onChange={(e) => setForm((p) => ({ ...p, overlayLine2: e.target.value }))}
                  className="rounded-lg border border-[#DFCFD5] dark:border-white/15 bg-white dark:bg-white/[0.05] px-2.5 py-1.5 text-[12px] text-[#1C1216] dark:text-white"
                />
              </div>
              <div className="flex items-center justify-between gap-2 text-[12px]">
                <label className="inline-flex items-center gap-1.5 cursor-pointer text-[#4B353C] dark:text-white/80">
                  <input
                    type="checkbox"
                    checked={form.showOverlayText !== false}
                    onChange={(e) => setForm((p) => ({ ...p, showOverlayText: e.target.checked }))}
                    className="accent-[#9B1125]"
                  />
                  <span>Show overlay text</span>
                </label>
                <div className="flex items-center gap-1">
                  {VIDEO_OVERLAY_ACCENTS.map((accent) => (
                    <button
                      key={accent}
                      type="button"
                      onClick={() => setForm((p) => ({ ...p, overlayAccent: accent }))}
                      className={`px-2 py-0.5 rounded-full text-[11px] font-bold border capitalize cursor-pointer ${
                        form.overlayAccent === accent
                          ? 'bg-[#9B1125] text-white border-[#9B1125]'
                          : 'border-[#DCCBD1] dark:border-white/15 text-[#5D464E] dark:text-white/70'
                      }`}
                    >
                      {accent}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          <label className="block space-y-1">
            <span className="text-[12px] font-bold text-[#3A232B] dark:text-white/85">
              Story Description / Summary
            </span>
            <textarea
              rows={2}
              value={form.content}
              onChange={(e) => setForm((p) => ({ ...p, content: e.target.value }))}
              placeholder="Write a short description shown in the video player modal..."
              className="w-full rounded-xl border border-[#DFCFD5] dark:border-white/15 bg-white dark:bg-white/[0.05] px-3.5 py-2 text-[13px] text-[#1C1216] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#9B1125]/35"
            />
          </label>

          {/* Status Toggles + Featured Donor Card Options */}
          <div className="rounded-2xl border border-[#ECE0E4] dark:border-white/10 bg-[#FCF9FA] dark:bg-white/[0.03] p-4 space-y-3">
            <div className="flex flex-wrap items-center gap-4">
              <label className="inline-flex items-center gap-2 text-[12.5px] font-bold text-[#321E25] dark:text-white cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.isPublished !== false}
                  onChange={(e) => setForm((p) => ({ ...p, isPublished: e.target.checked }))}
                  className="accent-[#9B1125] w-4 h-4"
                />
                {form.isPublished !== false ? (
                  <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400">
                    <Eye className="w-3.5 h-3.5" /> Published (Public)
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 text-amber-700 dark:text-amber-400">
                    <EyeOff className="w-3.5 h-3.5" /> Draft (Hidden)
                  </span>
                )}
              </label>

              <label className="inline-flex items-center gap-2 text-[12.5px] font-bold text-[#321E25] dark:text-white cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.isFeaturedStory}
                  onChange={(e) => setForm((p) => ({ ...p, isFeaturedStory: e.target.checked }))}
                  className="accent-[#9B1125] w-4 h-4"
                />
                <span className="inline-flex items-center gap-1 text-[#9B1125] dark:text-[#FF8DA6]">
                  <Star className="w-3.5 h-3.5" /> Pin to Featured Donor Hero Card
                </span>
              </label>
            </div>

            {form.isFeaturedStory && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-[#ECE0E4] dark:border-white/10">
                <label className="block space-y-1 sm:col-span-2">
                  <span className="text-[11.5px] font-bold text-[#4B353C] dark:text-white/80">
                    Featured Quote
                  </span>
                  <input
                    type="text"
                    value={form.featuredQuote}
                    onChange={(e) => setForm((p) => ({ ...p, featuredQuote: e.target.value }))}
                    placeholder="রক্তদান শুধু দান নয়, এটা মানবতার দায়িত্ব।"
                    className="w-full rounded-xl border border-[#DFCFD5] dark:border-white/15 bg-white dark:bg-white/[0.05] px-3 py-1.5 text-[12.5px] text-[#1C1216] dark:text-white"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="text-[11.5px] font-bold text-[#4B353C] dark:text-white/80">
                    Donation Count Badge
                  </span>
                  <input
                    type="text"
                    value={form.featuredDonationLabel}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, featuredDonationLabel: e.target.value }))
                    }
                    placeholder="12+"
                    className="w-full rounded-xl border border-[#DFCFD5] dark:border-white/15 bg-white dark:bg-white/[0.05] px-3 py-1.5 text-[12.5px] text-[#1C1216] dark:text-white"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="text-[11.5px] font-bold text-[#4B353C] dark:text-white/80">
                    Card Button Label
                  </span>
                  <input
                    type="text"
                    value={form.featuredCtaLabel}
                    onChange={(e) => setForm((p) => ({ ...p, featuredCtaLabel: e.target.value }))}
                    placeholder="Watch His Story"
                    className="w-full rounded-xl border border-[#DFCFD5] dark:border-white/15 bg-white dark:bg-white/[0.05] px-3 py-1.5 text-[12.5px] text-[#1C1216] dark:text-white"
                  />
                </label>
                <div className="sm:col-span-2 flex items-center gap-2">
                  <input
                    type="text"
                    value={form.featuredPortraitUrl}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, featuredPortraitUrl: e.target.value }))
                    }
                    placeholder="Featured portrait URL (optional)"
                    className="flex-1 rounded-xl border border-[#DFCFD5] dark:border-white/15 bg-white dark:bg-white/[0.05] px-3 py-1.5 text-[12px] text-[#1C1216] dark:text-white"
                  />
                  <input
                    ref={portraitInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/gif"
                    className="hidden"
                    onChange={(e) => {
                      handleUpload('featuredPortraitUrl', e.target.files?.[0]);
                      e.target.value = '';
                    }}
                  />
                  <button
                    type="button"
                    disabled={uploading === 'featuredPortraitUrl'}
                    onClick={() => portraitInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#9B1125]/10 hover:bg-[#9B1125] text-[#9B1125] hover:text-white px-3 py-1.5 text-[12px] font-bold transition-colors cursor-pointer shrink-0 disabled:opacity-60"
                  >
                    {uploading === 'featuredPortraitUrl' ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Upload className="w-3.5 h-3.5" />
                    )}
                    <span>Upload Portrait</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="px-5 sm:px-6 py-3.5 border-t border-[#EFE3E6] dark:border-white/10 bg-[#FAF4F6] dark:bg-[#1E151B] flex flex-wrap items-center justify-between gap-3">
          <div>
            {story && !confirmDelete && (
              <button
                type="button"
                disabled={saving || deleting}
                onClick={() => setConfirmDelete(true)}
                className="inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-[12.5px] font-bold text-rose-700 dark:text-rose-300 hover:bg-rose-100 dark:hover:bg-rose-950/50 transition-colors cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Delete Story</span>
              </button>
            )}
            {story && confirmDelete && (
              <div className="flex items-center gap-2">
                <span className="text-[12px] font-bold text-rose-700 dark:text-rose-300">
                  Delete permanently?
                </span>
                <button
                  type="button"
                  disabled={deleting}
                  onClick={handleDelete}
                  className="inline-flex items-center gap-1 rounded-full bg-rose-700 hover:bg-rose-800 text-white px-3 py-1 text-[12px] font-bold cursor-pointer disabled:opacity-60"
                >
                  {deleting ? <Loader2 className="w-3 h-3 animate-spin" /> : null}
                  <span>Yes, Delete</span>
                </button>
                <button
                  type="button"
                  disabled={deleting}
                  onClick={() => setConfirmDelete(false)}
                  className="text-[12px] font-semibold text-[#5B444C] dark:text-white/70 px-2 py-1 cursor-pointer"
                >
                  No
                </button>
              </div>
            )}
          </div>

          <div className="flex items-center gap-2.5 ml-auto">
            <button
              type="button"
              disabled={saving || deleting}
              onClick={onClose}
              className="rounded-full px-4 py-2 text-[13px] font-semibold text-[#543A42] dark:text-white/80 hover:bg-[#EDE0E4] dark:hover:bg-white/10 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving || deleting || Boolean(uploading)}
              className="inline-flex items-center gap-2 rounded-full bg-[#9B1125] hover:bg-[#820E1F] text-white text-[13px] font-bold px-5 py-2 shadow-sm cursor-pointer disabled:opacity-60"
            >
              {saving ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Saving...</span>
                </>
              ) : (
                <>
                  <Check className="w-4 h-4" />
                  <span>{story ? 'Save Changes' : 'Publish Story'}</span>
                </>
              )}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
};
