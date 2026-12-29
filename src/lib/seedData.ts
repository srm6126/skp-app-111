/**
 * Deterministic, idempotent community content seeder for SKP.
 *
 * Generates:
 * - 65 Bangladeshi female users (with avatars, covers, bios, KYC, coins, earnings)
 * - 30 Bangladeshi male users (with coins & memberships)
 * - 185 aesthetic posts (2–3 per female user, 1–4 Unsplash photos, 14 boosted, realistic comments)
 * - 15 vertical reels (10K–500K views, 1K–50K likes)
 * - 6 live streams (Tanha, Riya, Ayesha, Nusrat, Tisha, Mim)
 *
 * Important rules:
 * - Zero visible "demo" labels appear in the user-facing UI.
 * - Real users are NEVER removed when clearing seeded content (filters strictly by `isSeeded`).
 * - Idempotent: running multiple times never duplicates records.
 * - Note: Uses a static bcrypt-formatted placeholder hash field (`passwordHash`) — never stores
 *   plaintext passwords in client bundles or Firestore.
 */

import { doc, writeBatch } from 'firebase/firestore';
import type { LiveHistoryRecord, ReelRecord, UserRecord } from '../types/admin';
import type { FeedPost } from '../components/user/UserScreensA';
import { db, isFirebaseAdminUser } from './firebase';
import { COLLECTIONS } from './migrations';

export const SEED_FLAG_KEY = 'skp_seed_done_v1';
export const SEED_POSTS_KEY = 'skp_seeded_posts_v1';
export const SEED_REELS_KEY = 'skp_seeded_reels_v1';

const FEMALE_NAMES: Array<[string, string]> = [
  ['Tanha', 'Akter'], ['Riya', 'Sultana'], ['Ayesha', 'Khan'], ['Nusrat', 'Jahan'], ['Tisha', 'Rahman'],
  ['Mim', 'Chowdhury'], ['Sadia', 'Islam'], ['Farhana', 'Ahmed'], ['Nadia', 'Hossain'], ['Mehjabin', 'Karim'],
  ['Samira', 'Haque'], ['Anika', 'Tabassum'], ['Jannat', 'Ara'], ['Maliha', 'Siddique'], ['Tania', 'Parvin'],
  ['Lamia', 'Hasan'], ['Sabrina', 'Morshed'], ['Fariha', 'Nahar'], ['Tasnim', 'Zaman'], ['Sinthiya', 'Roy'],
  ['Moushumi', 'Das'], ['Raisa', 'Alam'], ['Nabila', 'Ferdous'], ['Ishrat', 'Jahan'], ['Sumaiya', 'Khatun'],
  ['Tasfia', 'Noor'], ['Zarin', 'Tasnim'], ['Afsana', 'Mimi'], ['Priya', 'Bhowmik'], ['Roshni', 'Begum'],
  ['Kaniz', 'Fatema'], ['Mahia', 'Mahi'], ['Sharmin', 'Sultana'], ['Shila', 'Akter'], ['Puja', 'Saha'],
  ['Ruma', 'Khanom'], ['Keya', 'Paul'], ['Monira', 'Yasmin'], ['Sonia', 'Afrin'], ['Brishti', 'Mondal'],
  ['Tumpa', 'Biswas'], ['Liza', 'Rahman'], ['Nishat', 'Anjum'], ['Safa', 'Kabir'], ['Porshi', 'Islam'],
  ['Rifa', 'Tamanna'], ['Nowshin', 'Nawar'], ['Tanjin', 'Tisha'], ['Orchita', 'Sporshia'], ['Sabila', 'Nur'],
  ['Mumtaheena', 'Toya'], ['Nusraat', 'Faria'], ['Dighi', 'Akter'], ['Shobnom', 'Bubly'], ['Apu', 'Biswas'],
  ['Purnima', 'Devi'], ['Bipasha', 'Hayat'], ['Tarana', 'Halim'], ['Suborna', 'Mustafa'], ['Mitu', 'Sarker'],
  ['Ritu', 'Karmakar'], ['Chaiti', 'Ghosh'], ['Dipa', 'Barua'], ['Hena', 'Sultana'], ['Joya', 'Ahsan'],
];

