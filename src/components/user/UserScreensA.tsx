import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Bell,
  Camera,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  Crown,
  Eye,
  Film,
  Heart,
  Image as ImageIcon,
  MapPin,
  Menu,
  MessageCircle,
  Mic,
  MoreHorizontal,
  MoreVertical,
  Phone,
  Play,
  Plus,
  Radio,
  Search,
  Send,
  ShieldAlert,
  Smile,
  Upload,
  UserPlus,
  Users,
  Video,
  X,
} from 'lucide-react';
import homeBannerAsset from '../../assets/images/skp_home_banner_1798532592018.jpg';
import kurtiAsset from '../../assets/images/skp_kurti_product_1798532591783.jpg';
import frockAsset from '../../assets/images/skp_frock_product_1798532591916.jpg';
import { useAdmin } from '../../context/AdminContext';
import { apiRequest } from '../../lib/adminStore';
import type { ReelRecord, UserRecord } from '../../types/admin';

export type SkpScreen =
  | 'home'
  | 'create-post'
  | 'upload-reel'
  | 'shopping'
  | 'gaming'
  | 'reels'
  | 'messages'
  | 'notifications'
  | 'profile';

export const SKP_HEADER_GRADIENT = 'bg-gradient-to-br from-[#7C3AED] to-[#EC4899]';
export const SKP_ICON = '/pwa-192x192.png';
export const HOME_BANNER_IMG = homeBannerAsset;

export interface ChatPeer {
  id: string;
  name: string;
  initials: string;
}

export interface ChatConversation {
  id: string;
  peerId: string;
  name: string;
  last: string;
  time: string;
  unread: number;
  online: boolean;
  initials: string;
}

export interface ChatMessage {
  id: string;
  me: boolean;
  text: string;
  time: string;
}

export interface FeedPost {
  id: string;
  authorId: string;
  authorName: string;
  authorGender: 'Female' | 'Male';
  verified: boolean;
  time: string;
  privacy: 'Public' | 'Followers' | 'Only Me';
  location?: string;
  feeling?: string;
  caption: string;
  images: string[];
  likes: number;
  myReaction: string | null;
  comments: string[];
  boosted?: boolean;
}

const LIVE_HOSTS = [
  { id: 'u-tanha', name: 'Tanha', fullName: 'Tanha Akter', viewers: '1.8K', color: 'from-pink-500 to-rose-500', initials: 'TA' },
  { id: 'u-riya', name: 'Riya', fullName: 'Riya Islam', viewers: '2.1K', color: 'from-violet-500 to-fuchsia-500', initials: 'RI' },
  { id: 'u-ayesha', name: 'Ayesha', fullName: 'Ayesha Siddika', viewers: '890', color: 'from-fuchsia-500 to-pink-500', initials: 'AS' },
  { id: 'u-nusrat', name: 'Nusrat', fullName: 'Nusrat Jahan', viewers: '1.2K', color: 'from-purple-600 to-pink-500', initials: 'NJ' },
  { id: 'u-tisha', name: 'Tisha', fullName: 'Tisha Rahman', viewers: '980', color: 'from-rose-500 to-orange-400', initials: 'TR' },
  { id: 'u-mim', name: 'Mim', fullName: 'Mim Akter', viewers: '750', color: 'from-indigo-500 to-purple-500', initials: 'MA' },
];

const REACTIONS = [
  { id: 'Like', label: 'Like', emoji: '👍' },
  { id: 'Love', label: 'Love', emoji: '❤️' },
  { id: 'Haha', label: 'Haha', emoji: '😂' },
  { id: 'Wow', label: 'Wow', emoji: '😮' },
  { id: 'Sad', label: 'Sad', emoji: '😢' },
  { id: 'Angry', label: 'Angry', emoji: '😡' },
];

export const INITIAL_POSTS: FeedPost[] = [
  {
    id: 'p-1',
    authorId: 'u-tanha',
    authorName: 'Tanha Akter',
    authorGender: 'Female',
    verified: true,
    time: '2 hours ago',
    privacy: 'Public',
    location: 'Dhaka, Bangladesh',
    caption: 'Beautiful life, beautiful people',
    images: [HOME_BANNER_IMG, kurtiAsset],
    likes: 1200,
    myReaction: null,
    comments: ['Lovely shots!', 'Amazing vibe!'],
    boosted: true,
  },
  {
    id: 'p-2',
    authorId: 'u-riya',
    authorName: 'Riya Islam',
    authorGender: 'Female',
    verified: true,
    time: '4 hours ago',
    privacy: 'Public',
    feeling: 'Happy',
    caption: 'Weekend style check! New embroidered outfits just arrived inside SKP Boutique.',
    images: [frockAsset],
    likes: 684,
    myReaction: null,
    comments: ['So cute!'],
  },
];

export const INITIAL_REELS: ReelRecord[] = [
  {
    id: 'reel-1',
    authorId: 'u-tanha',
    authorName: 'Tanha Akter',
    authorGender: 'Female',
    verified: true,
    caption: 'New look, new vibe',
    tags: 'Fashion · Lifestyle · Dreamer',
    videoUrl: '',
    posterUrl: kurtiAsset,
    likes: 45200,
    likedByMe: false,
    views: 128000,
    comments: ['Gorgeous style!', 'Love this outfit!'],
    createdAt: new Date(Date.now() - 3600_000 * 3).toISOString(),
  },
  {
    id: 'reel-2',
    authorId: 'u-riya',
    authorName: 'Riya Islam',
    authorGender: 'Female',
    verified: true,
    caption: 'Fresh festive collection reveal',
    tags: 'Boutique · Trending · SKP',
    videoUrl: '',
    posterUrl: frockAsset,
    likes: 18400,
    likedByMe: false,
    views: 64200,
    comments: ['Where can I order this?'],
    createdAt: new Date(Date.now() - 3600_000 * 8).toISOString(),
  },
];

export const INITIAL_CONVERSATIONS: ChatConversation[] = [
  { id: 'c-u-tanha', peerId: 'u-tanha', name: 'Tanha Akter', last: "Sure, let's talk later", time: '2m', unread: 3, online: true, initials: 'TA' },
  { id: 'c-u-riya', peerId: 'u-riya', name: 'Riya Islam', last: 'Voice message 0:15', time: '1h', unread: 0, online: true, initials: 'RI' },
  { id: 'c-u-ayesha', peerId: 'u-ayesha', name: 'Ayesha Siddika', last: 'Sent a gift', time: '3h', unread: 1, online: true, initials: 'AS' },
  { id: 'c-u-nusrat', peerId: 'u-nusrat', name: 'Nusrat Jahan', last: 'Image', time: 'Yesterday', unread: 0, online: true, initials: 'NJ' },
  { id: 'c-u-tisha', peerId: 'u-tisha', name: 'Tisha Rahman', last: 'Thanks!', time: '2d', unread: 0, online: true, initials: 'TR' },
];

export const INITIAL_THREADS: Record<string, ChatMessage[]> = {
  'c-u-tanha': [{ id: 'm1', me: false, text: "Hey! Sure, let's talk later", time: '9:39 AM' }],
  'c-u-riya': [{ id: 'm2', me: false, text: 'Thanks for checking out my latest outfit!', time: '1h ago' }],
  'c-u-ayesha': [{ id: 'm3', me: false, text: 'Hope you are having a great day!', time: '3h ago' }],
};

function makeInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  return name.slice(0, 2).toUpperCase() || 'SK';
}

// ============================================================================
// HOME SCREEN (Female & Male — compact buttons/live cards, direct post DM)
// ============================================================================

export const HomeScreen: React.FC<{
  user: UserRecord;
  updateUser: (patch: Partial<UserRecord>) => void;
  onNavigate: (s: SkpScreen) => void;
  onOpenChatWith: (peer: ChatPeer) => void;
  onOpenMenu: () => void;
  unreadNotifs: number;
  posts: FeedPost[];
  setPosts: React.Dispatch<React.SetStateAction<FeedPost[]>>;
}> = ({ user, updateUser, onNavigate, onOpenChatWith, onOpenMenu, unreadNotifs, posts, setPosts }) => {
  const { settings, toast } = useAdmin();
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [reactionPickerPost, setReactionPickerPost] = useState<string | null>(null);
  const [openCommentsPost, setOpenCommentsPost] = useState<string | null>(null);
  const [commentText, setCommentText] = useState('');
  const [activeLiveHost, setActiveLiveHost] = useState<(typeof LIVE_HOSTS)[number] | null>(null);
  const [feedLimit, setFeedLimit] = useState(15);

  const isFemale = user.gender === 'Female';
  const b = settings.branding;
  const activeBanner = settings.home.banners.find((bn) => bn.active && bn.imageUrl);

  // Male Home shows FEMALE creator posts ONLY
  const visiblePosts = posts
    .filter((p) => (isFemale ? true : p.authorGender === 'Female'))
    .filter(
      (p) =>
        !searchQuery.trim() ||
        p.authorName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        p.caption.toLowerCase().includes(searchQuery.toLowerCase()),
    );

  const setReaction = (postId: string, reactionId: string) => {
    setPosts((prev) =>
      prev.map((p) => {
        if (p.id !== postId) return p;
        const already = p.myReaction === reactionId;
        return {
          ...p,
          myReaction: already ? null : reactionId,
          likes: already ? p.likes - 1 : p.myReaction ? p.likes : p.likes + 1,
        };
      }),
    );
    setReactionPickerPost(null);
  };

  const submitComment = async (postId: string) => {
    const raw = commentText.trim();
    if (!raw) return;
    let finalComment = raw;
    try {
      const scan = await apiRequest<{
        flagged: boolean;
        flags: string[];
        sanitizedText: string;
        warnings: number;
      }>('/api/content/scan', {
        method: 'POST',
        body: JSON.stringify({
          text: raw,
          previousWarnings: user.warnings,
          rules: {
            ...settings.contentDetection,
            blockedLanguages: settings.languageFilter.blockedLanguages,
          },
        }),
      });
      if (scan.flagged) {
        updateUser({ warnings: scan.warnings });
        finalComment = scan.sanitizedText;
        toast(`Warning ${scan.warnings}/${settings.contentDetection.maxWarnings}: ${scan.flags.join(', ')}`, 'error');
      }
    } catch {
      // Allow local fallback if scanner unreachable
    }
    setPosts((prev) =>
      prev.map((p) =>
        p.id === postId ? { ...p, comments: [...p.comments, `${user.displayName}: ${finalComment}`] } : p,
      ),
    );
    setCommentText('');
  };

  return (
    <div className="min-h-full bg-[#FDF2F8] dark:bg-slate-950">
      {/* Header */}
      <header className={`${SKP_HEADER_GRADIENT} sticky top-0 z-20 h-[45px] px-3.5 py-2.5 text-white shadow-sm`}>
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <img src={b.appLogoUrl || SKP_ICON} alt={b.appName} className="h-7 w-7 rounded-lg object-cover shrink-0 shadow-xs" />
            <div className="leading-tight truncate">
              <div className="font-display text-[15px] font-extrabold tracking-tight leading-none">{b.appName}</div>
              <div className="mt-0.5 text-[10px] font-medium text-pink-100 truncate">{b.tagline}</div>
            </div>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => setSearchOpen((v) => !v)}
              className="flex h-8 w-8 items-center justify-center rounded-full hover:bg-white/15 cursor-pointer"
              aria-label="Search"
            >
              <Search className="h-[17px] w-[17px]" />
            </button>
            <button
              type="button"
              onClick={() => onNavigate('notifications')}
              className="relative flex h-8 w-8 items-center justify-center rounded-full hover:bg-white/15 cursor-pointer"
              aria-label="Notifications"
            >
              <Bell className="h-[17px] w-[17px]" />
              {unreadNotifs > 0 && (
                <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-amber-400 ring-1 ring-white" />
              )}
            </button>
            <button
              type="button"
              onClick={() => onNavigate('messages')}
              className="flex h-8 w-8 items-center justify-center rounded-full hover:bg-white/15 cursor-pointer"
              aria-label="Messages"
            >
              <MessageCircle className="h-[17px] w-[17px]" />
            </button>
            <button
              type="button"
              onClick={onOpenMenu}
              className="flex h-8 w-8 items-center justify-center rounded-full hover:bg-white/15 cursor-pointer"
              aria-label="Menu"
            >
              <Menu className="h-[18px] w-[18px]" />
            </button>
          </div>
        </div>

        {searchOpen && (
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search creators or posts…"
            className="mt-2 w-full rounded-full bg-white/95 px-3.5 py-1.5 text-xs text-slate-900 placeholder:text-slate-400 outline-none"
          />
        )}
      </header>

      <div className="space-y-2.5 px-3 pt-2.5 pb-4">
        {/* Compact Create Post & Upload Reel buttons (~30% smaller) — Female ONLY */}
        {isFemale && (
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => onNavigate('create-post')}
              className="flex items-center justify-center gap-1 rounded-full bg-[#7C3AED] px-3 py-1.5 text-[11px] font-bold text-white shadow-xs hover:bg-[#6D28D9] cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" /> Create Post
            </button>
            <button
              type="button"
              onClick={() => onNavigate('upload-reel')}
              className="flex items-center justify-center gap-1 rounded-full bg-[#EC4899] px-3 py-1.5 text-[11px] font-bold text-white shadow-xs hover:bg-[#DB2777] cursor-pointer"
            >
              <Film className="h-3.5 w-3.5" /> Upload Reel
            </button>
          </div>
        )}

        {/* Six Compact Circular LIVE Female Avatars Row (~20% smaller, balanced spacing) */}
        {settings.home.showLiveAvatars && (
          <div className="flex items-start justify-between gap-2 overflow-x-auto rounded-2xl bg-white px-2.5 py-2.5 shadow-xs dark:bg-slate-900">
            {LIVE_HOSTS.map((host) => (
              <button
                key={host.id}
                type="button"
                onClick={() => setActiveLiveHost(host)}
                className="flex shrink-0 flex-col items-center gap-0.5 cursor-pointer"
              >
                <div className="relative">
                  <div className={`flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br ${host.color} p-[2px] ring-1 ring-pink-200`}>
                    <div className="flex h-full w-full items-center justify-center rounded-full bg-white text-[10px] font-extrabold text-[#4C1D95] dark:bg-slate-900 dark:text-pink-200">
                      {host.initials}
                    </div>
                  </div>
                  <span className="absolute -bottom-1 left-1/2 -translate-x-1/2 rounded-full bg-[#EF4444] px-1 py-[0.5px] text-[7px] font-bold uppercase tracking-wider text-white ring-1 ring-white dark:ring-slate-900">
                    LIVE
                  </span>
                </div>
                <span className="mt-1 text-[9.5px] font-semibold leading-tight text-slate-800 dark:text-slate-200">
                  {host.name}
                </span>
                <span className="text-[8.5px] font-mono text-slate-400 tabular-nums">{host.viewers}</span>
              </button>
            ))}
          </div>
        )}

        {/* Promo Banner — keeps existing Pink-Purple Premium design & reflects Admin banner */}
        {settings.home.showPromoCard && (
          <div className={`${SKP_HEADER_GRADIENT} relative flex h-[80px] items-center justify-between overflow-hidden rounded-2xl px-4 py-3 text-white shadow-sm`}>
            <div className="z-10 flex items-center gap-2.5">
              <span className="font-display text-xl font-extrabold tracking-tight">{b.appName}</span>
              <button
                type="button"
                onClick={() => onNavigate(isFemale ? 'profile' : 'reels')}
                className="rounded-full bg-white px-3.5 py-1 text-[11px] font-bold text-[#7C3AED] shadow-xs hover:bg-pink-50 cursor-pointer"
              >
                {isFemale ? 'Join Now →' : 'Explore →'}
              </button>
            </div>
            <img
              src={activeBanner?.imageUrl || HOME_BANNER_IMG}
              alt={activeBanner?.title || 'SKP Creator'}
              className="h-12 w-22 rounded-xl object-cover ring-2 ring-white/40"
            />
          </div>
        )}

        {/* Feed Posts — NO Share button per SKP rules; Message opens author's direct conversation */}
        <div className="space-y-2.5">
          {visiblePosts.slice(0, feedLimit).map((post) => (
            <article key={post.id} className="rounded-2xl bg-white p-3 shadow-xs dark:bg-slate-900">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#7C3AED] to-[#EC4899] text-[11px] font-bold text-white">
                    {makeInitials(post.authorName)}
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1 text-[13px] font-bold text-slate-900 dark:text-white">
                      <span className="truncate">{post.authorName}</span>
                      {post.verified && <CheckCircle2 className="h-3.5 w-3.5 shrink-0 fill-sky-500 text-white" />}
                      {post.boosted && (
                        <span className="ml-0.5 rounded-full bg-amber-100 px-1.5 py-0.5 text-[8.5px] font-bold text-amber-800">
                          Boosted
                        </span>
                      )}
                    </div>
                    <div className="text-[10.5px] text-slate-500">
                      {post.time}
                      {post.location ? ` · ${post.location}` : ''}
                      {post.feeling ? ` · Feeling ${post.feeling}` : ''}
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => toast('Post saved for quick access.')}
                  className="text-slate-400 hover:text-slate-600 cursor-pointer"
                  aria-label="Post options"
                >
                  <MoreHorizontal className="h-4 w-4" />
                </button>
              </div>

              <p className="mt-2 text-[13px] leading-snug text-slate-800 dark:text-slate-200">{post.caption}</p>

              {post.images.length > 0 && (
                <div className={`mt-2 grid gap-1.5 ${post.images.length >= 2 ? 'grid-cols-2' : 'grid-cols-1'}`}>
                  {post.images.slice(0, 4).map((img, i) => (
                    <img key={i} src={img} alt="" className="h-40 w-full rounded-xl object-cover" />
                  ))}
                </div>
              )}

              {reactionPickerPost === post.id && (
                <div className="mt-2 flex items-center justify-around rounded-full border border-slate-200 bg-white px-2 py-1.5 shadow-md dark:border-slate-700 dark:bg-slate-800">
                  {REACTIONS.map((rx) => (
                    <button
                      key={rx.id}
                      type="button"
                      onClick={() => setReaction(post.id, rx.id)}
                      className="text-lg transition-transform hover:scale-125 cursor-pointer"
                      title={rx.label}
                    >
                      {rx.emoji}
                    </button>
                  ))}
                </div>
              )}

              {/* Action Row: Like · React · Comment · Direct Message (NO Share button!) */}
              <div className="mt-2.5 flex items-center justify-between border-t border-slate-100 pt-2 text-xs dark:border-slate-800">
                <div className="flex items-center gap-3.5">
                  <button
                    type="button"
                    onClick={() => setReaction(post.id, 'Love')}
                    className={`inline-flex items-center gap-1 font-semibold cursor-pointer ${
                      post.myReaction ? 'text-[#EC4899]' : 'text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    <Heart className="h-4 w-4 fill-[#EC4899] text-[#EC4899]" />
                    <span className="tabular-nums">{post.likes >= 1000 ? `${(post.likes / 1000).toFixed(1)}K` : post.likes}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setReactionPickerPost(reactionPickerPost === post.id ? null : post.id)}
                    className="text-[11px] font-medium text-slate-400 hover:text-violet-600 cursor-pointer"
                  >
                    React
                  </button>
                  <button
                    type="button"
                    onClick={() => setOpenCommentsPost(openCommentsPost === post.id ? null : post.id)}
                    className="inline-flex items-center gap-1 font-semibold text-slate-600 dark:text-slate-300 cursor-pointer"
                  >
                    <MessageCircle className="h-4 w-4" />
                    <span className="tabular-nums">{post.comments.length}</span>
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() =>
                    onOpenChatWith({
                      id: post.authorId,
                      name: post.authorName,
                      initials: makeInitials(post.authorName),
                    })
                  }
                  className="inline-flex items-center gap-1 rounded-full bg-violet-50 px-3 py-1 text-[11px] font-semibold text-[#7C3AED] hover:bg-violet-100 dark:bg-violet-950/60 dark:text-violet-300 cursor-pointer"
                >
                  <MessageCircle className="h-3.5 w-3.5" /> Message
                </button>
              </div>

              {openCommentsPost === post.id && (
                <div className="mt-2.5 space-y-2 border-t border-slate-100 pt-2.5 dark:border-slate-800">
                  {post.comments.map((c, idx) => (
                    <div key={idx} className="rounded-xl bg-slate-50 px-3 py-1.5 text-xs text-slate-700 dark:bg-slate-950 dark:text-slate-300">
                      {c}
                    </div>
                  ))}
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={commentText}
                      onChange={(e) => setCommentText(e.target.value)}
                      placeholder="Write a comment…"
                      className="w-full rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs outline-none focus:border-[#7C3AED] dark:border-slate-700 dark:bg-slate-950"
                    />
                    <button
                      type="button"
                      onClick={() => submitComment(post.id)}
                      className="rounded-full bg-[#7C3AED] px-3.5 py-1.5 text-xs font-semibold text-white cursor-pointer"
                    >
                      Send
                    </button>
                  </div>
                </div>
              )}
            </article>
          ))}
          {visiblePosts.length > feedLimit && (
            <button
              type="button"
              onClick={() => setFeedLimit((n) => n + 15)}
              className="w-full rounded-2xl border border-pink-200 bg-white py-2.5 text-xs font-bold text-[#7C3AED] shadow-xs hover:bg-pink-50 dark:border-slate-800 dark:bg-slate-900 dark:text-pink-300 cursor-pointer"
            >
              Load More Posts ({visiblePosts.length - feedLimit} remaining)
            </button>
          )}
        </div>
      </div>

      {/* Live Stream Modal */}
      {activeLiveHost && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4">
          <div className="w-full max-w-sm rounded-2xl bg-white p-5 text-center shadow-xl dark:bg-slate-900">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-rose-100 text-[#EF4444]">
              <Radio className="h-6 w-6" />
            </div>
            <h3 className="font-display mt-3 text-base font-bold text-slate-900 dark:text-white">
              {activeLiveHost.fullName} — Live Room
            </h3>
            <p className="mt-1 text-xs text-slate-500">{activeLiveHost.viewers} viewers watching</p>
            <div className="mt-3 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800 dark:border-amber-900 dark:bg-amber-950/50 dark:text-amber-200">
              Live video streaming is temporarily unavailable. You can still message the host directly.
            </div>
            <div className="mt-4 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  const host = activeLiveHost;
                  setActiveLiveHost(null);
                  onOpenChatWith({ id: host.id, name: host.fullName, initials: host.initials });
                }}
                className="rounded-full border border-[#7C3AED] py-2 text-xs font-semibold text-[#7C3AED] cursor-pointer"
              >
                Message Host
              </button>
              <button
                type="button"
                onClick={() => setActiveLiveHost(null)}
                className="rounded-full bg-[#7C3AED] py-2 text-xs font-semibold text-white cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

// ============================================================================
// CREATE POST SCREEN (Female Only)
// ============================================================================

export const CreatePostScreen: React.FC<{
  user: UserRecord;
  updateUser: (patch: Partial<UserRecord>) => void;
  onBack: () => void;
  onPublish: (post: FeedPost) => void;
}> = ({ user, updateUser, onBack, onPublish }) => {
  const { settings, toast } = useAdmin();
  const [caption, setCaption] = useState('');
  const [privacy, setPrivacy] = useState<'Public' | 'Followers' | 'Only Me'>('Public');
  const [location, setLocation] = useState('');
  const [feeling, setFeeling] = useState('');
  const [previews, setPreviews] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);

  if (user.gender !== 'Female') {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#FDF2F8] p-6 text-center dark:bg-slate-950">
        <ShieldAlert className="h-10 w-10 text-[#EC4899]" />
        <h2 className="mt-3 text-base font-bold">Female Creators Only</h2>
        <p className="mt-1 text-xs text-slate-500">Creating posts is restricted to Female creator accounts.</p>
        <button type="button" onClick={onBack} className="mt-4 rounded-full bg-[#7C3AED] px-5 py-2 text-xs font-semibold text-white cursor-pointer">
          Back to Home
        </button>
      </div>
    );
  }

  const handleFiles = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    const urls = files.slice(0, 4).map((f) => URL.createObjectURL(f));
    setPreviews((prev) => [...prev, ...urls].slice(0, 4));
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!caption.trim() && previews.length === 0) {
      toast('Add a caption or photo first.', 'error');
      return;
    }
    setBusy(true);
    let safeCaption = caption.trim();
    try {
      const scan = await apiRequest<{
        flagged: boolean;
        flags: string[];
        sanitizedText: string;
        warnings: number;
      }>('/api/content/scan', {
        method: 'POST',
        body: JSON.stringify({
          text: safeCaption,
          previousWarnings: user.warnings,
          rules: {
            ...settings.contentDetection,
            blockedLanguages: settings.languageFilter.blockedLanguages,
          },
        }),
      });
      if (scan.flagged) {
        updateUser({ warnings: scan.warnings });
        safeCaption = scan.sanitizedText;
        toast(`Safety Warning ${scan.warnings}/${settings.contentDetection.maxWarnings}: ${scan.flags.join(', ')}`, 'error');
      }
    } catch {
      // Allow local fallback
    }
    onPublish({
      id: `post-${Date.now()}`,
      authorId: user.id,
      authorName: user.displayName,
      authorGender: 'Female',
      verified: true,
      time: 'Just now',
      privacy,
      location: location.trim() || undefined,
      feeling: feeling.trim() || undefined,
      caption: safeCaption,
      images: previews,
      likes: 0,
      myReaction: null,
      comments: [],
    });
    setBusy(false);
    toast('Post published to feed!');
    onBack();
  };

  return (
    <div className="min-h-screen bg-white dark:bg-slate-950">
      <header className={`${SKP_HEADER_GRADIENT} sticky top-0 z-20 flex items-center justify-between px-4 py-3 text-white`}>
        <button type="button" onClick={onBack} className="cursor-pointer" aria-label="Back">
          <ArrowLeft className="h-5 w-5" />
        </button>
        <span className="font-display text-base font-bold">Create Post</span>
        <button
          type="button"
          disabled={busy}
          onClick={submit}
          className="rounded-full bg-white px-4 py-1 text-xs font-bold text-[#7C3AED] disabled:opacity-60 cursor-pointer"
        >
          {busy ? 'Saving…' : 'Publish'}
        </button>
      </header>

      <form onSubmit={submit} className="space-y-4 p-4">
        <div className="flex items-center gap-3">
          {user.avatarUrl ? (
            <img src={user.avatarUrl} alt={user.displayName} className="h-11 w-11 rounded-full object-cover" />
          ) : (
            <div className="flex h-11 w-11 items-center justify-center rounded-full bg-gradient-to-br from-[#7C3AED] to-[#EC4899] font-bold text-white">
              {makeInitials(user.displayName)}
            </div>
          )}
          <div>
            <div className="text-sm font-bold">{user.displayName}</div>
            <select
              value={privacy}
              onChange={(e) => setPrivacy(e.target.value as 'Public' | 'Followers' | 'Only Me')}
              className="mt-0.5 rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-[11px] font-medium dark:border-slate-700 dark:bg-slate-900"
            >
              <option value="Public">Public</option>
              <option value="Followers">Followers</option>
              <option value="Only Me">Only Me</option>
            </select>
          </div>
        </div>

        <textarea
          rows={5}
          value={caption}
          onChange={(e) => setCaption(e.target.value)}
          placeholder="What's on your mind? (Phone numbers & outside links are auto-checked)"
          className="w-full resize-none rounded-2xl border border-slate-200 bg-slate-50 p-3 text-sm outline-none focus:border-[#7C3AED] dark:border-slate-800 dark:bg-slate-900"
        />

        {previews.length > 0 && (
          <div className="grid grid-cols-2 gap-2">
            {previews.map((src, i) => (
              <div key={i} className="relative">
                <img src={src} alt="" className="h-32 w-full rounded-xl object-cover" />
                <button
                  type="button"
                  onClick={() => setPreviews((p) => p.filter((_, idx) => idx !== i))}
                  className="absolute right-1.5 top-1.5 rounded-full bg-slate-900/75 p-1 text-white cursor-pointer"
                >
                  <X className="h-3 w-3" />
                </button>
              </div>
            ))}
          </div>
        )}

        <div className="grid grid-cols-2 gap-2.5">
          <div className="relative">
            <MapPin className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="Add location"
              className="w-full rounded-full border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-xs outline-none dark:border-slate-800 dark:bg-slate-900"
            />
          </div>
          <div className="relative">
            <Smile className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={feeling}
              onChange={(e) => setFeeling(e.target.value)}
              placeholder="Feeling…"
              className="w-full rounded-full border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-xs outline-none dark:border-slate-800 dark:bg-slate-900"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2.5 pt-2">
          <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-violet-200 bg-violet-50 py-2.5 text-xs font-semibold text-[#7C3AED]">
            <ImageIcon className="h-4 w-4" /> Photo / Video
            <input type="file" accept="image/*,video/*" multiple onChange={handleFiles} className="hidden" />
          </label>
          <button
            type="button"
            onClick={() => toast('Live streaming is temporarily unavailable.', 'info')}
            className="flex items-center justify-center gap-2 rounded-xl border border-pink-200 bg-pink-50 py-2.5 text-xs font-semibold text-[#EC4899] cursor-pointer"
          >
            <Camera className="h-4 w-4" /> Go Live
          </button>
        </div>
        <p className="text-[11px] text-slate-400">
          Media uploads connect to Cloudinary (zero Firebase Storage). Session preview shown until Cloudinary keys are added in Admin Section 35.
        </p>
      </form>
    </div>
  );
};

// ============================================================================
// UPLOAD REEL SCREEN (Dedicated Female Upload Screen — NEVER redirects to Home!)
// ============================================================================

export const UploadReelScreen: React.FC<{
  user: UserRecord;
  updateUser: (patch: Partial<UserRecord>) => void;
  onBack: () => void;
  onPublished: (reel: ReelRecord) => void;
}> = ({ user, updateUser, onBack, onPublished }) => {
  const { settings, toast } = useAdmin();
  const [videoUrl, setVideoUrl] = useState('');
  const [fileName, setFileName] = useState('');
  const [fileSizeMb, setFileSizeMb] = useState(0);
  const [caption, setCaption] = useState('');
  const [tags, setTags] = useState('Fashion · Lifestyle · SKP');
  const [progress, setProgress] = useState(0);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const [cameraStreamActive, setCameraStreamActive] = useState(false);
  const liveVideoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
      }
    };
  }, []);

  if (user.gender !== 'Female' && !settings.features.reelsUploadMaleGoldenOnly) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#FDF2F8] p-6 text-center dark:bg-slate-950">
        <Film className="h-10 w-10 text-[#EC4899]" />
        <h2 className="mt-3 text-base font-bold">Female Creators Only</h2>
        <p className="mt-1 text-xs text-slate-500">Reels upload is currently enabled for Female creator accounts.</p>
        <button type="button" onClick={onBack} className="mt-4 rounded-full bg-[#7C3AED] px-5 py-2 text-xs font-semibold text-white cursor-pointer">
          Back to Reels
        </button>
      </div>
    );
  }

  const maxMb = settings.features.maxReelSizeMb || 50;

  const handleVideoPick = (e: React.ChangeEvent<HTMLInputElement>) => {
    setError('');
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('video/')) {
      setError('Please select a valid video file (MP4, WebM, MOV).');
      return;
    }
    const mb = file.size / (1024 * 1024);
    if (mb > maxMb) {
      setError(`Video is ${mb.toFixed(1)} MB. Maximum allowed size is ${maxMb} MB.`);
      return;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
      setCameraStreamActive(false);
    }
    const objUrl = URL.createObjectURL(file);
    setVideoUrl(objUrl);
    setFileName(file.name);
    setFileSizeMb(mb);
  };

  const requestCameraPreview = async () => {
    setError('');
    if (!navigator.mediaDevices?.getUserMedia) {
      setError('Camera is not supported in this browser. Choose a video from Gallery instead.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' }, audio: true });
      streamRef.current = stream;
      setCameraStreamActive(true);
      setTimeout(() => {
        if (liveVideoRef.current) {
          liveVideoRef.current.srcObject = stream;
        }
      }, 60);
    } catch {
      setError('Camera/microphone permission was denied. Please allow permission in browser settings or pick a video from Gallery.');
    }
  };

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setCameraStreamActive(false);
  };

  const publishReel = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!videoUrl) {
      setError('Select a video from your Gallery before publishing.');
      return;
    }
    if (!caption.trim()) {
      setError('Write a short caption for your reel.');
      return;
    }

    setUploading(true);
    setProgress(15);

    let safeCaption = caption.trim();
    try {
      const scan = await apiRequest<{
        flagged: boolean;
        flags: string[];
        sanitizedText: string;
        warnings: number;
      }>('/api/content/scan', {
        method: 'POST',
        body: JSON.stringify({
          text: safeCaption,
          previousWarnings: user.warnings,
          rules: {
            ...settings.contentDetection,
            blockedLanguages: settings.languageFilter.blockedLanguages,
          },
        }),
      });
      if (scan.flagged) {
        updateUser({ warnings: scan.warnings });
        safeCaption = scan.sanitizedText;
        toast(`Safety Warning ${scan.warnings}/${settings.contentDetection.maxWarnings}: ${scan.flags.join(', ')}`, 'error');
      }
    } catch {
      // Safe fallback
    }

    // Smooth visual upload progress bar for local session publishing
    for (const p of [40, 68, 92, 100]) {
      await new Promise((r) => setTimeout(r, 120));
      setProgress(p);
    }

    const newReel: ReelRecord = {
      id: `reel-${Date.now()}`,
      authorId: user.id,
      authorName: user.displayName,
      authorGender: user.gender === 'Male' ? 'Male' : 'Female',
      verified: true,
      caption: safeCaption,
      tags: tags.trim() || 'SKP · Reels',
      videoUrl,
      posterUrl: user.avatarUrl || kurtiAsset,
      likes: 0,
      likedByMe: false,
      views: 1,
      comments: [],
      createdAt: new Date().toISOString(),
      isLocalPreview: true,
    };

    setUploading(false);
    onPublished(newReel);
    toast('Reel published to feed & your profile! (Configure Cloudinary in Admin Section 35 for permanent cloud video hosting.)', 'success');
  };

  return (
    <div className="min-h-screen bg-[#FDF2F8] pb-20 dark:bg-slate-950">
      <header className={`${SKP_HEADER_GRADIENT} sticky top-0 z-20 flex items-center justify-between px-4 py-3 text-white`}>
        <button type="button" onClick={onBack} className="cursor-pointer" aria-label="Back">
          <ArrowLeft className="h-5 w-5" />
        </button>
        <span className="font-display text-base font-bold">Upload Reel</span>
        <span className="w-5" />
      </header>

      <form onSubmit={publishReel} className="space-y-4 p-4">
        {/* Vertical Video Preview Frame */}
        <div className="relative mx-auto flex aspect-[9/14] w-full max-w-[260px] flex-col items-center justify-center overflow-hidden rounded-3xl border-2 border-dashed border-pink-300 bg-slate-900 text-white shadow-md">
          {cameraStreamActive ? (
            <>
              <video ref={liveVideoRef} autoPlay playsInline muted className="h-full w-full object-cover" />
              <button
                type="button"
                onClick={stopCamera}
                className="absolute right-2.5 top-2.5 rounded-full bg-slate-950/70 px-2.5 py-1 text-[10px] font-bold cursor-pointer"
              >
                Stop Camera
              </button>
            </>
          ) : videoUrl ? (
            <>
              <video src={videoUrl} controls playsInline className="h-full w-full object-cover" />
              <button
                type="button"
                onClick={() => {
                  setVideoUrl('');
                  setFileName('');
                  setFileSizeMb(0);
                }}
                className="absolute right-2.5 top-2.5 rounded-full bg-slate-950/80 p-1.5 text-white cursor-pointer"
                aria-label="Remove video"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </>
          ) : (
            <div className="space-y-2 p-5 text-center">
              <Upload className="mx-auto h-9 w-9 text-pink-300" />
              <div className="text-xs font-bold">Vertical Reel Video (9:16)</div>
              <p className="text-[10px] text-slate-300">MP4, WebM, or MOV · Max {maxMb} MB</p>
            </div>
          )}
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <label className="flex cursor-pointer items-center justify-center gap-1.5 rounded-full bg-[#7C3AED] py-2 text-xs font-bold text-white shadow-xs hover:bg-[#6D28D9]">
            <Film className="h-4 w-4" /> Select from Gallery
            <input type="file" accept="video/*" onChange={handleVideoPick} className="hidden" />
          </label>
          <button
            type="button"
            onClick={requestCameraPreview}
            className="flex items-center justify-center gap-1.5 rounded-full border border-[#EC4899] bg-white py-2 text-xs font-bold text-[#EC4899] dark:bg-slate-900 cursor-pointer"
          >
            <Camera className="h-4 w-4" /> Camera Check
          </button>
        </div>

        {fileName && (
          <div className="rounded-xl bg-white px-3 py-2 text-[11px] text-slate-600 shadow-xs dark:bg-slate-900 dark:text-slate-300">
            Selected: <strong>{fileName}</strong> ({fileSizeMb.toFixed(1)} MB)
          </div>
        )}

        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">Caption</label>
          <textarea
            rows={3}
            value={caption}
            onChange={(e) => setCaption(e.target.value)}
            placeholder="Describe your reel…"
            className="w-full rounded-2xl border border-slate-200 bg-white p-3 text-xs outline-none focus:border-[#7C3AED] dark:border-slate-800 dark:bg-slate-900"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">Style Tags</label>
          <input
            type="text"
            value={tags}
            onChange={(e) => setTags(e.target.value)}
            className="w-full rounded-full border border-slate-200 bg-white px-3.5 py-2 text-xs outline-none focus:border-[#7C3AED] dark:border-slate-800 dark:bg-slate-900"
          />
        </div>

        {uploading && (
          <div className="space-y-1">
            <div className="flex justify-between text-[11px] font-semibold text-[#7C3AED]">
              <span>Publishing reel…</span>
              <span>{progress}%</span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-violet-100">
              <div className="h-full rounded-full bg-gradient-to-r from-[#7C3AED] to-[#EC4899] transition-all" style={{ width: `${progress}%` }} />
            </div>
          </div>
        )}

        {error && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700 dark:border-rose-900 dark:bg-rose-950/60 dark:text-rose-300">
            {error}
          </div>
        )}

        <button
          type="submit"
          disabled={uploading}
          className="w-full rounded-full bg-gradient-to-r from-[#7C3AED] to-[#EC4899] py-2.5 text-sm font-bold text-white shadow-sm hover:opacity-95 disabled:opacity-60 cursor-pointer"
        >
          {uploading ? `Uploading (${progress}%)…` : 'Upload & Publish Reel'}
        </button>

        <p className="text-[10.5px] leading-relaxed text-slate-500">
          Note: Published reels appear immediately inside the Reels feed and your Profile Reels tab. For permanent multi-device video hosting across refreshes, add free Cloudinary API credentials in Admin Panel Section 35 (no Firebase Storage is used).
        </p>
      </form>
    </div>
  );
};

// ============================================================================
// REELS SCREEN (Full-screen vertical, multi-reel switcher, NO Share button!)
// ============================================================================

export const ReelsScreen: React.FC<{
  user: UserRecord;
  reels: ReelRecord[];
  setReels: React.Dispatch<React.SetStateAction<ReelRecord[]>>;
  onBack: () => void;
  onOpenUpload: () => void;
  onOpenChatWith: (peer: ChatPeer) => void;
}> = ({ user, reels, setReels, onBack, onOpenUpload, onOpenChatWith }) => {
  const { settings, toast } = useAdmin();
  const [index, setIndex] = useState(0);
  const [followedIds, setFollowedIds] = useState<string[]>([]);
  const [commentsOpen, setCommentsOpen] = useState(false);
  const [commentText, setCommentText] = useState('');

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  if (!settings.features.enableReels) {
    return <div className="p-8 text-center text-sm text-slate-500">Reels are currently disabled by administration.</div>;
  }

  const safeIdx = Math.min(index, Math.max(0, reels.length - 1));
  const reel = reels[safeIdx];
  if (!reel) return null;

  const isFollowed = followedIds.includes(reel.authorId);

  const toggleLike = () => {
    setReels((prev) =>
      prev.map((r) =>
        r.id === reel.id
          ? { ...r, likedByMe: !r.likedByMe, likes: r.likedByMe ? r.likes - 1 : r.likes + 1 }
          : r,
      ),
    );
  };

  const formatNum = (n: number) => (n >= 1000 ? `${(n / 1000).toFixed(1)}K` : String(n));

  return (
    <div className="relative flex min-h-[calc(100vh-64px)] flex-col justify-between overflow-hidden bg-slate-950 text-white">
      {reel.videoUrl ? (
        <video
          key={reel.id}
          src={reel.videoUrl}
          poster={reel.posterUrl}
          controls
          playsInline
          autoPlay
          loop
          className="absolute inset-0 h-full w-full object-cover"
        />
      ) : (
        <img src={reel.posterUrl || kurtiAsset} alt={reel.caption} className="absolute inset-0 h-full w-full object-cover" />
      )}
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#7C3AED]/65 via-transparent to-slate-950/85" />

      {/* Top Overlay Header with dedicated Upload button for Female users */}
      <header className="relative z-10 flex items-center justify-between px-4 py-3">
        <div className="flex items-center gap-2.5">
          <button type="button" onClick={onBack} className="cursor-pointer" aria-label="Back">
            <ArrowLeft className="h-5 w-5" />
          </button>
          <span className="font-display text-lg font-bold">Reels</span>
          <span className="rounded-full bg-white/20 px-2 py-0.5 text-[10px] font-mono">
            {safeIdx + 1}/{reels.length}
          </span>
        </div>
        <div className="flex items-center gap-2">
          {user.gender === 'Female' && (
            <button
              type="button"
              onClick={onOpenUpload}
              className="inline-flex items-center gap-1 rounded-full bg-[#EC4899] px-3 py-1 text-[11px] font-bold text-white shadow-sm hover:bg-[#DB2777] cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" /> Upload
            </button>
          )}
          <MoreVertical className="h-5 w-5" />
        </div>
      </header>

      {/* Prev / Next Reel Controls */}
      <div className="relative z-10 flex flex-1 items-center justify-between px-3">
        <div />
        {!reel.videoUrl && (
          <button
            type="button"
            onClick={() => toast('Preview reel poster. Female creators can upload real videos via the Upload button above.', 'info')}
            className="flex h-14 w-14 items-center justify-center rounded-full bg-white/20 backdrop-blur-sm hover:bg-white/30 cursor-pointer"
            aria-label="Play preview"
          >
            <Play className="h-6 w-6 fill-white text-white" />
          </button>
        )}
        <div className="flex flex-col gap-2">
          <button
            type="button"
            disabled={safeIdx === 0}
            onClick={() => setIndex((i) => Math.max(0, i - 1))}
            className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-950/50 text-white disabled:opacity-30 cursor-pointer"
            aria-label="Previous reel"
          >
            <ChevronUp className="h-4 w-4" />
          </button>
          <button
            type="button"
            disabled={safeIdx >= reels.length - 1}
            onClick={() => setIndex((i) => Math.min(reels.length - 1, i + 1))}
            className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-950/50 text-white disabled:opacity-30 cursor-pointer"
            aria-label="Next reel"
          >
            <ChevronDown className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Bottom Info + Right Action Column (NO Share button!) */}
      <div className="relative z-10 flex items-end justify-between px-4 pb-5">
        <div className="max-w-[74%] space-y-1">
          <div className="flex items-center gap-2">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#7C3AED] to-[#EC4899] text-xs font-bold ring-2 ring-white">
              {makeInitials(reel.authorName)}
            </div>
            <span className="truncate font-display text-sm font-bold">{reel.authorName}</span>
            {reel.verified && <CheckCircle2 className="h-4 w-4 shrink-0 fill-sky-400 text-slate-900" />}
            <span className="inline-flex shrink-0 items-center gap-0.5 rounded-full bg-[#F59E0B] px-1.5 py-0.5 text-[8.5px] font-extrabold text-slate-950">
              <Crown className="h-2.5 w-2.5" /> PRO
            </span>
          </div>
          <p className="text-xs text-white/95">{reel.tags}</p>
          <p className="text-xs text-pink-200">{reel.caption}</p>
          {reel.isLocalPreview && (
            <span className="inline-block rounded bg-amber-500/80 px-1.5 py-0.5 text-[9px] font-bold text-slate-950">
              Session Upload (local preview)
            </span>
          )}
        </div>

        <div className="flex flex-col items-center gap-3.5 text-xs font-bold">
          <button
            type="button"
            onClick={() => {
              setFollowedIds((prev) =>
                isFollowed ? prev.filter((x) => x !== reel.authorId) : [...prev, reel.authorId],
              );
              toast(isFollowed ? `Unfollowed ${reel.authorName}` : `Following ${reel.authorName}!`);
            }}
            className="relative cursor-pointer"
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-[#7C3AED] to-[#EC4899] text-[11px] font-bold ring-2 ring-white">
              {makeInitials(reel.authorName)}
            </div>
            <span className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 flex h-5 w-5 items-center justify-center rounded-full bg-[#EC4899] text-white ring-2 ring-white">
              {isFollowed ? <CheckCircle2 className="h-3 w-3" /> : <UserPlus className="h-3 w-3" />}
            </span>
          </button>

          <button type="button" onClick={toggleLike} className="flex flex-col items-center gap-0.5 cursor-pointer">
            <Heart className={`h-7 w-7 ${reel.likedByMe ? 'fill-[#EC4899] text-[#EC4899]' : 'fill-white text-white'}`} />
            <span className="text-[11px] tabular-nums">{formatNum(reel.likes)}</span>
          </button>

          <div className="flex flex-col items-center gap-0.5">
            <Eye className="h-6 w-6" />
            <span className="text-[11px] tabular-nums">{formatNum(reel.views)}</span>
          </div>

          <button type="button" onClick={() => setCommentsOpen(true)} className="flex flex-col items-center gap-0.5 cursor-pointer">
            <MessageCircle className="h-6 w-6 fill-white text-white" />
            <span className="text-[11px] tabular-nums">{reel.comments.length}</span>
          </button>

          <button
            type="button"
            onClick={() =>
              onOpenChatWith({
                id: reel.authorId,
                name: reel.authorName,
                initials: makeInitials(reel.authorName),
              })
            }
            className="flex flex-col items-center gap-0.5 cursor-pointer"
            aria-label="Message creator"
          >
            <Send className="h-6 w-6" />
          </button>
        </div>
      </div>

      {commentsOpen && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/60">
          <div className="w-full max-w-[480px] rounded-t-3xl bg-white p-4 text-slate-900 dark:bg-slate-900 dark:text-slate-100">
            <div className="mb-3 flex items-center justify-between">
              <span className="text-sm font-bold">Comments ({reel.comments.length})</span>
              <button type="button" onClick={() => setCommentsOpen(false)} className="cursor-pointer">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="max-h-52 space-y-2 overflow-y-auto">
              {reel.comments.map((c, idx) => (
                <div key={idx} className="rounded-xl bg-slate-100 px-3 py-2 text-xs dark:bg-slate-800">
                  {c}
                </div>
              ))}
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!commentText.trim()) return;
                setReels((prev) =>
                  prev.map((r) =>
                    r.id === reel.id ? { ...r, comments: [...r.comments, `${user.displayName}: ${commentText.trim()}`] } : r,
                  ),
                );
                setCommentText('');
              }}
              className="mt-3 flex gap-2"
            >
              <input
                type="text"
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
                placeholder="Write a comment…"
                className="w-full rounded-full border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs outline-none dark:border-slate-700 dark:bg-slate-950"
              />
              <button type="submit" className="rounded-full bg-[#7C3AED] px-4 py-2 text-xs font-bold text-white cursor-pointer">
                Send
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

// ============================================================================
// CHAT LIST & DIRECT PERSONAL CONVERSATION (Shared state + exact peer routing!)
// ============================================================================

export const ChatScreen: React.FC<{
  user: UserRecord;
  updateUser: (patch: Partial<UserRecord>) => void;
  conversations: ChatConversation[];
  setConversations: React.Dispatch<React.SetStateAction<ChatConversation[]>>;
  threads: Record<string, ChatMessage[]>;
  setThreads: React.Dispatch<React.SetStateAction<Record<string, ChatMessage[]>>>;
  activeConvId: string | null;
  setActiveConvId: (id: string | null) => void;
  onNewMessageNotif: (fromName: string, preview: string) => void;
}> = ({
  user,
  updateUser,
  conversations,
  setConversations,
  threads,
  setThreads,
  activeConvId,
  setActiveConvId,
  onNewMessageNotif,
}) => {
  const { settings, toast } = useAdmin();
  const [search, setSearch] = useState('');
  const [draft, setDraft] = useState('');
  const bottomRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [activeConvId]);

  useEffect(() => {
    if (activeConvId) {
      bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
    }
  }, [activeConvId, threads]);

  if (!settings.chat.enableChat) {
    return <div className="p-8 text-center text-sm text-slate-500">Chat is currently disabled by administration.</div>;
  }

  const activeConv = conversations.find((c) => c.id === activeConvId) || null;

  const openThread = (convId: string) => {
    setConversations((prev) => prev.map((c) => (c.id === convId ? { ...c, unread: 0 } : c)));
    setActiveConvId(convId);
  };

  const sendMsg = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeConv || !draft.trim()) return;
    let body = draft.trim();
    try {
      const scan = await apiRequest<{
        flagged: boolean;
        flags: string[];
        sanitizedText: string;
        warnings: number;
      }>('/api/content/scan', {
        method: 'POST',
        body: JSON.stringify({
          text: body,
          previousWarnings: user.warnings,
          rules: {
            ...settings.contentDetection,
            blockedLanguages: settings.languageFilter.blockedLanguages,
          },
        }),
      });
      if (scan.flagged) {
        updateUser({ warnings: scan.warnings });
        body = scan.sanitizedText;
        toast(`Safety Warning ${scan.warnings}/${settings.contentDetection.maxWarnings}: ${scan.flags.join(', ')}`, 'error');
      }
    } catch {
      // Allow local fallback
    }
    const timeLabel = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const msg: ChatMessage = { id: `m-${Date.now()}`, me: true, text: body, time: timeLabel };
    setThreads((prev) => ({
      ...prev,
      [activeConv.id]: [...(prev[activeConv.id] || []), msg],
    }));
    setConversations((prev) =>
      prev.map((c) => (c.id === activeConv.id ? { ...c, last: body, time: 'Now', unread: 0 } : c)),
    );
    onNewMessageNotif(activeConv.name, `Message sent to ${activeConv.name}`);
    setDraft('');
  };

  if (activeConv) {
    const msgs = threads[activeConv.id] || [];
    return (
      <div className="flex min-h-[calc(100vh-64px)] flex-col bg-white dark:bg-slate-950">
        <header className={`${SKP_HEADER_GRADIENT} sticky top-0 z-20 flex items-center justify-between px-3 py-3 text-white`}>
          <div className="flex items-center gap-2.5 min-w-0">
            <button type="button" onClick={() => setActiveConvId(null)} className="cursor-pointer" aria-label="Back to messages">
              <ArrowLeft className="h-5 w-5" />
            </button>
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/20 text-xs font-bold">
              {activeConv.initials}
            </div>
            <div className="min-w-0">
              <div className="truncate text-sm font-bold leading-tight">{activeConv.name}</div>
              <div className="text-[10px] text-emerald-200">{activeConv.online ? 'Online' : 'Offline'} · ID: {activeConv.peerId}</div>
            </div>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => toast('Audio calling is temporarily unavailable.', 'info')}
              className="flex h-8 w-8 items-center justify-center rounded-full hover:bg-white/15 cursor-pointer"
              aria-label="Audio call"
            >
              <Phone className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => toast('Video calling is temporarily unavailable.', 'info')}
              className="flex h-8 w-8 items-center justify-center rounded-full hover:bg-white/15 cursor-pointer"
              aria-label="Video call"
            >
              <Video className="h-4 w-4" />
            </button>
          </div>
        </header>

        <div className="flex-1 space-y-2.5 overflow-y-auto bg-[#FDF2F8] p-4 dark:bg-slate-950">
          {msgs.length === 0 ? (
            <div className="rounded-2xl bg-white/80 p-4 text-center text-xs text-slate-500 dark:bg-slate-900">
              Start a direct conversation with <strong>{activeConv.name}</strong>.
            </div>
          ) : (
            msgs.map((m) => (
              <div key={m.id} className={`flex ${m.me ? 'justify-end' : 'justify-start'}`}>
                <div
                  className={`max-w-[78%] rounded-2xl px-3.5 py-2 text-xs shadow-xs ${
                    m.me ? `${SKP_HEADER_GRADIENT} text-white` : 'bg-white text-slate-900 dark:bg-slate-900 dark:text-slate-100'
                  }`}
                >
                  <div>{m.text}</div>
                  <div className="mt-1 text-[9px] opacity-75">{m.time}</div>
                </div>
              </div>
            ))
          )}
          <div ref={bottomRef} />
        </div>

        <form onSubmit={sendMsg} className="sticky bottom-16 flex items-center gap-2 border-t border-slate-200 bg-white p-2.5 dark:border-slate-800 dark:bg-slate-900">
          <button
            type="button"
            onClick={() => toast('Voice message recording requires configured Cloudinary storage (Admin Section 35).', 'info')}
            className="text-slate-400 hover:text-[#7C3AED] cursor-pointer"
            aria-label="Voice"
          >
            <Mic className="h-5 w-5" />
          </button>
          <input
            type="text"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder={`Message ${activeConv.name}…`}
            className="w-full rounded-full border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs outline-none focus:border-[#7C3AED] dark:border-slate-700 dark:bg-slate-950"
          />
          <button
            type="submit"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#7C3AED] text-white cursor-pointer"
            aria-label="Send"
          >
            <Send className="h-4 w-4" />
          </button>
        </form>
      </div>
    );
  }

  const list = conversations.filter((c) => !search.trim() || c.name.toLowerCase().includes(search.toLowerCase()));

  return (
    <div className="min-h-full bg-white dark:bg-slate-950">
      <header className={`${SKP_HEADER_GRADIENT} sticky top-0 z-20 px-4 py-3 text-white`}>
        <div className="flex items-center justify-between">
          <h1 className="font-display text-xl font-bold">Messages</h1>
          <div className="flex items-center gap-2">
            <MoreVertical className="h-5 w-5" />
          </div>
        </div>
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search messages…"
          className="mt-2 w-full rounded-full bg-white/95 px-3.5 py-1.5 text-xs text-slate-900 placeholder:text-slate-400 outline-none"
        />
      </header>

      <div className="flex items-center gap-2 bg-[#10B981] px-4 py-1.5 text-xs font-bold text-white">
        <Users className="h-3.5 w-3.5" />
        <span>24 online</span>
      </div>

      <div className="divide-y divide-slate-100 dark:divide-slate-800">
        {list.map((c) => (
          <button
            key={c.id}
            type="button"
            onClick={() => openThread(c.id)}
            className="flex w-full items-center gap-3 px-4 py-3 text-left hover:bg-pink-50/40 dark:hover:bg-slate-900 cursor-pointer"
          >
            <div className="relative shrink-0">
              <div className="flex h-11 w-11 items-center justify-center rounded-full bg-gradient-to-br from-[#7C3AED] to-[#EC4899] text-xs font-bold text-white">
                {c.initials}
              </div>
              {c.online && (
                <span className="absolute bottom-0 right-0 h-3 w-3 rounded-full bg-[#10B981] ring-2 ring-white dark:ring-slate-950" />
              )}
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-2">
                <span className="truncate text-sm font-bold text-slate-900 dark:text-white">{c.name}</span>
                <span className="shrink-0 text-[11px] font-medium text-[#7C3AED]">{c.time}</span>
              </div>
              <div className="mt-0.5 flex items-center justify-between gap-2">
                <span className="truncate text-xs text-slate-500">{c.last}</span>
                {c.unread > 0 && (
                  <span className="flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full bg-[#EC4899] px-1.5 text-[10px] font-bold text-white">
                    {c.unread}
                  </span>
                )}
              </div>
            </div>
            <ChevronRight className="h-4 w-4 shrink-0 text-slate-300" />
          </button>
        ))}
      </div>
    </div>
  );
};
