import React, { useMemo, useState } from 'react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  CheckCircle2,
  Coins,
  Crown,
  Flame,
  Gamepad2,
  Gift,
  Heart,
  LogOut,
  MessageCircle,
  Phone,
  Play,
  Radio,
  Send,
  Share2,
  ShieldAlert,
  ShoppingBag,
  Smartphone,
  Sparkles,
  Users,
  Video,
  Zap,
} from 'lucide-react';
import { useAdmin } from '../../context/AdminContext';
import { apiRequest } from '../../lib/adminStore';
import type { DepositRecord, OrderRecord, UserRecord, WithdrawalRecord } from '../../types/admin';

const BANNER_IMG = '/src/assets/images/skp_home_banner_1798532592018.jpg';
const KURTI_IMG = '/src/assets/images/skp_kurti_product_1798532591783.jpg';
const FROCK_IMG = '/src/assets/images/skp_frock_product_1798532591916.jpg';

export type UserTab = 'home' | 'reels' | 'chat' | 'shop' | 'games' | 'profile';

interface FeedPost {
  id: string;
  authorName: string;
  authorGender: 'Female' | 'Male';
  authorMembership: string;
  body: string;
  likes: number;
  liked: boolean;
  comments: string[];
  boosted?: boolean;
  createdAt: string;
}

interface ReelItem {
  id: string;
  creator: string;
  gender: 'Female' | 'Male';
  caption: string;
  music: string;
  likes: number;
  liked: boolean;
  views: number;
}

interface ChatMsg {
  id: string;
  from: 'me' | 'them';
  text: string;
  time: string;
  flagged?: boolean;
}

function productImageFor(name: string, fallbackUrl?: string): string {
  if (fallbackUrl) return fallbackUrl;
  const lower = name.toLowerCase();
  if (lower.includes('frock') || lower.includes('kid') || lower.includes('girl')) return FROCK_IMG;
  return KURTI_IMG;
}

// ============================================================================
// HOME / NEWS FEED / POSTS
// ============================================================================