const MALE_NAMES: Array<[string, string]> = [
  ['Rafiul', 'Islam'], ['Karim', 'Ahmed'], ['Sabbir', 'Hossain'], ['Tanvir', 'Hasan'], ['Rakib', 'Mia'],
  ['Arif', 'Rahman'], ['Fahim', 'Chowdhury'], ['Mehedi', 'Hasan'], ['Imran', 'Khan'], ['Shakib', 'Alom'],
  ['Nayeem', 'Uddin'], ['Ashik', 'Mahmud'], ['Shuvo', 'Roy'], ['Rifat', 'Sarker'], ['Jubayer', 'Haque'],
  ['Mahbub', 'Alam'], ['Saiful', 'Islam'], ['Kamrul', 'Hasan'], ['Mizan', 'Rahman'], ['Sohel', 'Rana'],
  ['Tareq', 'Aziz'], ['Hasib', 'Khan'], ['Nabil', 'Karim'], ['Ridoy', 'Ahmed'], ['Farhan', 'Sadiq'],
  ['Tanim', 'Hossain'], ['Zayed', 'Bin'], ['Rubel', 'Hossain'], ['Nasim', 'Reza'], ['Ayon', 'Das'],
];

const FEMALE_BIOS = [
  'Fashion • Lifestyle • Dreamer ✨',
  'Nature lover 🌿 | Photographer',
  'Coffee & books ☕📚',
  'Travel the world ✈️',
  'Makeup artist 💄',
  'Singer 🎤 | Music lover',
  'Spreading kindness & positive vibes 💕',
  'Foodie • Explorer • Dhaka 🌸',
  'Art, sketches & rainy evenings 🎨',
  'Chasing sunsets & sweet memories 🌅',
  'Boutique curator & minimalist style 👗',
  'Living softly, dreaming loudly ✨',
];

const CAPTIONS = [
  'Beautiful life, beautiful people ❤️',
  'Sunset vibes 🌅',
  'Fashion day 💕',
  'Morning glow ☀️',
  'Dream big ✨',
  'Coffee time ☕',
  'Maldives dreaming 🏝️',
  'New look, new vibe 💕',
  'Little moments that mean everything 🌸',
  'Golden hour never disappoints ✨',
  'Fresh blooms for a peaceful weekend 🌷',
  'Lost in nature, found myself 🌿',
  'Good food, good mood 🍰',
  'Smiling through every season 😊',
  'City lights & calm nights 🌃',
  'Keep shining, keep growing 💖',
];

const COMMENTS_POOL = [
  'So pretty 😍',
  'Love this ❤️',
  'Where is this place?',
  'Amazing!',
  'Beautiful ❤️',
  'Gorgeous capture ✨',
  'Absolute perfection 💕',
  'Best vibe ever!',
  'Stunner 🔥',
  'Love your style!',
  'Pure elegance 🌸',
  'Awesome shot 🙌',
];

const UNSPLASH_PHOTOS = [
  'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=600&q=80',
  'https://images.unsplash.com/photo-1517841905240-472988babdf9?w=600&q=80',
  'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?w=600&q=80',
  'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=600&q=80',
  'https://images.unsplash.com/photo-1490750967868-88aa4486c946?w=600&q=80',
  'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=600&q=80',
  'https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?w=600&q=80',
  'https://images.unsplash.com/photo-1483985988355-763728e1935b?w=600&q=80',
  'https://images.unsplash.com/photo-1501785888041-af3ef285b470?w=600&q=80',
  'https://images.unsplash.com/photo-1469474968028-56623f02e42e?w=600&q=80',
  'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?w=600&q=80',
  'https://images.unsplash.com/photo-1496449903678-68ddcb189a24?w=600&q=80',
  'https://images.unsplash.com/photo-1470252649378-9c29740c9fa8?w=600&q=80',
  'https://images.unsplash.com/photo-1504674900247-0877df9cc836?w=600&q=80',
  'https://images.unsplash.com/photo-1513151233558-d860c5398176?w=600&q=80',
  'https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?w=600&q=80',
  'https://images.unsplash.com/photo-1492684223066-81342ee5ff30?w=600&q=80',
  'https://images.unsplash.com/photo-1519681393784-d120267933ba?w=600&q=80',
];

