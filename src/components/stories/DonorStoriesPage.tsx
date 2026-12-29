import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Camera,
  Clapperboard,
  Droplet,
  Eye,
  EyeOff,
  FileText,
  Heart,
  Pencil,
  Play,
  Plus,
  Settings,
  Share2,
  Star,
  Trash2,
} from 'lucide-react';
import type { CommunityPost, Donor, DonorStoriesHeroConfig } from '../../types';
import { DEFAULT_DONOR_STORIES_HERO } from '../../data/defaultSiteContent';
import type { VideoStoryPayload } from '../admin/DonorStoriesPanel';
import {
  buildFacebookSharerUrl,
  buildStoryShareUrl,
  formatCompactCount,
  getCombinedStoryCounts,
  normalizeVideoCategory,
  VIDEO_STORY_CATEGORIES,
} from '../../utils/youtubeUtils';
import {
  DONOR_STORIES_HERO_BG,
  FEATURED_DONOR_DEFAULT_PORTRAIT,
  resolveFeaturedDonorCard,
  resolveStoryThumbnailMeta,
} from '../../data/donorStoriesDefaults';
import {
  ExploreAllStoriesModal,
  VideoThumbnail,
} from '../community/SondhaniOriginalsSection';
import { ShareVideoFacebookModal } from './ShareVideoFacebookModal';
import { DonorStoriesPosterEditorModal } from './DonorStoriesPosterEditorModal';
import { DonorStoryItemModal } from './DonorStoryItemModal';
import { SubpageBackBar } from '../common/SmartBackNav';

interface DonorStoriesPageProps {
  posts: CommunityPost[];
  donors: Donor[];
  isExecutive: boolean;
  isSuperAdmin?: boolean;
  accessToken?: string | null;
  heroConfig?: DonorStoriesHeroConfig;
  onSaveHeroConfig?: (nextConfig: DonorStoriesHeroConfig) => Promise<{ ok: boolean; error?: string }>;
  onCreateVideoStory?: (payload: VideoStoryPayload) => Promise<{ ok: boolean; error?: string }>;
  onUpdateVideoStory?: (
    id: string,
    payload: Partial<VideoStoryPayload>
  ) => Promise<{ ok: boolean; error?: string }>;
  onDeleteVideoStory?: (id: string) => Promise<{ ok: boolean; error?: string }>;
  onNavigateTab: (tab: string) => void;
  onPlayStory: (story: CommunityPost) => void;
  onToggleLike: (storyId: string) => void;
  onOpenAdminStories?: () => void;
  onPreviewCustomVideo?: (videoId: string, title: string) => void;
  onNotify?: (msg: string) => void;
  backLabel?: string;
  onBack?: () => void;
}

const FILTER_TABS = ['All Stories', ...VIDEO_STORY_CATEGORIES] as const;

const CtaHandsDropEmblem: React.FC = () => (
  <svg viewBox="0 0 64 78" fill="none" className="w-[58px] h-[72px] shrink-0" aria-hidden="true">
    <path
      d="M32 3C32 3 9 30 9 47C9 59.7 19.3 70 32 70C44.7 70 55 59.7 55 47C55 30 32 3 32 3Z"
      fill="#C8102E"
    />
    {/* Soft inner heart */}
    <path
      d="M32 45C32 45 21 38.3 21 30.8C21 27.2 23.9 24.5 27.2 24.5C29.4 24.5 31.2 25.8 32 27.4C32.8 25.8 34.6 24.5 36.8 24.5C40.1 24.5 43 27.2 43 30.8C43 38.3 32 45 32 45Z"
      fill="#FFFFFF"
    />
    {/* Cradle hands curve at base */}
    <path
      d="M15.5 51.5C18.5 58 24.7 62.5 32 62.5C39.3 62.5 45.5 58 48.5 51.5"
      stroke="#FFFFFF"
      strokeWidth="3.6"
      strokeLinecap="round"
    />
    <path
      d="M19 46.5C21.5 51 25.7 55 32 55C38.3 55 42.5 51 45 46.5"
      stroke="#FCD2DA"
      strokeWidth="2.4"
      strokeLinecap="round"
      opacity="0.9"
    />
  </svg>
);