export const FeedView: React.FC<{
  user: UserRecord;
  updateUser: (patch: Partial<UserRecord>) => void;
  onNavigate: (tab: UserTab) => void;
}> = ({ user, updateUser, onNavigate }) => {
  const { settings, users, gifts, liveHistory, toast, logAudit } = useAdmin();
  const [bannerIdx, setBannerIdx] = useState(0);
  const [installClaimed, setInstallClaimed] = useState(false);
  const [dailyClaimed, setDailyClaimed] = useState(false);
  const [spinResult, setSpinResult] = useState<string | null>(null);
  const [postText, setPostText] = useState('');
  const [commentDrafts, setCommentDrafts] = useState<Record<string, string>>({});
  const [posts, setPosts] = useState<FeedPost[]>([
    {
      id: 'post-1',
      authorName: 'Nusrat Jahan',
      authorGender: 'Female',
      authorMembership: 'Golden',
      body: 'Going live tonight at 8 PM for our Q&A and style session. Drop a Rose to say hello!',
      likes: 42,
      liked: false,
      comments: ['Cannot wait to join!', 'See you there!'],
      boosted: true,
      createdAt: '2h ago',
    },
    {
      id: 'post-2',
      authorName: 'Tanvir Ahmed',
      authorGender: 'Male',
      authorMembership: 'Golden',
      body: 'Just won a nice streak on Lucky Dice! Who is playing tonight?',
      likes: 19,
      liked: false,
      comments: ['Nice win bro!'],
      createdAt: '4h ago',
    },
    {
      id: 'post-3',
      authorName: 'Farhana Akter',
      authorGender: 'Female',
      authorMembership: 'Premium',
      body: 'New embroidered kurti collection just dropped inside SKP Boutique. Soft cotton & georgette fabrics.',
      likes: 64,
      liked: false,
      comments: ['Ordered mine already!'],
      createdAt: '6h ago',
    },
  ]);

  const isFemale = user.gender === 'Female';
  const activeBanners = settings.home.banners.filter((b) => b.active);
  const currentBanner = activeBanners[bannerIdx % Math.max(1, activeBanners.length)];
  const suggested = users.filter((u) => u.id !== user.id && !u.isDeleted && u.status === 'Active').slice(0, 4);
  const sym = settings.languageCurrency.currencySymbol;

  const handlePublishPost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!postText.trim()) return;
    let body = postText.trim();
    try {
      const scan = await apiRequest<{
        flagged: boolean;
        flags: string[];
        sanitizedText: string;
        warnings: number;
        shouldAutoBan: boolean;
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
        updateUser({
          warnings: scan.warnings,
          ...(scan.shouldAutoBan ? { status: 'Banned' as const } : {}),
        });
        toast(
          scan.shouldAutoBan
            ? `Auto-banned after ${scan.warnings} safety warnings.`
            : `Safety Warning ${scan.warnings}/${settings.contentDetection.maxWarnings}: ${scan.flags.join(', ')}`,
          'error',
        );
        body = scan.sanitizedText;
      }
    } catch {
      // Proceed locally if scanner unreachable
    }
    setPosts((prev) => [
      {
        id: `post-${Date.now()}`,
        authorName: user.displayName,
        authorGender: user.gender === 'Female' ? 'Female' : 'Male',
        authorMembership: user.membership,
        body,
        likes: 0,
        liked: false,
        comments: [],
        createdAt: 'Just now',
      },
      ...prev,
    ]);
    setPostText('');
    toast('Post shared to news feed.');
  };

  const handleSendGift = (hostName: string, giftName: string, coinCost: number, femaleShare: number) => {
    if (user.coins < coinCost) {
      toast('Not enough coins. Top up in Profile → Wallet.', 'error');
      return;
    }
    updateUser({ coins: user.coins - coinCost });
    logAudit('SEND_GIFT', `gifts/${giftName}`, `${user.displayName}`, `${hostName} (${coinCost} coins, ${femaleShare}% share)`);
    toast(`Sent ${giftName} to ${hostName} (−${coinCost} coins)!`);
  };

  const handleBoostPost = (postId: string) => {
    const pkg = settings.boost.packages[0];
    if (!pkg) return;
    if (user.coins < pkg.coins) {
      toast(`Need ${pkg.coins} coins to boost.`, 'error');
      return;
    }
    updateUser({ coins: user.coins - pkg.coins });
    setPosts((prev) => prev.map((p) => (p.id === postId ? { ...p, boosted: true } : p)));
    toast(`Post boosted (${pkg.label})!`);
  };

  const handleFreeSpin = () => {
    const rewards = [5, 10, 15, 25, 50, 10];
    const won = rewards[Math.floor(Math.random() * rewards.length)];
    updateUser({ bonusCoins: user.bonusCoins + won });
    setSpinResult(`+${won} bonus coins!`);
    toast(`Free Spin reward: +${won} bonus coins!`);
  };

  return (
    <div className="space-y-5">
      {/* Gender-Specific Hero Header */}
      <div
        className={`relative overflow-hidden rounded-2xl p-5 text-white sm:p-6 ${
          isFemale
            ? 'bg-gradient-to-br from-pink-600 via-rose-500 to-fuchsia-600'
            : 'bg-gradient-to-br from-violet-700 via-indigo-600 to-purple-700'
        }`}
      >
        <img
          src={BANNER_IMG}
          alt=""
          className="absolute inset-0 h-full w-full object-cover opacity-20 mix-blend-overlay"
        />
        <div className="relative z-10 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <div className="text-xs font-medium uppercase tracking-wider text-white/80">
              {isFemale ? 'Female Creator & Boutique Hub' : 'Male Community & Explorer Hub'}
            </div>
            <h2 className="font-display mt-1 text-2xl font-bold tracking-tight">
              Hi, {user.displayName}
            </h2>
            <p className="mt-1 text-xs text-white/85">
              {isFemale
                ? `Earn ${settings.call.femaleSharePercent}% share from calls & live gifts, manage your boutique orders, and post reels.`
                : `Join live rooms, send gifts, explore reels, and play 6 coin games with your wallet balance.`}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {isFemale && settings.shopping.enableShopping && (
              <button
                type="button"
                onClick={() => onNavigate('shop')}
                className="inline-flex items-center gap-1.5 rounded-xl bg-white px-3.5 py-2 text-xs font-semibold text-pink-700 hover:bg-pink-50 cursor-pointer"
              >
                <ShoppingBag className="h-3.5 w-3.5" /> Open Boutique
              </button>
            )}
            {!isFemale && settings.gaming.enableGaming && (
              <button
                type="button"
                onClick={() => onNavigate('games')}
                className="inline-flex items-center gap-1.5 rounded-xl bg-white px-3.5 py-2 text-xs font-semibold text-violet-700 hover:bg-violet-50 cursor-pointer"
              >
                <Gamepad2 className="h-3.5 w-3.5" /> Play Games
              </button>
            )}
            <button
              type="button"
              onClick={() => onNavigate('chat')}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/30 bg-white/15 px-3.5 py-2 text-xs font-semibold text-white backdrop-blur-sm hover:bg-white/25 cursor-pointer"
            >
              <MessageCircle className="h-3.5 w-3.5" /> Messages
            </button>
          </div>
        </div>

        {/* Distinct Quick Metrics */}
        <div className="relative z-10 mt-4 grid grid-cols-3 gap-2.5 border-t border-white/20 pt-3.5 text-xs">
          <div>
            <div className="text-white/75">Coins</div>
            <div className="font-mono text-base font-bold tabular-nums">{user.coins.toLocaleString()}</div>
          </div>
          <div>
            <div className="text-white/75">{isFemale ? 'Est. Value' : 'Bonus Coins'}</div>
            <div className="font-mono text-base font-bold tabular-nums">
              {isFemale
                ? `${sym}${Math.round(user.coins * settings.finance.coinRateBdt).toLocaleString()}`
                : user.bonusCoins.toLocaleString()}
            </div>
          </div>
          <div>
            <div className="text-white/75">Membership</div>
            <div className="font-display text-base font-bold">{user.membership}</div>
          </div>
        </div>
      </div>

      {/* Install Bonus Banner (Section 5) */}
      {settings.install.enableInstallBanner && !installClaimed && (
        <div className="flex flex-col items-start justify-between gap-3 rounded-2xl border border-violet-200 bg-violet-50 p-4 sm:flex-row sm:items-center dark:border-violet-900/60 dark:bg-violet-950/30">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-violet-600 text-white">
              <Smartphone className="h-5 w-5" />
            </div>
            <div>
              <div className="text-sm font-semibold text-slate-900 dark:text-white">{settings.install.titleText}</div>
              <div className="text-xs text-slate-600 dark:text-slate-400">{settings.install.subtitleText}</div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              updateUser({ bonusCoins: user.bonusCoins + settings.install.bonusCoins });
              setInstallClaimed(true);
              toast(`Claimed +${settings.install.bonusCoins} install bonus coins!`);
            }}
            className="rounded-xl bg-violet-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-violet-700 cursor-pointer"
          >
            {settings.install.buttonText} (+{settings.install.bonusCoins})
          </button>
        </div>
      )}

      {/* Story Strip — ONLY visible when Section 24 Enable Story is ON */}
      {settings.features.enableStory && (
        <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-2 text-xs font-semibold text-slate-700 dark:text-slate-300">Stories</div>
          <div className="flex gap-3 overflow-x-auto pb-1">
            {suggested.map((s) => (
              <div key={s.id} className="flex shrink-0 flex-col items-center gap-1">
                <div className="flex h-14 w-14 items-center justify-center rounded-full border-2 border-pink-500 bg-pink-50 text-sm font-bold text-pink-700 dark:bg-pink-950/60 dark:text-pink-300">
                  {s.displayName.slice(0, 1)}
                </div>
                <span className="max-w-14 truncate text-[11px] text-slate-600 dark:text-slate-400">
                  {s.displayName.split(' ')[0]}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Banner Slider (Section 4) */}
      {settings.home.showBannerSlider && currentBanner && (
        <div className="flex items-center justify-between gap-4 rounded-2xl border border-pink-200 bg-gradient-to-r from-violet-50 to-pink-50 p-4 dark:border-slate-800 dark:from-slate-900 dark:to-slate-900">
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-wide text-violet-600 dark:text-violet-400">
              Featured Campaign
            </div>
            <div className="font-display mt-0.5 text-base font-semibold text-slate-900 dark:text-white">
              {currentBanner.title}
            </div>
            <div className="text-xs text-slate-500">
              Valid {currentBanner.startDate} – {currentBanner.endDate}
            </div>
          </div>
          {activeBanners.length > 1 && (
            <button
              type="button"
              onClick={() => setBannerIdx((i) => i + 1)}
              className="shrink-0 rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 cursor-pointer"
            >
              Next ({(bannerIdx % activeBanners.length) + 1}/{activeBanners.length})
            </button>
          )}
        </div>
      )}

      {/* Daily Check-in & Free Spin (Section 24 toggles) */}
      {(settings.features.enableDailyCheckIn || settings.features.enableFreeSpin) && (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {settings.features.enableDailyCheckIn && (
            <div className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
              <div>
                <div className="text-sm font-semibold">Daily Check-in</div>
                <div className="text-xs text-slate-500">+15 free bonus coins today</div>
              </div>
              <button
                type="button"
                disabled={dailyClaimed}
                onClick={() => {
                  updateUser({ bonusCoins: user.bonusCoins + 15 });
                  setDailyClaimed(true);
                  toast('Daily check-in complete: +15 bonus coins!');
                }}
                className="rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-50 cursor-pointer"
              >
                {dailyClaimed ? 'Claimed' : 'Check In'}
              </button>
            </div>
          )}
          {settings.features.enableFreeSpin && (
            <div className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
              <div>
                <div className="text-sm font-semibold">Daily Free Spin</div>
                <div className="text-xs text-slate-500">{spinResult || 'Spin to win 5–50 bonus coins'}</div>
              </div>
              <button
                type="button"
                onClick={handleFreeSpin}
                className="rounded-xl bg-amber-500 px-3 py-1.5 text-xs font-semibold text-white hover:bg-amber-600 cursor-pointer"
              >
                Spin Now
              </button>
            </div>
          )}
        </div>
      )}

      {/* Live Avatars Row (Section 4 & 12) */}
      {settings.home.showLiveAvatars && settings.features.enableLive && (
        <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-3 flex items-center justify-between">
            <div className="flex items-center gap-2 text-sm font-semibold">
              <Radio className="h-4 w-4 text-rose-500" />
              Live Hosts
            </div>
            <span className="text-xs text-slate-500">{liveHistory.length} rooms</span>
          </div>
          <div className="flex gap-3 overflow-x-auto pb-1">
            {liveHistory.map((item) => (
              <div
                key={item.id}
                className="flex min-w-[200px] shrink-0 flex-col justify-between rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-950"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate text-xs font-semibold">{item.hostName}</span>
                    <span className="text-[11px] font-medium text-rose-500">{item.status}</span>
                  </div>
                  <div className="mt-1 truncate text-xs text-slate-500">{item.title}</div>
                </div>
                {settings.features.enableGift && gifts[0] && (
                  <button
                    type="button"
                    onClick={() => handleSendGift(item.hostName, gifts[0].name, gifts[0].coinCost, gifts[0].femaleShare)}
                    className="mt-2.5 inline-flex items-center justify-center gap-1 rounded-lg bg-pink-600 px-2.5 py-1.5 text-[11px] font-semibold text-white hover:bg-pink-700 cursor-pointer"
                  >
                    <Gift className="h-3 w-3" /> Send {gifts[0].name} ({gifts[0].coinCost})
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Create Post Composer */}
      <form
        onSubmit={handlePublishPost}
        className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900"
      >
        <div className="flex items-center justify-between pb-2">
          <span className="text-sm font-semibold">Create Post</span>
          <span className="text-[11px] text-slate-500">
            Warnings: {user.warnings}/{settings.contentDetection.maxWarnings}
          </span>
        </div>
        <textarea
          rows={2}
          value={postText}
          onChange={(e) => setPostText(e.target.value)}
          placeholder="Share an update with the SKP community… (no phone numbers or outside links)"
          className="w-full rounded-xl border border-slate-300 bg-slate-50 p-3 text-sm outline-none focus:border-violet-600 dark:border-slate-700 dark:bg-slate-950"
        />
        <div className="mt-2.5 flex justify-end">
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-violet-600 to-pink-500 px-4 py-2 text-xs font-semibold text-white hover:opacity-95 cursor-pointer"
          >
            <Send className="h-3.5 w-3.5" /> Publish Post
          </button>
        </div>
      </form>

      {/* News Feed */}
      <div className="space-y-4">
        {posts.map((post) => (
          <article
            key={post.id}
            className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div
                  className={`flex h-9 w-9 items-center justify-center rounded-full text-xs font-bold text-white ${
                    post.authorGender === 'Female' ? 'bg-pink-500' : 'bg-violet-600'
                  }`}
                >
                  {post.authorName.slice(0, 1)}
                </div>
                <div>
                  <div className="flex items-center gap-1.5 text-sm font-semibold">
                    {post.authorName}
                    {post.authorMembership !== 'Free' && (
                      <Crown className="h-3.5 w-3.5 text-amber-500" />
                    )}
                  </div>
                  <div className="text-[11px] text-slate-500">
                    {post.authorGender} · {post.createdAt}
                    {post.boosted ? ' · Boosted' : ''}
                  </div>
                </div>
              </div>
              {settings.features.enableBoost && !post.boosted && (
                <button
                  type="button"
                  onClick={() => handleBoostPost(post.id)}
                  className="inline-flex items-center gap-1 rounded-lg border border-amber-300 bg-amber-50 px-2.5 py-1 text-[11px] font-semibold text-amber-800 hover:bg-amber-100 dark:border-amber-800 dark:bg-amber-950/50 dark:text-amber-300 cursor-pointer"
                >
                  <Zap className="h-3 w-3" /> Boost
                </button>
              )}
            </div>

            <p className="mt-3 text-sm leading-relaxed text-slate-800 dark:text-slate-200">{post.body}</p>

            <div className="mt-3 flex items-center gap-4 border-t border-slate-100 pt-2.5 text-xs dark:border-slate-800">
              <button
                type="button"
                onClick={() =>
                  setPosts((prev) =>
                    prev.map((p) =>
                      p.id === post.id
                        ? { ...p, liked: !p.liked, likes: p.liked ? p.likes - 1 : p.likes + 1 }
                        : p,
                    ),
                  )
                }
                className={`inline-flex items-center gap-1.5 font-medium cursor-pointer ${
                  post.liked ? 'text-rose-600' : 'text-slate-600 hover:text-slate-900 dark:text-slate-400'
                }`}
              >
                <Heart className={`h-4 w-4 ${post.liked ? 'fill-rose-600' : ''}`} />
                <span className="tabular-nums">{post.likes}</span>
              </button>
              <span className="inline-flex items-center gap-1.5 text-slate-600 dark:text-slate-400">
                <MessageCircle className="h-4 w-4" />
                <span className="tabular-nums">{post.comments.length}</span>
              </span>
              <button
                type="button"
                onClick={() => toast('Post link copied to share!')}
                className="inline-flex items-center gap-1.5 text-slate-600 hover:text-slate-900 dark:text-slate-400 cursor-pointer"
              >
                <Share2 className="h-4 w-4" /> Share
              </button>
            </div>

            {post.comments.length > 0 && (
              <div className="mt-2.5 space-y-1.5 rounded-xl bg-slate-50 p-2.5 text-xs dark:bg-slate-950">
                {post.comments.map((c, idx) => (
                  <div key={idx} className="text-slate-700 dark:text-slate-300">
                    {c}
                  </div>
                ))}
              </div>
            )}

            <div className="mt-2.5 flex gap-2">
              <input
                type="text"
                value={commentDrafts[post.id] || ''}
                onChange={(e) => setCommentDrafts((prev) => ({ ...prev, [post.id]: e.target.value }))}
                placeholder="Write a comment…"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs outline-none focus:border-violet-600 dark:border-slate-700 dark:bg-slate-950"
              />
              <button
                type="button"
                onClick={() => {
                  const text = (commentDrafts[post.id] || '').trim();
                  if (!text) return;
                  setPosts((prev) =>
                    prev.map((p) => (p.id === post.id ? { ...p, comments: [...p.comments, `${user.displayName}: ${text}`] } : p)),
                  );
                  setCommentDrafts((prev) => ({ ...prev, [post.id]: '' }));
                }}
                className="shrink-0 rounded-xl bg-slate-900 px-3 py-1.5 text-xs font-medium text-white dark:bg-white dark:text-slate-900 cursor-pointer"
              >
                Send
              </button>
            </div>
          </article>
        ))}
      </div>

      {/* Suggested Users */}
      {settings.home.showSuggestedUsers && (
        <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-3 flex items-center gap-2 text-sm font-semibold">
            <Users className="h-4 w-4 text-violet-600" />
            Suggested Members
          </div>
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {suggested.map((s) => (
              <div key={s.id} className="flex items-center justify-between rounded-xl border border-slate-100 p-2.5 dark:border-slate-800">
                <div>
                  <div className="text-xs font-semibold">{s.displayName}</div>
                  <div className="text-[11px] text-slate-500">{s.gender} · {s.membership}</div>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate('chat')}
                  className="rounded-lg bg-violet-50 px-2.5 py-1 text-[11px] font-semibold text-violet-700 hover:bg-violet-100 dark:bg-violet-950/50 dark:text-violet-300 cursor-pointer"
                >
                  Message
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

// ============================================================================
// REELS (Respects Section 24 Reels Rules)
// ============================================================================

export const ReelsView: React.FC<{ user: UserRecord }> = ({ user }) => {
  const { settings, toast } = useAdmin();
  const [caption, setCaption] = useState('');
  const [reels, setReels] = useState<ReelItem[]>([
    {
      id: 'reel-1',
      creator: 'Nusrat Jahan',
      gender: 'Female',
      caption: 'Festive lookbook preview — soft lavender georgette.',
      music: 'Original Audio · SKP Studio',
      likes: 214,
      liked: false,
      views: 1840,
    },
    {
      id: 'reel-2',
      creator: 'Farhana Akter',
      gender: 'Female',
      caption: 'Quick evening skincare & live host prep!',
      music: 'Soft Acoustic Breeze',
      likes: 389,
      liked: false,
      views: 3120,
    },
  ]);

  if (!settings.features.enableReels) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900">
        Reels are currently disabled by administration.
      </div>
    );
  }

  const canUpload =
    user.gender === 'Female'
      ? settings.features.reelsUploadFemale
      : !settings.features.reelsUploadMaleGoldenOnly || user.membership === 'Golden' || user.membership === 'Premium';

  const handleUpload = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canUpload || !caption.trim()) return;
    setReels((prev) => [
      {
        id: `reel-${Date.now()}`,
        creator: user.displayName,
        gender: user.gender === 'Female' ? 'Female' : 'Male',
        caption: caption.trim(),
        music: settings.features.allowMusic ? 'Trending SKP Audio' : 'Original Audio',
        likes: 0,
        liked: false,
        views: 1,
      },
      ...prev,
    ]);
    setCaption('');
    toast('Reel published to feed!');
  };

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
        <div className="text-sm font-semibold">Upload Reel</div>
        <p className="mt-0.5 text-xs text-slate-500">
          Max {settings.features.maxReelDurationSec}s · {settings.features.maxReelSizeMb} MB
        </p>
        {canUpload ? (
          <form onSubmit={handleUpload} className="mt-3 flex flex-col gap-2 sm:flex-row">
            <input
              type="text"
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              placeholder="Write a reel caption…"
              className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-sm outline-none focus:border-violet-600 dark:border-slate-700 dark:bg-slate-950"
            />
            <button
              type="submit"
              className="shrink-0 rounded-xl bg-gradient-to-r from-violet-600 to-pink-500 px-4 py-2 text-xs font-semibold text-white cursor-pointer"
            >
              Publish Reel
            </button>
          </form>
        ) : (
          <p className="mt-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800 dark:border-amber-900 dark:bg-amber-950/50 dark:text-amber-200">
            {user.gender === 'Male'
              ? 'Male reel uploads require Golden or Premium membership.'
              : 'Reel uploads are currently turned off for your account type.'}
          </p>
        )}
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {reels.map((r) => (
          <div
            key={r.id}
            className="relative flex aspect-[9/13] flex-col justify-between overflow-hidden rounded-2xl bg-gradient-to-br from-slate-900 via-violet-950 to-pink-950 p-4 text-white"
          >
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold">{r.creator}</span>
              <span className="font-mono text-white/75">{r.views.toLocaleString()} views</span>
            </div>
            <div className="flex flex-1 items-center justify-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-white/15 backdrop-blur-sm">
                <Play className="h-5 w-5 fill-white" />
              </div>
            </div>
            <div>
              <p className="text-sm font-medium">{r.caption}</p>
              <div className="mt-2 flex items-center justify-between">
                <span className="text-[11px] text-pink-200">{r.music}</span>
                <button
                  type="button"
                  onClick={() =>
                    setReels((prev) =>
                      prev.map((x) =>
                        x.id === r.id ? { ...x, liked: !x.liked, likes: x.liked ? x.likes - 1 : x.likes + 1 } : x,
                      ),
                    )
                  }
                  className="inline-flex items-center gap-1 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold backdrop-blur-sm cursor-pointer"
                >
                  <Heart className={`h-3.5 w-3.5 ${r.liked ? 'fill-pink-400 text-pink-400' : ''}`} />
                  {r.likes}
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

// ============================================================================
// CHAT / MESSAGES (With /api/content/scan + Coin Deduction + Call Rates)
// ============================================================================

export const ChatView: React.FC<{
  user: UserRecord;
  updateUser: (patch: Partial<UserRecord>) => void;
}> = ({ user, updateUser }) => {
  const { settings, users, toast } = useAdmin();
  const peers = users.filter((u) => u.id !== user.id && !u.isDeleted && u.status === 'Active');
  const [activePeerId, setActivePeerId] = useState(peers[0]?.id || '');
  const [draft, setDraft] = useState('');
  const [threads, setThreads] = useState<Record<string, ChatMsg[]>>({
    [peers[0]?.id || 'default']: [
      { id: 'm1', from: 'them', text: 'Hey! Welcome to SKP. Let us stay inside the app chat!', time: '10:15 AM' },
    ],
  });

  if (!settings.chat.enableChat) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900">
        Messaging is currently paused by administration.
      </div>
    );
  }

  const activePeer = peers.find((p) => p.id === activePeerId) || peers[0];
  const msgs = (activePeer && threads[activePeer.id]) || [];

  const sendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.trim() || !activePeer) return;
    if (draft.length > settings.chat.maxMessageLength) {
      toast(`Max message length is ${settings.chat.maxMessageLength} characters.`, 'error');
      return;
    }
    if (settings.chat.messageCoinDeduction && user.gender === 'Male' && user.coins < settings.chat.coinPerMessage) {
      toast(`Need ${settings.chat.coinPerMessage} coin(s) to send a message.`, 'error');
      return;
    }

    let text = draft.trim();
    let flagged = false;
    try {
      const scan = await apiRequest<{
        flagged: boolean;
        flags: string[];
        sanitizedText: string;
        warnings: number;
        shouldAutoBan: boolean;
      }>('/api/content/scan', {
        method: 'POST',
        body: JSON.stringify({
          text,
          previousWarnings: user.warnings,
          rules: {
            ...settings.contentDetection,
            blockedLanguages: settings.languageFilter.blockedLanguages,
          },
        }),
      });
      if (scan.flagged) {
        flagged = true;
        text = scan.sanitizedText;
        updateUser({
          warnings: scan.warnings,
          ...(scan.shouldAutoBan ? { status: 'Banned' as const } : {}),
        });
        toast(
          scan.shouldAutoBan
            ? `Auto-banned after ${scan.warnings} violations.`
            : `Warning ${scan.warnings}/${settings.contentDetection.maxWarnings}: ${scan.flags.join(', ')}`,
          'error',
        );
      }
    } catch {
      // Allow local send if scanner unavailable
    }

    if (settings.chat.messageCoinDeduction && user.gender === 'Male') {
      updateUser({ coins: Math.max(0, user.coins - settings.chat.coinPerMessage) });
    }

    const nowTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    setThreads((prev) => ({
      ...prev,
      [activePeer.id]: [
        ...(prev[activePeer.id] || []),
        { id: `m-${Date.now()}`, from: 'me', text, time: nowTime, flagged },
      ],
    }));
    setDraft('');
  };

  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
      {/* Peer list */}
      <div className="rounded-2xl border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-900">
        <div className="px-2 pb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
          Conversations
        </div>
        <div className="space-y-1">
          {peers.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => setActivePeerId(p.id)}
              className={`flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left text-xs transition-colors cursor-pointer ${
                activePeer?.id === p.id
                  ? 'bg-violet-50 text-violet-800 dark:bg-violet-950/60 dark:text-violet-200'
                  : 'hover:bg-slate-50 dark:hover:bg-slate-800'
              }`}
            >
              <div
                className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full font-bold text-white ${
                  p.gender === 'Female' ? 'bg-pink-500' : 'bg-violet-600'
                }`}
              >
                {p.displayName.slice(0, 1)}
              </div>
              <div className="min-w-0">
                <div className="truncate font-semibold">{p.displayName}</div>
                <div className="text-[11px] text-slate-500">{p.gender} · {p.membership}</div>
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Thread */}
      <div className="flex min-h-[420px] flex-col rounded-2xl border border-slate-200 bg-white md:col-span-2 dark:border-slate-800 dark:bg-slate-900">
        {activePeer ? (
          <>
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 px-4 py-3 dark:border-slate-800">
              <div>
                <div className="text-sm font-semibold">{activePeer.displayName}</div>
                <div className="text-[11px] text-slate-500">
                  Safety filter ON · {settings.chat.messageCoinDeduction && user.gender === 'Male' ? `${settings.chat.coinPerMessage} coin/msg` : 'Free messaging'}
                </div>
              </div>
              {settings.features.enableAudioVideoCall && (
                <div className="flex gap-2">
                  {settings.call.enableAudioCall && (
                    <button
                      type="button"
                      onClick={() =>
                        toast(`Audio Call started (${settings.call.audioRateCoinsPerMin} coins/min · ${settings.call.femaleSharePercent}% host share).`)
                      }
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium hover:bg-slate-50 dark:border-slate-700 cursor-pointer"
                    >
                      <Phone className="h-3.5 w-3.5 text-emerald-600" /> {settings.call.audioRateCoinsPerMin}/m
                    </button>
                  )}
                  {settings.call.enableVideoCall && (
                    <button
                      type="button"
                      onClick={() =>
                        toast(`Video Call started (${settings.call.videoRateCoinsPerMin} coins/min · ${settings.call.femaleSharePercent}% host share).`)
                      }
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium hover:bg-slate-50 dark:border-slate-700 cursor-pointer"
                    >
                      <Video className="h-3.5 w-3.5 text-violet-600" /> {settings.call.videoRateCoinsPerMin}/m
                    </button>
                  )}
                </div>
              )}
            </div>

            <div className="flex-1 space-y-2.5 overflow-y-auto p-4">
              {msgs.length === 0 ? (
                <p className="py-12 text-center text-xs text-slate-400">Start a safe conversation with {activePeer.displayName}.</p>
              ) : (
                msgs.map((m) => (
                  <div key={m.id} className={`flex ${m.from === 'me' ? 'justify-end' : 'justify-start'}`}>
                    <div
                      className={`max-w-[80%] rounded-2xl px-3.5 py-2 text-xs ${
                        m.from === 'me'
                          ? m.flagged
                            ? 'bg-rose-100 text-rose-900 dark:bg-rose-950 dark:text-rose-200'
                            : 'bg-gradient-to-r from-violet-600 to-pink-500 text-white'
                          : 'bg-slate-100 text-slate-900 dark:bg-slate-800 dark:text-slate-100'
                      }`}
                    >
                      <div>{m.text}</div>
                      <div className="mt-1 text-[10px] opacity-75">
                        {m.time}
                        {m.flagged ? ' · Masked by safety filter' : ''}
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>

            <form onSubmit={sendMessage} className="flex gap-2 border-t border-slate-200 p-3 dark:border-slate-800">
              <input
                type="text"
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                placeholder="Type a message (links/phone auto-filtered)…"
                className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-sm outline-none focus:border-violet-600 dark:border-slate-700 dark:bg-slate-950"
              />
              <button
                type="submit"
                className="shrink-0 rounded-xl bg-violet-600 px-4 py-2 text-xs font-semibold text-white hover:bg-violet-700 cursor-pointer"
              >
                <Send className="h-4 w-4" />
              </button>
            </form>
          </>
        ) : null}
      </div>
    </div>
  );
};

// ============================================================================
// SHOPPING (Female-only boutique driven by Section 11)
// ============================================================================

export const ShoppingView: React.FC<{ user: UserRecord }> = ({ user }) => {
  const { settings, products, setOrders, toast } = useAdmin();
  const [cat, setCat] = useState('All');
  const sym = settings.languageCurrency.currencySymbol;

  if (!settings.features.enableShopping || !settings.shopping.enableShopping) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900">
        Shopping is currently disabled by administration.
      </div>
    );
  }

  if (user.gender !== 'Female') {
    return (
      <div className="rounded-2xl border border-pink-200 bg-pink-50 p-8 text-center dark:border-pink-900/60 dark:bg-pink-950/30">
        <ShoppingBag className="mx-auto h-8 w-8 text-pink-600" />
        <h3 className="font-display mt-3 text-base font-semibold text-slate-900 dark:text-white">
          Women & Kids Boutique
        </h3>
        <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
          Per platform rules, Shopping access is exclusive to Female members. Switch to a Female account to browse and order.
        </p>
      </div>
    );
  }

  const list = products
    .filter((p) => p.active && (!settings.shopping.hideOutOfStock || p.stock > 0))
    .filter((p) => cat === 'All' || p.category === cat);

  const placeOrder = (productId: string, name: string, price: number) => {
    const now = new Date().toISOString();
    const order: OrderRecord = {
      id: `ord-${Date.now()}`,
      userId: user.id,
      userName: user.displayName,
      productName: name,
      quantity: 1,
      total: price,
      paymentMethod: settings.shopping.codEnabled ? 'COD' : 'Wallet',
      status: 'Pending',
      createdAt: now,
      updatedAt: now,
    };
    setOrders((prev) => [order, ...prev]);
    toast(`Order placed for ${name} (${sym}${price}) — sent to Admin Orders queue!`);
    void productId;
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="font-display text-lg font-semibold">SKP Women & Kids Boutique</h2>
          <p className="text-xs text-slate-500">
            Free shipping above {sym}{settings.shopping.freeShippingAbove.toLocaleString()} · {settings.shopping.codEnabled ? 'Cash on Delivery available' : 'Prepaid orders'}
          </p>
        </div>
      </div>

      <div className="flex gap-2 overflow-x-auto pb-1">
        {['All', ...settings.shopping.categories.map((c) => c.name)].map((cName) => (
          <button
            key={cName}
            type="button"
            onClick={() => setCat(cName)}
            className={`shrink-0 rounded-xl border px-3 py-1.5 text-xs font-medium cursor-pointer ${
              cat === cName
                ? 'border-pink-500 bg-pink-600 text-white'
                : 'border-slate-200 bg-white text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
            }`}
          >
            {cName}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {list.map((p) => (
          <div
            key={p.id}
            className="overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900"
          >
            <img
              src={productImageFor(p.name, p.imageUrl)}
              alt={p.name}
              className="aspect-[3/4] w-full object-cover"
            />
            <div className="p-3.5">
              <div className="text-[11px] font-medium text-pink-600">{p.category}</div>
              <div className="mt-0.5 text-sm font-semibold">{p.name}</div>
              <div className="mt-1 flex items-baseline gap-2">
                <span className="font-mono text-base font-bold tabular-nums">{sym}{p.price.toLocaleString()}</span>
                {p.comparePrice > p.price && (
                  <span className="font-mono text-xs text-slate-400 line-through">{sym}{p.comparePrice.toLocaleString()}</span>
                )}
              </div>
              {settings.shopping.showStock && (
                <div className="mt-1 text-[11px] text-slate-500">In stock: {p.stock}</div>
              )}
              <button
                type="button"
                onClick={() => placeOrder(p.id, p.name, p.price)}
                className="mt-3 w-full rounded-xl bg-gradient-to-r from-pink-600 to-fuchsia-600 px-3 py-2 text-xs font-semibold text-white hover:opacity-95 cursor-pointer"
              >
                Order Now ({settings.shopping.codEnabled ? 'COD' : 'Wallet'})
              </button>
            </div>
          </div>
        ))}
      </div>

      <p className="rounded-xl border border-slate-200 bg-white p-3 text-xs text-slate-500 dark:border-slate-800 dark:bg-slate-900">
        Return Policy: {settings.shopping.returnPolicy}
      </p>
    </div>
  );
};

// ============================================================================
// GAMING (All 6 Playable Games from Section 10)
// ============================================================================

export const GamingView: React.FC<{
  user: UserRecord;
  updateUser: (patch: Partial<UserRecord>) => void;
}> = ({ user, updateUser }) => {
  const { settings, users, toast } = useAdmin();
  const [bet, setBet] = useState(Math.max(10, settings.gaming.minBet));
  const [lastResult, setLastResult] = useState<{ game: string; won: boolean; delta: number; note: string } | null>(null);

  if (!settings.features.enableGaming || !settings.gaming.enableGaming) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900">
        Gaming is currently disabled by administration.
      </div>
    );
  }

  const gameList = Object.entries(settings.gaming.games);

  const playGame = (label: string, cost: number) => {
    const stake = Math.max(cost, Math.min(settings.gaming.maxBet, bet));
    if (user.coins < stake) {
      toast(`Need at least ${stake} coins to play ${label}.`, 'error');
      return;
    }
    const winRoll = Math.random();
    const won = winRoll > 0.52;
    const multiplier = won ? (winRoll > 0.85 ? 3 : 2) : 0;
    const delta = won ? stake * (multiplier - 1) : -stake;
    updateUser({ coins: Math.max(0, user.coins + delta) });
    const note = won ? `${multiplier}× Multiplier Win!` : 'Better luck next round!';
    setLastResult({ game: label, won, delta, note });
    toast(won ? `${label}: Won +${delta} coins!` : `${label}: −${stake} coins.`, won ? 'success' : 'info');
  };

  const leaderboard = useMemo(
    () => [...users].filter((u) => !u.isDeleted).sort((a, b) => b.coins - a.coins).slice(0, 5),
    [users],
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-violet-200 bg-gradient-to-r from-violet-900 to-indigo-900 p-5 text-white dark:border-violet-800">
        <div>
          <div className="flex items-center gap-2 text-xs uppercase tracking-wider text-violet-200">
            <Flame className="h-4 w-4 text-amber-400" /> SKP Gaming Lounge
          </div>
          <div className="font-display mt-1 text-xl font-bold tabular-nums">
            Wallet: {user.coins.toLocaleString()} coins
          </div>
        </div>
        <div className="flex items-center gap-2 text-xs">
          <span>Stake:</span>
          <input
            type="number"
            min={settings.gaming.minBet}
            max={settings.gaming.maxBet}
            value={bet}
            onChange={(e) => setBet(Number(e.target.value) || settings.gaming.minBet)}
            className="w-24 rounded-lg border border-white/30 bg-white/10 px-2.5 py-1.5 font-mono text-white outline-none"
          />
        </div>
      </div>

      {lastResult && (
        <div
          className={`rounded-xl border p-3.5 text-sm font-medium ${
            lastResult.won
              ? 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/50 dark:text-emerald-200'
              : 'border-slate-200 bg-slate-50 text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300'
          }`}
        >
          {lastResult.game}: {lastResult.note} ({lastResult.delta >= 0 ? `+${lastResult.delta}` : lastResult.delta} coins)
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {gameList.map(([key, cfg]) => (
          <div
            key={key}
            className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900"
          >
            <div>
              <div className="flex items-center justify-between">
                <span className="font-display text-base font-semibold">{cfg.label}</span>
                <span className={`text-[11px] font-semibold ${cfg.enabled ? 'text-emerald-600' : 'text-slate-400'}`}>
                  {cfg.enabled ? 'LIVE' : 'OFF'}
                </span>
              </div>
              <p className="mt-1 text-xs text-slate-500">Min entry: {cfg.coinCost} coins</p>
            </div>
            <button
              type="button"
              disabled={!cfg.enabled}
              onClick={() => playGame(cfg.label, cfg.coinCost)}
              className="mt-4 w-full rounded-xl bg-violet-600 px-3 py-2 text-xs font-semibold text-white hover:bg-violet-700 disabled:opacity-40 cursor-pointer"
            >
              Play Now
            </button>
          </div>
        ))}
      </div>

      {settings.gaming.leaderboardEnabled && (
        <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-3 text-sm font-semibold">Top Players Leaderboard</div>
          <div className="divide-y divide-slate-100 text-xs dark:divide-slate-800">
            {leaderboard.map((u, idx) => (
              <div key={u.id} className="flex items-center justify-between py-2">
                <span>#{idx + 1} · {u.displayName} ({u.gender})</span>
                <span className="font-mono font-semibold tabular-nums">{u.coins.toLocaleString()} coins</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

// ============================================================================
// PROFILE, WALLET (DEPOSIT/WITHDRAW), REFERRAL & FAQ
// ============================================================================

export const ProfileView: React.FC<{
  user: UserRecord;
  updateUser: (patch: Partial<UserRecord>) => void;
  onLogout: () => void;
}> = ({ user, updateUser, onLogout }) => {
  const { settings, setDeposits, setWithdrawals, faqs, toast } = useAdmin();
  const [bio, setBio] = useState(`Member of ${settings.branding.appName} — ${user.gender} community.`);
  const [depAmount, setDepAmount] = useState(500);
  const [depTxnId, setDepTxnId] = useState('');
  const enabledPayments = settings.payments.methods.filter((m) => m.enabled);
  const [depMethod, setDepMethod] = useState(enabledPayments[0]?.name || 'bKash');
  const [wdAmount, setWdAmount] = useState(settings.withdrawalRules.minWithdrawal);
  const [wdAccount, setWdAccount] = useState(user.phone);
  const sym = settings.languageCurrency.currencySymbol;
  const p = settings.profile;

  const submitDeposit = (e: React.FormEvent) => {
    e.preventDefault();
    if (depAmount <= 0 || !depTxnId.trim()) {
      toast('Enter a valid amount and transaction ID.', 'error');
      return;
    }
    const now = new Date().toISOString();
    const rec: DepositRecord = {
      id: `dep-${Date.now()}`,
      userId: user.id,
      userName: user.displayName,
      method: depMethod,
      amount: depAmount,
      coins: Math.round(depAmount / settings.finance.coinRateBdt),
      txnId: depTxnId.trim(),
      screenshotUrl: '',
      status: 'Pending',
      adminNote: '',
      createdAt: now,
      updatedAt: now,
    };
    setDeposits((prev) => [rec, ...prev]);
    setDepTxnId('');
    toast('Deposit request submitted for admin approval!');
  };

  const submitWithdrawal = (e: React.FormEvent) => {
    e.preventDefault();
    const rules = settings.withdrawalRules;
    if (wdAmount < rules.minWithdrawal || wdAmount > rules.maxWithdrawal) {
      toast(`Withdrawal must be between ${sym}${rules.minWithdrawal} and ${sym}${rules.maxWithdrawal}.`, 'error');
      return;
    }
    const fee = Math.round((wdAmount * rules.withdrawalFeePercent) / 100);
    const coinsNeeded = Math.round(wdAmount / settings.finance.coinRateBdt);
    if (user.coins < coinsNeeded) {
      toast(`Insufficient coins. Need ${coinsNeeded.toLocaleString()} coins.`, 'error');
      return;
    }
    const now = new Date().toISOString();
    const rec: WithdrawalRecord = {
      id: `wd-${Date.now()}`,
      userId: user.id,
      userName: user.displayName,
      method: depMethod,
      accountNumber: wdAccount.trim() || user.phone,
      amount: wdAmount,
      fee,
      coins: coinsNeeded,
      status: 'Pending',
      adminNote: '',
      createdAt: now,
      updatedAt: now,
    };
    setWithdrawals((prev) => [rec, ...prev]);
    updateUser({ coins: user.coins - coinsNeeded });
    toast(`Withdrawal request of ${sym}${wdAmount} submitted (fee ${sym}${fee})!`);
  };

  return (
    <div className="space-y-5">
      {/* Cover + Profile Header */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
        {p.showCoverPhoto && (
          <div
            className={`h-28 w-full ${
              user.gender === 'Female'
                ? 'bg-gradient-to-r from-pink-500 via-rose-400 to-fuchsia-500'
                : 'bg-gradient-to-r from-violet-600 via-indigo-500 to-purple-600'
            }`}
          />
        )}
        <div className="p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <div
                className={`flex h-14 w-14 items-center justify-center rounded-2xl text-xl font-bold text-white ${
                  user.gender === 'Female' ? 'bg-pink-600' : 'bg-violet-600'
                }`}
              >
                {user.displayName.slice(0, 1)}
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-1.5">
                  <h2 className="font-display text-lg font-bold">{user.displayName}</h2>
                  {p.showVerifiedBadge && <CheckCircle2 className="h-4 w-4 text-sky-500" />}
                  {p.showPremiumBadge && user.membership !== 'Free' && <Crown className="h-4 w-4 text-amber-500" />}
                </div>
                <div className="text-xs text-slate-500">
                  @{user.username} · {user.gender}
                  {p.showLevelBadge ? ` · ${user.membership}` : ''}
                  {p.showKycBadge ? ' · KYC Queue' : ''}
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={onLogout}
              className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100 dark:border-rose-900 dark:bg-rose-950/60 dark:text-rose-300 cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" /> Sign Out
            </button>
          </div>

          {p.showBio && (
            <div className="mt-4">
              <textarea
                rows={2}
                maxLength={p.bioMaxChars}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 p-2.5 text-xs outline-none focus:border-violet-600 dark:border-slate-700 dark:bg-slate-950"
              />
              <div className="mt-1 text-right text-[11px] text-slate-400">
                {bio.length}/{p.bioMaxChars}
              </div>
            </div>
          )}

          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4 text-xs">
            <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-950">
              <div className="text-slate-500">Wallet Coins</div>
              <div className="mt-0.5 font-mono text-base font-bold tabular-nums">{user.coins.toLocaleString()}</div>
            </div>
            <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-950">
              <div className="text-slate-500">Bonus Coins</div>
              <div className="mt-0.5 font-mono text-base font-bold tabular-nums">{user.bonusCoins.toLocaleString()}</div>
            </div>
            {p.profileViewsCounter && (
              <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-950">
                <div className="text-slate-500">Profile Views</div>
                <div className="mt-0.5 font-mono text-base font-bold tabular-nums">1,248</div>
              </div>
            )}
            {p.trustScoreShow && (
              <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-950">
                <div className="text-slate-500">Trust Score</div>
                <div className="mt-0.5 font-mono text-base font-bold text-emerald-600 tabular-nums">
                  {Math.max(40, 98 - user.warnings * 15)}%
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Wallet Deposit & Withdrawal */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <form
          onSubmit={submitDeposit}
          className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900"
        >
          <div className="flex items-center gap-2 text-sm font-semibold">
            <ArrowDownLeft className="h-4 w-4 text-emerald-600" /> Deposit Funds
          </div>
          <select
            value={depMethod}
            onChange={(e) => setDepMethod(e.target.value)}
            className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
          >
            {enabledPayments.map((m) => (
              <option key={m.id} value={m.name}>
                {m.name} {m.accountNumber ? `(${m.accountNumber})` : ''}
              </option>
            ))}
          </select>
          <input
            type="number"
            min={50}
            value={depAmount}
            onChange={(e) => setDepAmount(Number(e.target.value) || 0)}
            placeholder={`Amount (${sym})`}
            className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-sm font-mono dark:border-slate-700 dark:bg-slate-950"
          />
          <input
            type="text"
            value={depTxnId}
            onChange={(e) => setDepTxnId(e.target.value)}
            placeholder="Transaction ID (e.g. BK8921XY)"
            className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-sm font-mono dark:border-slate-700 dark:bg-slate-950"
          />
          <button
            type="submit"
            className="w-full rounded-xl bg-emerald-600 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-700 cursor-pointer"
          >
            Submit Deposit ({Math.round(depAmount / settings.finance.coinRateBdt)} coins)
          </button>
        </form>

        <form
          onSubmit={submitWithdrawal}
          className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900"
        >
          <div className="flex items-center gap-2 text-sm font-semibold">
            <ArrowUpRight className="h-4 w-4 text-violet-600" /> Request Withdrawal
          </div>
          <p className="text-[11px] text-slate-500">
            Limits: {sym}{settings.withdrawalRules.minWithdrawal}–{sym}{settings.withdrawalRules.maxWithdrawal} · Fee {settings.withdrawalRules.withdrawalFeePercent}%
          </p>
          <input
            type="number"
            value={wdAmount}
            onChange={(e) => setWdAmount(Number(e.target.value) || 0)}
            className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-sm font-mono dark:border-slate-700 dark:bg-slate-950"
          />
          <input
            type="text"
            value={wdAccount}
            onChange={(e) => setWdAccount(e.target.value)}
            placeholder="bKash / Nagad Account Number"
            className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-sm font-mono dark:border-slate-700 dark:bg-slate-950"
          />
          <button
            type="submit"
            className="w-full rounded-xl bg-violet-600 px-3 py-2 text-xs font-semibold text-white hover:bg-violet-700 cursor-pointer"
          >
            Request Payout
          </button>
        </form>
      </div>

      {/* Referral Card */}
      {settings.features.enableReferral && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-violet-200 bg-violet-50 p-4 dark:border-violet-900/60 dark:bg-violet-950/30">
          <div className="flex items-center gap-3">
            <Sparkles className="h-5 w-5 text-violet-600" />
            <div>
              <div className="text-sm font-semibold">Invite & Earn +{settings.referral.referralBonusCoins} Coins</div>
              <div className="text-xs text-slate-600 dark:text-slate-400">
                L1 Commission {settings.referral.commissionL1Percent}% · Code: <span className="font-mono font-semibold">{user.username.toUpperCase()}</span>
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => toast('Referral code copied!')}
            className="rounded-xl bg-violet-600 px-3 py-1.5 text-xs font-semibold text-white cursor-pointer"
          >
            Copy Code
          </button>
        </div>
      )}

      {/* Safety Warnings Banner if any */}
      {user.warnings > 0 && (
        <div className="flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800 dark:border-amber-900 dark:bg-amber-950/50 dark:text-amber-200">
          <ShieldAlert className="h-4 w-4 shrink-0" />
          You have {user.warnings}/{settings.contentDetection.maxWarnings} safety warnings. Reaching {settings.contentDetection.maxWarnings} triggers automatic ban.
        </div>
      )}

      {/* Active FAQs */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
        <div className="mb-2 flex items-center gap-2 text-sm font-semibold">
          <Coins className="h-4 w-4 text-amber-500" /> Help & FAQ
        </div>
        <div className="divide-y divide-slate-100 text-xs dark:divide-slate-800">
          {faqs.filter((f) => f.active).map((f) => (
            <div key={f.id} className="py-2.5">
              <div className="font-semibold text-slate-900 dark:text-white">{f.question}</div>
              <div className="mt-0.5 text-slate-500">{f.answer}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