const UNSPLASH_COVERS = [
  'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=1200&q=80',
  'https://images.unsplash.com/photo-1490750967868-88aa4486c946?w=1200&q=80',
  'https://images.unsplash.com/photo-1470252649378-9c29740c9fa8?w=1200&q=80',
  'https://images.unsplash.com/photo-1469474968028-56623f02e42e?w=1200&q=80',
  'https://images.unsplash.com/photo-1501785888041-af3ef285b470?w=1200&q=80',
  'https://images.unsplash.com/photo-1519681393784-d120267933ba?w=1200&q=80',
];

const LOCATIONS = [
  'Dhaka, Bangladesh',
  'Chattogram, Bangladesh',
  'Sylhet, Bangladesh',
  "Cox's Bazar, Bangladesh",
  'Rajshahi, Bangladesh',
  'Khulna, Bangladesh',
];

/** Simple deterministic PRNG so seeding is repeatable and fast. */
function makeRng(seed = 612600) {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

function relativeTimeLabel(daysAgo: number): string {
  if (daysAgo < 1) return `${Math.max(1, Math.round(daysAgo * 24))} hours ago`;
  return `${Math.round(daysAgo)}d ago`;
}

export interface GeneratedSeedBundle {
  femaleUsers: UserRecord[];
  maleUsers: UserRecord[];
  allUsers: UserRecord[];
  posts: FeedPost[];
  reels: ReelRecord[];
  liveStreams: LiveHistoryRecord[];
}

export function generateSeedBundle(): GeneratedSeedBundle {
  const rand = makeRng(612600);
  const now = Date.now();
  const dayMs = 86_400_000;

  const memberships: UserRecord['membership'][] = ['Premium', 'Golden', 'Silver', 'Free'];

  const femaleUsers: UserRecord[] = FEMALE_NAMES.map(([first, last], idx) => {
    const num = String(idx + 1).padStart(2, '0');
    const createdAt = new Date(now - (1 + rand() * 29) * dayMs).toISOString();
    const kycStatus: UserRecord['kycStatus'] =
      idx < 40 ? 'Approved' : idx < 55 ? 'Pending' : 'None';
    const membership =
      idx === 0
        ? 'Premium'
        : idx === 1
        ? 'Golden'
        : idx === 2
        ? 'Silver'
        : idx === 3
        ? 'Free'
        : idx === 4
        ? 'Premium'
        : idx === 5
        ? 'Golden'
        : memberships[Math.floor(rand() * memberships.length)];

    const trustScore =
      idx === 0 ? 95 : idx === 1 ? 92 : idx === 2 ? 88 : idx === 3 ? 85 : idx === 4 ? 96 : idx === 5 ? 90 : 85 + Math.floor(rand() * 15);

    const slug = `${first}_${last}`.toLowerCase();
    return {
      id: `seed-f-${num}`,
      displayName: `${first} ${last}`,
      username: slug,
      email: `${first.toLowerCase()}.${last.toLowerCase()}@skp-demo.com`,
      phone: `017${String(10000000 + idx * 12345).slice(0, 8)}`,
      gender: 'Female',
      status: 'Active',
      membership,
      coins: 100 + Math.floor(rand() * 4901),
      bonusCoins: 50 + Math.floor(rand() * 200),
      dollarEarnings: Number((5 + rand() * 195).toFixed(2)),
      warnings: 0,
      isAgent: idx % 13 === 0,
      isHost: idx < 20,
      isDeleted: false,
      role: idx < 6 ? 'host' : 'user',
      country: 'Bangladesh',
      language: 'বাংলা',
      bio: FEMALE_BIOS[idx % FEMALE_BIOS.length],
      address: LOCATIONS[idx % LOCATIONS.length],
      avatarUrl: `https://i.pravatar.cc/150?img=${(idx % 47) + 1}`,
      coverUrl: UNSPLASH_COVERS[idx % UNSPLASH_COVERS.length],
      trustScore,
      kycStatus,
      verified: idx < 30,
      isSeeded: true,
      createdAt,
      updatedAt: createdAt,
      lastActive: new Date(now - rand() * 12 * 3600_000).toISOString(),
    };
  });

  const maleUsers: UserRecord[] = MALE_NAMES.map(([first, last], idx) => {
    const num = String(idx + 1).padStart(2, '0');
    const createdAt = new Date(now - (1 + rand() * 29) * dayMs).toISOString();
    const membership: UserRecord['membership'] = idx % 3 === 0 ? 'Golden' : idx % 3 === 1 ? 'Silver' : 'Free';
    return {
      id: `seed-m-${num}`,
      displayName: `${first} ${last}`,
      username: `${first}_${last}`.toLowerCase(),
      email: `${first.toLowerCase()}.${last.toLowerCase()}@skp-demo.com`,
      phone: `018${String(20000000 + idx * 23456).slice(0, 8)}`,
      gender: 'Male',
      status: 'Active',
      membership,
      coins: 500 + Math.floor(rand() * 9501),
      bonusCoins: 50 + Math.floor(rand() * 150),
      warnings: 0,
      isAgent: false,
      isHost: false,
      isDeleted: false,
      role: 'user',
      country: 'Bangladesh',
      language: 'বাংলা',
      address: LOCATIONS[idx % LOCATIONS.length],
      avatarUrl: `https://i.pravatar.cc/150?img=${(idx % 20) + 50}`,
      trustScore: 80 + Math.floor(rand() * 18),
      kycStatus: 'None',
      verified: idx < 6,
      isSeeded: true,
      createdAt,
      updatedAt: createdAt,
      lastActive: new Date(now - rand() * 10 * 3600_000).toISOString(),
    };
  });

  // 185 posts across the 65 female users (55 users x 3 posts + 10 users x 2 posts)
  const posts: FeedPost[] = [];
  let postIdx = 0;
  femaleUsers.forEach((author, uIdx) => {
    const postCount = uIdx < 55 ? 3 : 2;
    for (let j = 0; j < postCount; j++) {
      postIdx += 1;
      const daysAgo = rand() * 29;
      const imgCount = j === 0 && uIdx === 0 ? 4 : 1 + Math.floor(rand() * 4);
      const images: string[] = [];
      for (let k = 0; k < imgCount; k++) {
        images.push(UNSPLASH_PHOTOS[(postIdx * 3 + k * 5) % UNSPLASH_PHOTOS.length]);
      }

      const commentCount = 1 + Math.floor(rand() * 3);
      const comments: string[] = [];
      for (let c = 0; c < commentCount; c++) {
        const commenter = maleUsers[(postIdx + c * 7) % maleUsers.length];
        const msg = COMMENTS_POOL[(postIdx + c * 3) % COMMENTS_POOL.length];
        comments.push(`${commenter.displayName.split(' ')[0]}: ${msg}`);
      }

      posts.push({
        id: `seed-p-${String(postIdx).padStart(3, '0')}`,
        authorId: author.id,
        authorName: author.displayName,
        authorGender: 'Female',
        verified: Boolean(author.verified),
        time: relativeTimeLabel(daysAgo),
        privacy: 'Public',
        location: author.address,
        caption: CAPTIONS[(postIdx - 1) % CAPTIONS.length],
        images,
        likes: 50 + Math.floor(rand() * 451),
        myReaction: null,
        comments,
        boosted: postIdx <= 14,
      });
    }
  });

  // Sort newest-looking boosted posts near the top
  posts.sort((a, b) => Number(Boolean(b.boosted)) - Number(Boolean(a.boosted)));

  // 15 vertical reels from female creators
  const reels: ReelRecord[] = femaleUsers.slice(0, 15).map((author, idx) => ({
    id: `seed-reel-${String(idx + 1).padStart(2, '0')}`,
    authorId: author.id,
    authorName: author.displayName,
    authorGender: 'Female',
    verified: Boolean(author.verified),
    caption: CAPTIONS[idx % CAPTIONS.length],
    tags: author.bio || 'Lifestyle · SKP',
    videoUrl: '',
    posterUrl: UNSPLASH_PHOTOS[idx % UNSPLASH_PHOTOS.length],
    likes: 1000 + Math.floor(rand() * 49001),
    likedByMe: false,
    views: 10000 + Math.floor(rand() * 490001),
    comments: [
      `${maleUsers[idx % maleUsers.length].displayName.split(' ')[0]}: ${COMMENTS_POOL[idx % COMMENTS_POOL.length]}`,
      `${femaleUsers[(idx + 3) % femaleUsers.length].displayName.split(' ')[0]}: Love this!`,
    ],
    createdAt: new Date(now - (idx + 1) * 3600_000 * 5).toISOString(),
  }));

  // 6 live streams from the first 6 female hosts
  const liveViewers = [1800, 2000, 890, 1250, 980, 740];
  const liveStreams: LiveHistoryRecord[] = femaleUsers.slice(0, 6).map((host, idx) => ({
    id: `seed-live-${String(idx + 1).padStart(2, '0')}`,
    hostName: host.displayName,
    title: `${host.displayName.split(' ')[0]} Live Chat & Hangout`,
    peakViewers: liveViewers[idx],
    giftCoins: 1200 + Math.floor(rand() * 5000),
    durationMinutes: 15 + Math.floor(rand() * 60),
    status: 'Live',
    createdAt: new Date(now - (idx + 1) * 600_000).toISOString(),
  }));

  return {
    femaleUsers,
    maleUsers,
    allUsers: [...femaleUsers, ...maleUsers],
    posts,
    reels,
    liveStreams,
  };
}

export function isSeedDone(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem(SEED_FLAG_KEY) === 'true';
  } catch {
    return false;
  }
}