export const DonorStoriesPage: React.FC<DonorStoriesPageProps> = ({
  posts,
  donors,
  isExecutive,
  isSuperAdmin = false,
  accessToken,
  heroConfig,
  onSaveHeroConfig,
  onCreateVideoStory,
  onUpdateVideoStory,
  onDeleteVideoStory,
  onNavigateTab,
  onPlayStory,
  onToggleLike,
  onOpenAdminStories,
  onPreviewCustomVideo,
  onNotify,
  backLabel,
  onBack,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<string>('All Stories');
  const [exploreOpen, setExploreOpen] = useState(false);
  const [shareModalOpen, setShareModalOpen] = useState(false);
  const [posterEditorOpen, setPosterEditorOpen] = useState(false);
  const [posterEditorTab, setPosterEditorTab] = useState<'portrait' | 'hero' | 'content'>('portrait');
  const [storyModalOpen, setStoryModalOpen] = useState(false);
  const [editingStory, setEditingStory] = useState<CommunityPost | null>(null);
  const [confirmDeleteStoryId, setConfirmDeleteStoryId] = useState<string | null>(null);
  const [busyStoryId, setBusyStoryId] = useState<string | null>(null);
  const shareOrigin =
    typeof window !== 'undefined' ? window.location.origin : 'https://sondhani.org';

  const canManageStoriesInline = Boolean(
    isSuperAdmin && onCreateVideoStory && onUpdateVideoStory && onDeleteVideoStory
  );

  const publishedStories = useMemo(
    () =>
      posts.filter(
        (p) => p.postType === 'video_story' && p.isPublished !== false && Boolean(p.videoId)
      ),
    [posts]
  );

  const manageableStories = useMemo(
    () =>
      posts.filter(
        (p) =>
          p.postType === 'video_story' &&
          Boolean(p.videoId) &&
          (canManageStoriesInline || p.isPublished !== false)
      ),
    [posts, canManageStoriesInline]
  );

  const featuredStory = useMemo(() => {
    if (publishedStories.length === 0) return null;
    return publishedStories.find((s) => s.isFeaturedStory) ?? publishedStories[0];
  }, [publishedStories]);

  const featuredCard = useMemo(
    () => (featuredStory ? resolveFeaturedDonorCard(featuredStory, donors) : null),
    [featuredStory, donors]
  );

  const visibleGridStories = useMemo(() => {
    const source = canManageStoriesInline ? manageableStories : publishedStories;
    if (selectedCategory === 'All Stories') return source;
    return source.filter(
      (s) => normalizeVideoCategory(s.videoCategory) === selectedCategory
    );
  }, [canManageStoriesInline, manageableStories, publishedStories, selectedCategory]);

  const scrollToGrid = () => {
    const el = document.getElementById('donor-stories-grid');
    el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleLikeClick = (e: React.MouseEvent, storyId: string) => {
    e.stopPropagation();
    onToggleLike(storyId);
  };

  return (
    <div className="min-h-screen bg-white dark:bg-[#110B10] text-[#14121B] dark:text-white flex flex-col">
      {/* Full-Bleed Dark Maroon Podcast Hero */}
      <section className="relative w-full overflow-hidden bg-[#1B0409] min-h-[400px] lg:min-h-[460px] xl:min-h-[490px] mt-1.5">
        {/* Background studio podcast mic photo */}
        <img
          src={heroConfig?.heroBgUrl || DONOR_STORIES_HERO_BG}
          alt="SZMC doctor speaking into a podcast microphone for Sondhani Originals"
          className="absolute inset-0 w-full h-full object-cover pointer-events-none select-none"
          style={{
            objectPosition: `${heroConfig?.heroBgPosX ?? 56}% ${heroConfig?.heroBgPosY ?? 20}%`,
            transform: `scale(${heroConfig?.heroBgScale ?? 1}) scaleX(${heroConfig?.heroBgFlipX ? -1 : 1})`,
          }}
        />
        {/* Optional transparent PNG person cutout layered on the same studio background */}
        {heroConfig?.heroPersonOverlayUrl && (
          <img
            src={heroConfig.heroPersonOverlayUrl}
            alt="Featured speaker portrait overlay"
            className="absolute pointer-events-none select-none max-w-none h-[96%] w-auto object-contain"
            style={{
              left: `${heroConfig.heroPersonPosX ?? 64}%`,
              bottom: `${heroConfig.heroPersonPosY ?? 0}%`,
              transform: `translateX(-50%) scale(${heroConfig.heroPersonScale ?? 1}) scaleX(${heroConfig.heroPersonFlipX ? -1 : 1})`,
              transformOrigin: 'bottom center',
              filter: `brightness(${heroConfig.heroPersonBrightness ?? 1})`,
            }}
          />
        )}

        {/* Layered burgundy-maroon editorial scrims */}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-[linear-gradient(90deg,#1A0308_0%,rgba(44,5,14,0.92)_32%,rgba(74,9,24,0.52)_56%,rgba(88,12,28,0.42)_78%,rgba(104,16,35,0.68)_100%)] pointer-events-none"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-[linear-gradient(180deg,rgba(18,2,6,0.72)_0%,rgba(18,2,6,0.08)_28%,rgba(18,2,6,0.22)_72%,rgba(22,3,8,0.65)_100%)] pointer-events-none"
        />

        {/* Hero Content (Band B) */}
        <div className="relative z-10 max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-10 pt-8 pb-12 sm:pt-12 sm:pb-16 lg:pt-[52px] lg:pb-[60px] flex flex-col lg:flex-row lg:items-center justify-between gap-10 lg:gap-8">
          {/* Left Hero Stack */}
          <div className="max-w-[540px] space-y-4">
            <div className="flex flex-wrap items-center gap-3">
              {onBack && backLabel && (
                <SubpageBackBar
                  visible={true}
                  label={backLabel}
                  variant="overlay_dark"
                  onBack={onBack}
                />
              )}
              <div className="inline-flex items-center gap-2 rounded-full bg-[#9B1125]/92 border border-white/16 px-3.5 py-1.5 shadow-sm">
                <span className="w-4 h-4 rounded-[4px] bg-white text-[#9B1125] flex items-center justify-center">
                  <Play className="w-2.5 h-2.5 fill-[#9B1125] ml-[1px]" />
                </span>
                <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-white">
                  {heroConfig?.heroBadgeText || DEFAULT_DONOR_STORIES_HERO.heroBadgeText}
                </span>
              </div>
            </div>

            <div className="space-y-1.5">
              <h1 className="font-jakarta font-extrabold text-[46px] sm:text-[60px] xl:text-[68px] leading-[1.02] tracking-[-0.03em]">
                <span className="text-white">
                  {heroConfig?.heroTitleMain || DEFAULT_DONOR_STORIES_HERO.heroTitleMain}{' '}
                </span>
                <span className="text-[#F26472]">
                  {heroConfig?.heroTitleAccent || DEFAULT_DONOR_STORIES_HERO.heroTitleAccent}
                </span>
              </h1>
              <p className="font-jakarta font-bold text-[20px] sm:text-[24px] xl:text-[26px] text-white/95 tracking-[-0.015em] leading-snug">
                {heroConfig?.heroSubtitle || DEFAULT_DONOR_STORIES_HERO.heroSubtitle}
              </p>
            </div>

            <p className="text-[15.5px] sm:text-[17px] text-white/82 leading-[1.55] max-w-[430px]">
              {heroConfig?.heroDescription || DEFAULT_DONOR_STORIES_HERO.heroDescription}
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                type="button"
                onClick={scrollToGrid}
                className="inline-flex items-center gap-2.5 rounded-full bg-white hover:bg-rose-50 text-[#1E0A0F] font-bold text-[14px] px-5 py-3 shadow-[0_12px_30px_rgba(0,0,0,0.34)] transition-transform duration-200 hover:-translate-y-0.5 cursor-pointer"
              >
                <span className="w-6 h-6 rounded-full bg-[#B91026] text-white flex items-center justify-center shrink-0">
                  <Play className="w-3 h-3 fill-white ml-[1px]" />
                </span>
                <span>{heroConfig?.heroCtaLabel || DEFAULT_DONOR_STORIES_HERO.heroCtaLabel}</span>
                <ArrowRight className="w-4 h-4 text-[#1E0A0F]/75" />
              </button>

              {isExecutive && onOpenAdminStories && (
                <button
                  type="button"
                  onClick={onOpenAdminStories}
                  className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-white/82 hover:text-white underline underline-offset-4 cursor-pointer"
                >
                  <Settings className="w-3.5 h-3.5" />
                  <span>Manage Stories</span>
                </button>
              )}

              {isSuperAdmin && onSaveHeroConfig && (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      setPosterEditorTab('portrait');
                      setPosterEditorOpen(true);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-full bg-black/45 hover:bg-[#9B1125] backdrop-blur-md border border-white/28 text-white text-[12.5px] font-bold px-3.5 py-2 shadow-lg transition-colors cursor-pointer"
                    title="Super Admin: Replace or adjust poster person photo"
                  >
                    <Camera className="w-3.5 h-3.5" />
                    <span>Edit Poster Photo</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setPosterEditorTab('content');
                      setPosterEditorOpen(true);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-full bg-black/45 hover:bg-[#9B1125] backdrop-blur-md border border-white/28 text-white text-[12.5px] font-bold px-3.5 py-2 shadow-lg transition-colors cursor-pointer"
                    title="Super Admin: Edit all headings, text, buttons & links on this page"
                  >
                    <FileText className="w-3.5 h-3.5" />
                    <span>Edit Page Text &amp; Links</span>
                  </button>
                </>
              )}
            </div>
          </div>

          {/* Right Floating Frosted-Glass Featured Donor Card */}
          {featuredStory && featuredCard && (
            <div className="relative w-full max-w-[412px] lg:w-[404px] shrink-0 lg:mt-4">
              {/* Overlapping Top-Left Crimson Badge */}
              <div className="absolute -top-4 left-5 z-20 inline-flex items-center gap-1.5 rounded-full bg-[#B91026] text-white text-[12.5px] font-bold px-3.5 py-1.5 shadow-[0_8px_20px_rgba(185,16,38,0.5)]">
                <Star className="w-3.5 h-3.5 fill-white text-white" />
                <span>Featured Donor</span>
              </div>

              <div className="rounded-[22px] bg-[#6B2736]/46 backdrop-blur-xl border border-white/26 shadow-[0_24px_60px_rgba(0,0,0,0.42)] p-4 sm:p-5 pt-7">
                <div className="flex items-stretch gap-4 sm:gap-5">
                  {/* Vertical Portrait */}
                  <div className="relative group/portrait w-[126px] sm:w-[146px] min-h-[178px] sm:min-h-[198px] rounded-[14px] overflow-hidden shrink-0 border border-white/20 shadow-lg bg-[#2B0C14]">
                    <img
                      src={
                        heroConfig?.portraitUrl ||
                        featuredCard.portraitUrl ||
                        FEATURED_DONOR_DEFAULT_PORTRAIT
                      }
                      alt={featuredCard.name}
                      className="person-poster-image w-full h-full object-cover"
                      style={{
                        objectPosition: `${heroConfig?.portraitPosX ?? 50}% ${heroConfig?.portraitPosY ?? 0}%`,
                        transform: `scale(${heroConfig?.portraitScale ?? 1}) scaleX(${heroConfig?.portraitFlipX ? -1 : 1})`,
                        filter: `brightness(${heroConfig?.portraitBrightness ?? 1})`,
                      }}
                    />
                    {isSuperAdmin && onSaveHeroConfig && (
                      <button
                        type="button"
                        onClick={() => {
                          setPosterEditorTab('portrait');
                          setPosterEditorOpen(true);
                        }}
                        aria-label="Replace featured donor portrait"
                        className="absolute inset-x-1.5 bottom-1.5 inline-flex items-center justify-center gap-1 rounded-full bg-black/72 hover:bg-[#9B1125] backdrop-blur-md border border-white/28 text-white text-[10.5px] font-bold py-1 px-2 shadow-md transition-colors cursor-pointer"
                      >
                        <Camera className="w-3 h-3" />
                        <span>Edit Photo</span>
                      </button>
                    )}
                  </div>

                  {/* Right Details Stack */}
                  <div className="flex-1 min-w-0 flex flex-col justify-between text-white py-0.5">
                    <div>
                      <h2 className="font-jakarta text-[19px] sm:text-[20px] font-bold leading-tight text-white">
                        {featuredCard.name}
                      </h2>
                      <p className="text-[13px] text-white/82 font-medium mt-0.5">
                        {featuredCard.batch}
                      </p>

                      <div className="flex items-center gap-2 mt-3">
                        <Droplet className="w-5 h-5 text-[#E11D48] fill-[#E11D48] shrink-0" />
                        <div className="leading-none">
                          <span className="block text-[21px] font-extrabold tabular-nums text-white">
                            {featuredCard.donationLabel}
                          </span>
                          <span className="block text-[11.5px] font-medium text-white/80 mt-0.5">
                            Donations
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="my-2.5 space-y-1">
                      <p className="font-serif italic text-[14.5px] sm:text-[15px] leading-[1.45] text-white/95">
                        “{featuredCard.quote}”
                      </p>
                      <p className="text-[12.5px] text-white/82 font-medium">
                        {featuredCard.attribution}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => onPlayStory(featuredStory)}
                      className="w-fit inline-flex items-center gap-2 rounded-full bg-white hover:bg-rose-50 text-[#1E0A0F] font-bold text-[12.5px] px-4 py-2 shadow-[0_8px_20px_rgba(0,0,0,0.28)] transition-transform duration-200 hover:-translate-y-0.5 cursor-pointer"
                    >
                      <span className="w-4.5 h-4.5 rounded-full bg-[#B91026] text-white flex items-center justify-center shrink-0">
                        <Play className="w-2.5 h-2.5 fill-white ml-[1px]" />
                      </span>
                      <span>{featuredCard.ctaLabel}</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* BAND C: Pure White Gallery Canvas */}
      <main id="donor-stories-grid" className="flex-1 bg-white dark:bg-[#110B10]">
        <div className="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-10 py-8 sm:py-10">
          {/* Top Section Switcher: Sondhani Donor Stories | Community Feed */}
          <div className="mb-6 flex items-center justify-between flex-wrap gap-3">
            <div
              role="tablist"
              aria-label="Community section switcher"
              className="inline-flex flex-wrap items-center gap-1.5 p-1.5 rounded-2xl bg-[#F4F2F5] dark:bg-white/10 border border-[#EAECEF] dark:border-white/12 shadow-xs"
            >
              <button
                type="button"
                role="tab"
                aria-selected={true}
                className="inline-flex items-center gap-2 px-4 sm:px-5 py-2.5 rounded-xl text-xs sm:text-sm font-bold bg-[#B91026] text-white shadow-[0_6px_16px_rgba(185,16,38,0.28)] cursor-default whitespace-nowrap min-h-[42px]"
              >
                <Clapperboard className="w-4 h-4" />
                <span>{heroConfig?.galleryTabLabel || DEFAULT_DONOR_STORIES_HERO.galleryTabLabel}</span>
                {publishedStories.length > 0 && (
                  <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-white/20 text-white tabular-nums">
                    {publishedStories.length}
                  </span>
                )}
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {canManageStoriesInline && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingStory(null);
                    setStoryModalOpen(true);
                  }}
                  className="bg-[#9B1125] hover:bg-[#820E1F] text-white rounded-full px-4 py-2 text-xs sm:text-sm font-bold inline-flex items-center gap-1.5 shadow-sm transition-colors cursor-pointer whitespace-nowrap min-h-[40px]"
                >
                  <Plus className="w-4 h-4 shrink-0" />
                  <span>Add Story</span>
                </button>
              )}
              {heroConfig?.showShareButton !== false && (
                <button
                  type="button"
                  onClick={() => setShareModalOpen(true)}
                  className="bg-[#1877F2]/10 hover:bg-[#1877F2] text-[#1877F2] hover:text-white border border-[#1877F2]/25 rounded-full px-4 py-2 text-xs sm:text-sm font-bold inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap min-h-[40px]"
                >
                  <Share2 className="w-4 h-4 shrink-0" />
                  <span>
                    {heroConfig?.shareButtonLabel || DEFAULT_DONOR_STORIES_HERO.shareButtonLabel}
                  </span>
                </button>
              )}
            </div>
          </div>

          {/* Category Filter Bar */}
          <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
            <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar max-w-full">
              {FILTER_TABS.map((cat) => {
                const active = selectedCategory === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setSelectedCategory(cat)}
                    className={`shrink-0 rounded-full px-5 py-2 text-[13.5px] font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                      active
                        ? 'bg-[#B91026] text-white shadow-[0_6px_16px_rgba(185,16,38,0.28)]'
                        : 'bg-[#F1F2F4] dark:bg-white/10 text-[#2E2C36] dark:text-[#E5DCE1] hover:bg-[#E5E7EB] dark:hover:bg-white/16'
                    }`}
                  >
                    {cat}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => setExploreOpen(true)}
              className="inline-flex items-center gap-2 text-[13.5px] font-semibold text-[#181620] dark:text-white hover:text-[#B91026] dark:hover:text-[#FF8DA6] transition-colors whitespace-nowrap cursor-pointer shrink-0"
            >
              <span className="w-5 h-4 rounded-[4px] bg-[#B91026] text-white inline-flex items-center justify-center">
                <Play className="w-2.5 h-2.5 fill-white ml-[1px]" />
              </span>
              <span>
                {heroConfig?.viewAllButtonLabel || DEFAULT_DONOR_STORIES_HERO.viewAllButtonLabel}
              </span>
              <ArrowRight className="w-4 h-4 opacity-70" />
            </button>
          </div>

          {/* 3-Column Video Card Grid + Trailing Blush CTA Card */}
          {visibleGridStories.length === 0 ? (
            <div className="rounded-2xl border border-[#EAECEF] dark:border-white/10 bg-[#FAFAFC] dark:bg-[#191118] py-16 px-6 text-center space-y-3">
              <p className="font-jakarta text-lg font-bold text-[#181622] dark:text-white">
                No donor stories in “{selectedCategory}” yet
              </p>
              <p className="text-sm text-[#5B5D69] dark:text-[#BFAEB8]">
                Try switching categories or view all published Sondhani Originals.
              </p>
              <button
                type="button"
                onClick={() => setSelectedCategory('All Stories')}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#B91026] text-white text-sm font-semibold px-5 py-2.5 cursor-pointer hover:bg-[#9D0D20]"
              >
                Reset Filters
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {visibleGridStories.map((story) => {
                const thumbMeta = resolveStoryThumbnailMeta(story);
                const title = story.videoTitle || 'Donor Story';
                const seriesLabel = story.videoSeriesLabel || 'Donor Story';
                const speakerName = story.videoDonorName || story.authorName;
                const speakerBatch = story.videoDonorBatch || story.authorBatch;
                const isGroupLabel =
                  !speakerBatch ||
                  speakerBatch.toLowerCase() === 'szmc' ||
                  speakerName.toLowerCase().includes('students');
                const isLiked = Boolean(story.hasLiked || story.userReaction);

                return (
                  <article
                    key={story.id}
                    className="group rounded-[16px] bg-white dark:bg-[#191118] border border-[#EAECEF] dark:border-white/10 shadow-[0_2px_12px_rgba(15,10,20,0.04)] hover:shadow-[0_14px_30px_-10px_rgba(15,10,20,0.14)] hover:-translate-y-0.5 transition-all duration-200 overflow-hidden flex flex-col"
                  >
                    {/* Clickable 16:9 Thumbnail */}
                    <button
                      type="button"
                      onClick={() => onPlayStory(story)}
                      aria-label={`Play ${title}`}
                      className="relative aspect-video w-full block cursor-pointer focus:outline-none"
                    >
                      <VideoThumbnail
                        customThumbnailUrl={thumbMeta.src}
                        videoId={story.videoId}
                        title={title}
                        objectPosition={thumbMeta.objectPosition}
                        mirrorX={thumbMeta.mirrorX}
                        overlayLine1={story.overlayLine1}
                        overlayLine2={story.overlayLine2}
                        overlayAccent={story.overlayAccent}
                        showOverlayText={story.showOverlayText}
                        duration={story.videoDuration}
                        className="w-full h-full"
                        imgClassName="transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                      />
                      {/* Centered Translucent Dark Circular Play Button */}
                      <span
                        aria-hidden="true"
                        className="absolute inset-0 flex items-center justify-center z-10"
                      >
                        <span className="w-12 h-12 sm:w-14 sm:h-14 rounded-full bg-black/55 backdrop-blur-[2px] border border-white/25 group-hover:bg-[#B91026] text-white flex items-center justify-center shadow-[0_8px_24px_rgba(0,0,0,0.42)] transition-all duration-200 group-hover:scale-110">
                          <Play className="w-5 h-5 sm:w-6 sm:h-6 fill-white ml-0.5" />
                        </span>
                      </span>
                    </button>

                    {/* Card Body */}
                    <div className="p-4 flex-1 flex flex-col justify-between gap-2.5">
                      <div>
                        <button
                          type="button"
                          onClick={() => onPlayStory(story)}
                          className="text-left block w-full cursor-pointer"
                        >
                          <h3 className="font-jakarta text-[16px] font-bold text-[#14121B] dark:text-white leading-snug line-clamp-1 group-hover:text-[#B91026] dark:group-hover:text-[#FF8DA6] transition-colors">
                            <span>{title}</span>
                            <span className="mx-1.5 font-normal text-[#B4B8C4] dark:text-white/30">
                              |
                            </span>
                            <span className="font-bold">{seriesLabel}</span>
                          </h3>
                        </button>
                        <p className="text-[13px] text-[#5B5D69] dark:text-[#BFAEB8] mt-0.5 truncate">
                          <span className="font-semibold text-[#23202E] dark:text-[#EDE2E8]">
                            {speakerName}
                          </span>
                          {!isGroupLabel && (
                            <>
                              <span aria-hidden="true" className="mx-1.5 opacity-60">
                                •
                              </span>
                              <span className="tabular-nums">{speakerBatch}</span>
                            </>
                          )}
                        </p>
                      </div>

                      {/* Bottom Row: Views | Likes  +  Watch Now → */}
                      {(() => {
                        const counts = getCombinedStoryCounts(story);
                        const viewsTooltip = counts.youtubeStatsSynced
                          ? `${counts.totalViews.toLocaleString()} total (${counts.youtubeViews.toLocaleString()} YouTube + ${counts.websiteViews.toLocaleString()} website)`
                          : `${counts.totalViews.toLocaleString()} website views`;
                        const likesTooltip = counts.youtubeStatsSynced
                          ? `${counts.totalLikes.toLocaleString()} total (${counts.youtubeLikes.toLocaleString()} YouTube + ${counts.websiteLikes.toLocaleString()} website)`
                          : `${counts.totalLikes.toLocaleString()} website likes`;
                        return (
                          <div className="flex items-center justify-between gap-2 pt-1">
                            <div className="flex items-center gap-2 text-[12.5px] text-[#5B5D69] dark:text-[#BFAEB8] tabular-nums min-w-0">
                              <span
                                className="inline-flex items-center gap-1 whitespace-nowrap"
                                title={viewsTooltip}
                              >
                                <Eye className="w-3.5 h-3.5 opacity-75 shrink-0" />
                                <span>{formatCompactCount(counts.totalViews)} views</span>
                              </span>
                              <span aria-hidden="true" className="text-[#D4D7DF] dark:text-white/20">
                                |
                              </span>
                              <button
                                type="button"
                                onClick={(e) => handleLikeClick(e, story.id)}
                                aria-label={isLiked ? 'Unlike story' : 'Like story'}
                                title={likesTooltip}
                                className={`inline-flex items-center gap-1 whitespace-nowrap transition-colors cursor-pointer ${
                                  isLiked
                                    ? 'text-[#B91026] dark:text-[#FF8DA6] font-semibold'
                                    : 'hover:text-[#B91026] dark:hover:text-[#FF8DA6]'
                                }`}
                              >
                                <Heart
                                  className={`w-3.5 h-3.5 shrink-0 ${
                                    isLiked
                                      ? 'fill-[#B91026] text-[#B91026] dark:fill-[#FF8DA6] dark:text-[#FF8DA6]'
                                      : 'fill-[#6D7180]/30 text-[#6D7180] dark:text-[#BFAEB8]'
                                  }`}
                                />
                                <span>{formatCompactCount(counts.totalLikes)} likes</span>
                              </button>
                            </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <a
                            href={buildFacebookSharerUrl(buildStoryShareUrl(shareOrigin, story.id))}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={(e) => e.stopPropagation()}
                            aria-label="Share on Facebook"
                            title="Share on Facebook"
                            className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-[#1877F2]/10 hover:bg-[#1877F2] text-[#1877F2] hover:text-white transition-colors shrink-0"
                          >
                            <Share2 className="w-3.5 h-3.5" />
                          </a>
                          <button
                            type="button"
                            onClick={() => onPlayStory(story)}
                            className="inline-flex items-center gap-1.5 rounded-full bg-[#FCECEF] dark:bg-[#B91026]/22 text-[#B91026] dark:text-[#FF95A8] hover:bg-[#B91026] hover:text-white font-semibold text-[12.5px] px-3.5 py-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                          >
                            <span>Watch Now</span>
                            <ArrowRight className="w-3.5 h-3.5" />
                          </button>
                        </div>
                          </div>
                        );
                      })()}

                      {/* Super Admin Per-Card Edit / Feature / Publish / Delete Strip */}
                      {canManageStoriesInline && (
                        <div className="flex flex-wrap items-center justify-between gap-1.5 pt-2 mt-1 border-t border-[#ECEEF2] dark:border-white/10">
                          <div className="flex items-center gap-1">
                            {story.isPublished === false && (
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300">
                                Draft
                              </span>
                            )}
                            {story.isFeaturedStory && (
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-100 text-[#9B1125] dark:bg-rose-500/20 dark:text-rose-300 inline-flex items-center gap-0.5">
                                <Star className="w-2.5 h-2.5 fill-current" /> Featured
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-1 ml-auto">
                            <button
                              type="button"
                              onClick={() => {
                                setEditingStory(story);
                                setStoryModalOpen(true);
                              }}
                              className="inline-flex items-center gap-1 rounded-lg bg-[#F4F2F5] dark:bg-white/10 hover:bg-[#9B1125] hover:text-white text-[#2E2228] dark:text-white/90 text-[11px] font-bold px-2.5 py-1 transition-colors cursor-pointer"
                              title="Edit link, thumbnail & details"
                            >
                              <Pencil className="w-3 h-3" />
                              <span>Edit</span>
                            </button>
                            <button
                              type="button"
                              disabled={busyStoryId === story.id}
                              onClick={async () => {
                                if (!onUpdateVideoStory) return;
                                setBusyStoryId(story.id);
                                try {
                                  await onUpdateVideoStory(story.id, {
                                    isFeaturedStory: !story.isFeaturedStory,
                                  });
                                } finally {
                                  setBusyStoryId(null);
                                }
                              }}
                              className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                                story.isFeaturedStory
                                  ? 'bg-rose-100 text-[#9B1125] dark:bg-rose-500/20 dark:text-rose-300'
                                  : 'bg-[#F4F2F5] dark:bg-white/10 text-[#4B3A42] dark:text-white/75 hover:bg-rose-100 hover:text-[#9B1125]'
                              }`}
                              title={story.isFeaturedStory ? 'Unpin from hero' : 'Pin to hero Featured Donor card'}
                            >
                              <Star className={`w-3.5 h-3.5 ${story.isFeaturedStory ? 'fill-current' : ''}`} />
                            </button>
                            <button
                              type="button"
                              disabled={busyStoryId === story.id}
                              onClick={async () => {
                                if (!onUpdateVideoStory) return;
                                setBusyStoryId(story.id);
                                try {
                                  await onUpdateVideoStory(story.id, {
                                    isPublished: story.isPublished === false,
                                  });
                                } finally {
                                  setBusyStoryId(null);
                                }
                              }}
                              className="p-1.5 rounded-lg bg-[#F4F2F5] dark:bg-white/10 text-[#4B3A42] dark:text-white/75 hover:bg-emerald-100 hover:text-emerald-700 transition-colors cursor-pointer"
                              title={story.isPublished === false ? 'Publish story' : 'Hide as draft'}
                            >
                              {story.isPublished === false ? (
                                <Eye className="w-3.5 h-3.5" />
                              ) : (
                                <EyeOff className="w-3.5 h-3.5" />
                              )}
                            </button>
                            {confirmDeleteStoryId === story.id ? (
                              <div className="flex items-center gap-1">
                                <button
                                  type="button"
                                  disabled={busyStoryId === story.id}
                                  onClick={async () => {
                                    if (!onDeleteVideoStory) return;
                                    setBusyStoryId(story.id);
                                    try {
                                      const res = await onDeleteVideoStory(story.id);
                                      if (res.ok) setConfirmDeleteStoryId(null);
                                    } finally {
                                      setBusyStoryId(null);
                                    }
                                  }}
                                  className="px-2 py-1 rounded-lg bg-rose-700 hover:bg-rose-800 text-white text-[10.5px] font-bold cursor-pointer"
                                >
                                  Confirm
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteStoryId(null)}
                                  className="px-1.5 py-1 text-[10.5px] font-semibold text-[#5B4D54] dark:text-white/70 cursor-pointer"
                                >
                                  Cancel
                                </button>
                              </div>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteStoryId(story.id)}
                                className="p-1.5 rounded-lg bg-[#F4F2F5] dark:bg-white/10 text-[#4B3A42] dark:text-white/75 hover:bg-rose-100 hover:text-rose-700 transition-colors cursor-pointer"
                                title="Delete story"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  </article>
                );
              })}

              {/* Trailing Soft-Blush Promo CTA Card */}
              {heroConfig?.showBottomCtaCard !== false && (
                <div className="relative rounded-[16px] overflow-hidden border border-[#F5D3DC] dark:border-[#9E3552]/35 bg-[linear-gradient(135deg,#FDEEF1_0%,#FADDE4_52%,#FCE8EE_100%)] dark:bg-[linear-gradient(135deg,#251118_0%,#341420_55%,#231018_100%)] p-6 sm:p-7 flex flex-col justify-between min-h-[268px] shadow-[0_2px_12px_rgba(185,16,38,0.06)]">
                  {isSuperAdmin && onSaveHeroConfig && (
                    <button
                      type="button"
                      onClick={() => {
                        setPosterEditorTab('content');
                        setPosterEditorOpen(true);
                      }}
                      className="absolute top-3 right-3 z-20 inline-flex items-center gap-1 rounded-full bg-white/85 hover:bg-[#9B1125] hover:text-white text-[#6A1627] text-[11px] font-bold px-2.5 py-1 shadow-sm border border-[#EAC5CE] transition-colors cursor-pointer"
                      title="Edit or hide this promo card"
                    >
                      <Pencil className="w-3 h-3" />
                      <span>Edit Card</span>
                    </button>
                  )}

                  {/* Faint ECG heartbeat line looping into a heart at bottom-right */}
                  <svg
                    viewBox="0 0 380 120"
                    fill="none"
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-0 bottom-0 w-full h-[112px] text-[#E68A9E]/55 dark:text-[#FF8DA6]/25"
                  >
                    <path
                      d="M0 98 L62 98 C98 98 118 82 146 82 C178 82 204 96 244 96 L284 96 C296 96 300 84 300 72 C300 54 278 48 278 66 C278 78 292 88 308 98 C324 88 338 78 338 66 C338 48 316 54 316 72 C316 84 322 96 336 96 L380 96"
                      stroke="currentColor"
                      strokeWidth="2.4"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>

                  <div className="relative z-10 flex items-start gap-4">
                    <CtaHandsDropEmblem />
                    <div className="space-y-1.5 pt-1">
                      <h3 className="font-jakarta font-extrabold text-[22px] sm:text-[24px] leading-[1.18] tracking-[-0.02em] text-[#171219] dark:text-white">
                        {heroConfig?.bottomCtaHeading || DEFAULT_DONOR_STORIES_HERO.bottomCtaHeading}
                      </h3>
                      <p className="text-[13.5px] font-bold text-[#2D2026] dark:text-[#F4D9E0]">
                        {heroConfig?.bottomCtaSubheading ||
                          DEFAULT_DONOR_STORIES_HERO.bottomCtaSubheading}
                      </p>
                      <p className="text-[13.5px] text-[#5C4951] dark:text-[#CEBAC1] leading-snug">
                        {heroConfig?.bottomCtaDescription ||
                          DEFAULT_DONOR_STORIES_HERO.bottomCtaDescription}
                      </p>
                    </div>
                  </div>

                  <div className="relative z-10 pt-6">
                    {heroConfig?.bottomCtaExternalUrl &&
                    /^https?:\/\//i.test(heroConfig.bottomCtaExternalUrl) ? (
                      <a
                        href={heroConfig.bottomCtaExternalUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-2 rounded-full bg-[#B91026] hover:bg-[#9D0D20] text-white font-bold text-[14.5px] px-6 py-3 shadow-[0_10px_24px_rgba(185,16,38,0.34)] transition-transform duration-200 hover:-translate-y-0.5"
                      >
                        <span>
                          {heroConfig?.bottomCtaButtonLabel ||
                            DEFAULT_DONOR_STORIES_HERO.bottomCtaButtonLabel}
                        </span>
                        <ArrowRight className="w-4 h-4" />
                      </a>
                    ) : (
                      <button
                        type="button"
                        onClick={() =>
                          onNavigateTab(
                            heroConfig?.bottomCtaTargetTab ||
                              DEFAULT_DONOR_STORIES_HERO.bottomCtaTargetTab
                          )
                        }
                        className="inline-flex items-center gap-2 rounded-full bg-[#B91026] hover:bg-[#9D0D20] text-white font-bold text-[14.5px] px-6 py-3 shadow-[0_10px_24px_rgba(185,16,38,0.34)] transition-transform duration-200 hover:-translate-y-0.5 cursor-pointer"
                      >
                        <span>
                          {heroConfig?.bottomCtaButtonLabel ||
                            DEFAULT_DONOR_STORIES_HERO.bottomCtaButtonLabel}
                        </span>
                        <ArrowRight className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </main>

      <ExploreAllStoriesModal
        open={exploreOpen}
        stories={publishedStories}
        onClose={() => setExploreOpen(false)}
        onPlayStory={onPlayStory}
      />

      <ShareVideoFacebookModal
        open={shareModalOpen}
        onClose={() => setShareModalOpen(false)}
        onPreviewVideo={(videoId, title) => onPreviewCustomVideo?.(videoId, title)}
        onNotify={onNotify}
      />

      {isSuperAdmin && onSaveHeroConfig && (
        <DonorStoriesPosterEditorModal
          open={posterEditorOpen}
          initialTab={posterEditorTab}
          config={heroConfig}
          defaultPortraitUrl={featuredCard?.portraitUrl || FEATURED_DONOR_DEFAULT_PORTRAIT}
          featuredName={featuredCard?.name || 'Dr. Tanim Ahmed'}
          featuredBatch={featuredCard?.batch || 'MBBS Batch 60'}
          featuredDonationLabel={featuredCard?.donationLabel || '12+'}
          featuredQuote={featuredCard?.quote || 'রক্তদান শুধু দান নয়, এটা মানবতার দায়িত্ব।'}
          featuredAttribution={featuredCard?.attribution || '— Dr. Tanim Ahmed'}
          featuredCtaLabel={featuredCard?.ctaLabel || 'Watch His Story'}
          accessToken={accessToken}
          onClose={() => setPosterEditorOpen(false)}
          onSave={onSaveHeroConfig}
        />
      )}

      {canManageStoriesInline && onCreateVideoStory && onUpdateVideoStory && onDeleteVideoStory && (
        <DonorStoryItemModal
          open={storyModalOpen}
          story={editingStory}
          accessToken={accessToken}
          onClose={() => {
            setStoryModalOpen(false);
            setEditingStory(null);
          }}
          onCreate={onCreateVideoStory}
          onUpdate={onUpdateVideoStory}
          onDelete={onDeleteVideoStory}
        />
      )}
    </div>
  );
};