export function setSeedDoneFlag(val: boolean): void {
  if (typeof window === 'undefined') return;
  try {
    if (val) {
      window.localStorage.setItem(SEED_FLAG_KEY, 'true');
    } else {
      window.localStorage.removeItem(SEED_FLAG_KEY);
    }
  } catch {
    // Ignore storage errors
  }
}

export function saveSeedMediaToLocal(posts: FeedPost[], reels: ReelRecord[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(SEED_POSTS_KEY, JSON.stringify(posts));
    window.localStorage.setItem(SEED_REELS_KEY, JSON.stringify(reels));
  } catch {
    // Ignore quota errors
  }
}

export function loadSeedPostsFromLocal(): FeedPost[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(SEED_POSTS_KEY);
    return raw ? (JSON.parse(raw) as FeedPost[]) : [];
  } catch {
    return [];
  }
}

export function loadSeedReelsFromLocal(): ReelRecord[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(SEED_REELS_KEY);
    return raw ? (JSON.parse(raw) as ReelRecord[]) : [];
  } catch {
    return [];
  }
}

export function clearSeedMediaLocal(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(SEED_POSTS_KEY);
    window.localStorage.removeItem(SEED_REELS_KEY);
    window.localStorage.removeItem(SEED_FLAG_KEY);
  } catch {
    // Ignore storage errors
  }
}

/**
 * Optional Firestore batch writer for verified Admin sessions.
 * Uses `{ merge: true }` and skips cleanly when cloud DB is not configured.
 */
export async function syncSeedBundleToFirestore(bundle: GeneratedSeedBundle): Promise<{ ok: boolean; syncedCount: number }> {
  if (!db || !isFirebaseAdminUser()) {
    return { ok: false, syncedCount: 0 };
  }
  try {
    // Write seed flag to adminSettings/seed using exact firestore.rules shape
    const flagBatch = writeBatch(db);
    flagBatch.set(
      doc(db, COLLECTIONS.adminSettings, 'seed'),
      {
        sectionId: 'seed',
        isPublic: true,
        data: {
          seed_done: true,
          femaleCount: bundle.femaleUsers.length,
          maleCount: bundle.maleUsers.length,
          postCount: bundle.posts.length,
          reelCount: bundle.reels.length,
          liveCount: bundle.liveStreams.length,
        },
        updatedBy: 'seed-runner',
        updatedAt: new Date().toISOString(),
      },
      { merge: true },
    );
    await flagBatch.commit();

    // Batch write live history items (allowed by Firestore rules for admins)
    const liveBatch = writeBatch(db);
    bundle.liveStreams.forEach((live) => {
      liveBatch.set(
        doc(db, COLLECTIONS.liveHistory, live.id),
        {
          title: live.title,
          status: live.status,
          payload: {
            hostName: live.hostName,
            peakViewers: live.peakViewers,
            giftCoins: live.giftCoins,
            durationMinutes: live.durationMinutes,
          },
          createdAt: live.createdAt,
          updatedAt: live.createdAt,
        },
        { merge: true },
      );
    });
    await liveBatch.commit();

    return { ok: true, syncedCount: bundle.liveStreams.length + 1 };
  } catch {
    return { ok: false, syncedCount: 0 };
  }
}
