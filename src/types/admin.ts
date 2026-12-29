export type SectionId =
  | 'dashboard'
  | 'branding'
  | 'auth'
  | 'home'
  | 'install'
  | 'users'
  | 'deposits'
  | 'withdrawals'
  | 'kyc'
  | 'gaming'
  | 'shopping'
  | 'live'
  | 'profile'
  | 'call'
  | 'chat'
  | 'gifts'
  | 'payments'
  | 'finance'
  | 'contentDetection'
  | 'languageFilter'
  | 'support'
  | 'faqTemplates'
  | 'notifications'
  | 'features'
  | 'security'
  | 'session'
  | 'languageCurrency'
  | 'referral'
  | 'boost'
  | 'maintenance'
  | 'bulkActions'
  | 'exportImport'
  | 'systemBackup'
  | 'auditLogs'
  | 'apiConfig';

export interface SectionMeta {
  id: SectionId;
  number: number;
  label: string;
  group: string;
  description: string;
}

export const ADMIN_SECTIONS: SectionMeta[] = [
  { id: 'dashboard', number: 1, label: 'Dashboard', group: 'Overview', description: 'Platform metrics, growth charts, health status, and quick actions' },
  { id: 'branding', number: 2, label: 'Branding & Theme', group: 'Appearance & Growth', description: 'App identity, logos, color system, and dark mode default' },
  { id: 'auth', number: 3, label: 'Auth Pages', group: 'Appearance & Growth', description: 'Sign-in providers, signup gating, verification, and legal copy' },
  { id: 'home', number: 4, label: 'Home Page', group: 'Appearance & Growth', description: 'Banner slider, header theme, promo cards, and ad scheduling' },
  { id: 'install', number: 5, label: 'Install Notification', group: 'Appearance & Growth', description: 'App install prompt, bonus coins, timing, and download link' },
  { id: 'users', number: 6, label: 'User Management', group: 'Users & Finance', description: 'User directory, filters, coin adjustments, bans, and soft delete' },
  { id: 'deposits', number: 7, label: 'Deposit Management', group: 'Users & Finance', description: 'Pending deposit approvals, screenshots, and ledger credits' },
  { id: 'withdrawals', number: 8, label: 'Withdrawal Management', group: 'Users & Finance', description: 'Payout queue, fee rules, auto-approval, and refunds' },
  { id: 'kyc', number: 9, label: 'KYC Management', group: 'Users & Finance', description: 'Document requirements, review queue, and rejection templates' },
  { id: 'gaming', number: 10, label: 'Gaming Control', group: 'Products & Media', description: 'Six game modules, costs, result modes, bet limits, and leaderboard' },
  { id: 'shopping', number: 11, label: 'Shopping Control', group: 'Products & Media', description: 'Female-only catalog, categories, stock rules, and order fulfillment' },
  { id: 'live', number: 12, label: 'Live Control', group: 'Products & Media', description: 'Streaming caps, host approvals, gift toggles, and session history' },
  { id: 'profile', number: 13, label: 'Profile Control', group: 'Products & Media', description: 'Badges, covers, bio limits, earnings visibility, and trust score' },
  { id: 'call', number: 14, label: 'Call Control', group: 'Products & Media', description: 'Audio/video call rates, revenue splits, duration caps, and recording' },
  { id: 'chat', number: 15, label: 'Chat Control', group: 'Products & Media', description: 'Message media permissions, coin deduction, and word blocking' },
  { id: 'gifts', number: 16, label: 'Gift Management', group: 'Products & Media', description: 'Virtual gift pricing, female share %, and transfer history' },
  { id: 'payments', number: 17, label: 'Payment Methods', group: 'Users & Finance', description: 'bKash, Nagad, Rocket, Binance, PayPal, cards, and bank rails' },
  { id: 'finance', number: 18, label: 'Finance Rules', group: 'Users & Finance', description: 'Coin exchange rates, peak pricing, and membership tiers' },
  { id: 'contentDetection', number: 19, label: 'Content Detection', group: 'Trust & Safety', description: 'Links, phone, email, adult/spam detection, and 3-warning auto-ban' },
  { id: 'languageFilter', number: 20, label: 'Language & Media Filter', group: 'Trust & Safety', description: 'Blocked languages, audio/video/live/bio filters, and bans' },
  { id: 'support', number: 21, label: 'Support & Reports', group: 'Trust & Safety', description: 'Ticket queue, live support hours, offline reply, and user reports' },
  { id: 'faqTemplates', number: 22, label: 'FAQ & Templates', group: 'Communications', description: 'Help center FAQs and Email, SMS, and Push variable templates' },
  { id: 'notifications', number: 23, label: 'Notification & Banner', group: 'Communications', description: 'Targeted broadcasts, schedules, popups, and legal URLs' },
  { id: 'features', number: 24, label: 'Feature Toggles', group: 'System & Security', description: 'Global switches for Reels, Live, Gaming, Shopping, Story, and more' },
  { id: 'security', number: 25, label: 'Security', group: 'System & Security', description: 'Admin 2FA, lockouts, IP rules, suspicious alerts, and device checks' },
  { id: 'session', number: 26, label: 'Session & Auto Logout', group: 'System & Security', description: 'Auto-logout toggle, inactivity timers, Remember Me, and force logout' },
  { id: 'languageCurrency', number: 27, label: 'Language & Currency', group: 'Appearance & Growth', description: 'Locale defaults, available languages, BDT/USD/EUR conversion rates' },
  { id: 'referral', number: 28, label: 'Referral / Agent / Host', group: 'Users & Finance', description: 'Multi-level referral bonuses, agent and host commission rules' },
  { id: 'boost', number: 29, label: 'Boost System', group: 'Appearance & Growth', description: 'Post promotion coin packages, reach multiplier, and boost history' },
  { id: 'maintenance', number: 30, label: 'Maintenance & Force Update', group: 'System & Security', description: 'Maintenance lockdown, IP whitelist, and minimum version gating' },
  { id: 'bulkActions', number: 31, label: 'Bulk Actions & Soft Delete', group: 'Users & Finance', description: 'Multi-select user bans, bonuses, notices, and recycle bin' },
  { id: 'exportImport', number: 32, label: 'Export / Import', group: 'System & Security', description: 'Download real CSV datasets and export/import settings JSON' },
  { id: 'systemBackup', number: 33, label: 'System & Backup', group: 'System & Security', description: 'Scheduled backup policy, snapshot download, restore, and health' },
  { id: 'auditLogs', number: 34, label: 'Audit & Error Logs', group: 'System & Security', description: 'Filterable audit trail, error logs, and login history with CSV export' },
  { id: 'apiConfig', number: 35, label: 'API Configuration', group: 'System & Security', description: 'AES-256-GCM encrypted provider keys and live connection testing' },
];

export interface AdBannerItem {
  id: string;
  title: string;
  imageUrl: string;
  link: string;
  startDate: string;
  endDate: string;
  active: boolean;
}

export interface PaymentMethodItem {
  id: string;
  name: string;
  accountNumber: string;
  instructions: string;
  enabled: boolean;
}

export interface UserRecord {
  id: string;
  displayName: string;
  username: string;
  email: string;
  phone: string;
  gender: 'Male' | 'Female' | 'Other';
  status: 'Active' | 'Banned' | 'Suspended' | 'Pending';
  membership: 'Free' | 'Silver' | 'Golden' | 'Premium';
  coins: number;
  bonusCoins: number;
  warnings: number;
  isAgent: boolean;
  isHost: boolean;
  isDeleted: boolean;
  deletedAt?: string;
  role: 'user' | 'agent' | 'host' | 'admin';
  createdAt: string;
  updatedAt: string;
  lastActive?: string;
  ipAddress?: string;
  avatarUrl?: string;
  coverUrl?: string;
  bio?: string;
  address?: string;
  country?: string;
  language?: string;
  trustScore?: number;
  kycStatus?: 'Approved' | 'Pending' | 'None';
  dollarEarnings?: number;
  verified?: boolean;
  isSeeded?: boolean;
  bankInfo?: {
    bankName: string;
    branch: string;
    accountHolder: string;
    accountNumber: string;
  };
  payoutMethods?: {
    bkash?: string;
    nagad?: string;
    rocket?: string;
  };
}

export interface DepositRecord {
  id: string;
  userId: string;
  userName: string;
  method: string;
  amount: number;
  coins: number;
  txnId: string;
  screenshotUrl: string;
  status: 'Pending' | 'Approved' | 'Rejected';
  adminNote: string;
  createdAt: string;
  updatedAt: string;
}

export interface WithdrawalRecord {
  id: string;
  userId: string;
  userName: string;
  method: string;
  accountNumber: string;
  amount: number;
  fee: number;
  coins: number;
  status: 'Pending' | 'Approved' | 'Paid' | 'Rejected';
  adminNote: string;
  createdAt: string;
  updatedAt: string;
}

export interface KycRecord {
  id: string;
  userId: string;
  userName: string;
  documentType: 'NID' | 'Passport' | 'License';
  documentNumber: string;
  frontUrl: string;
  backUrl: string;
  status: 'Pending' | 'Approved' | 'Rejected';
  reason: string;
  createdAt: string;
  updatedAt: string;
}

export interface ProductRecord {
  id: string;
  name: string;
  category: string;
  price: number;
  comparePrice: number;
  stock: number;
  description: string;
  imageUrl: string;
  active: boolean;
  soldCount?: number;
  popularity?: number;
  createdAt: string;
  updatedAt: string;
}

export interface OrderRecord {
  id: string;
  userId: string;
  userName: string;
  productId?: string;
  productName: string;
  productImage?: string;
  quantity: number;
  unitPrice?: number;
  subtotal?: number;
  deliveryCharge?: number;
  total: number;
  paymentMethod: string;
  paymentRef?: string;
  customerName?: string;
  customerPhone?: string;
  deliveryAddress?: string;
  status: 'Pending' | 'Processing' | 'Shipped' | 'Delivered' | 'Cancelled';
  createdAt: string;
  updatedAt: string;
}

export interface ReelRecord {
  id: string;
  authorId: string;
  authorName: string;
  authorGender: 'Female' | 'Male';
  verified: boolean;
  caption: string;
  tags: string;
  videoUrl: string;
  posterUrl?: string;
  likes: number;
  likedByMe?: boolean;
  views: number;
  comments: string[];
  createdAt: string;
  isLocalPreview?: boolean;
}

export interface GiftRecord {
  id: string;
  name: string;
  icon: string;
  coinCost: number;
  femaleShare: number;
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface GiftHistoryRecord {
  id: string;
  senderName: string;
  receiverName: string;
  giftName: string;
  coins: number;
  femaleShareCoins: number;
  createdAt: string;
}

export interface LiveHistoryRecord {
  id: string;
  hostName: string;
  title: string;
  peakViewers: number;
  giftCoins: number;
  durationMinutes: number;
  status: 'Live' | 'Ended' | 'Terminated';
  createdAt: string;
}

export interface SupportTicketRecord {
  id: string;
  userId: string;
  userName: string;
  subject: string;
  priority: 'High' | 'Medium' | 'Low';
  status: 'Open' | 'Replied' | 'Resolved';
  lastMessage: string;
  reply?: string;
  createdAt: string;
  updatedAt: string;
}

export interface UserReportRecord {
  id: string;
  reporterName: string;
  targetUserId: string;
  targetName: string;
  category: string;
  reason: string;
  status: 'Pending' | 'Dismissed' | 'Actioned';
  createdAt: string;
}

export interface FaqRecord {
  id: string;
  category: string;
  question: string;
  answer: string;
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface TemplateRecord {
  id: string;
  channel: 'Email' | 'SMS' | 'Push';
  key: string;
  name: string;
  subject: string;
  body: string;
  updatedAt: string;
}

export interface NotificationRecord {
  id: string;
  audience: 'All' | 'Male' | 'Female' | 'Golden' | 'Selected';
  title: string;
  body: string;
  link: string;
  imageUrl: string;
  scheduledAt: string;
  sound: boolean;
  badge: boolean;
  status: 'Sent' | 'Scheduled';
  createdAt: string;
}

export interface PopupRecord {
  id: string;
  title: string;
  body: string;
  imageUrl: string;
  link: string;
  frequency: 'once' | 'daily' | 'session';
  active: boolean;
  createdAt: string;
}

export interface BoostHistoryRecord {
  id: string;
  userName: string;
  postTitle: string;
  packageLabel: string;
  coins: number;
  durationHours: number;
  reachMultiplier: number;
  status: 'Active' | 'Completed';
  createdAt: string;
}

export interface AuditLogRecord {
  id: string;
  actor: string;
  action: string;
  target: string;
  oldValue: string;
  newValue: string;
  ip: string;
  createdAt: string;
}

export interface ErrorLogRecord {
  id: string;
  level: 'ERROR' | 'WARN' | 'INFO';
  message: string;
  endpoint: string;
  createdAt: string;
}

export interface LoginHistoryRecord {
  id: string;
  user: string;
  device: string;
  ip: string;
  status: 'Success' | 'Failed' | 'Locked';
  createdAt: string;
}

export interface AllAdminSettings {
  branding: {
    appName: string;
    tagline: string;
    appLogoUrl: string;
    faviconUrl: string;
    primaryPurple: string;
    primaryPink: string;
    headerGradientStart: string;
    headerGradientEnd: string;
    backgroundColor: string;
    buttonColor: string;
    textColor: string;
    darkModeDefault: boolean;
  };
  auth: {
    showLogoOnLogin: boolean;
    showAppName: boolean;
    enableGoogleLogin: boolean;
    enableEmailPassword: boolean;
    allowSignup: boolean;
    requireEmailVerify: boolean;
    requireKycOnSignup: boolean;
    welcomeText: string;
    termsConditions: string;
  };
  home: {
    showBannerSlider: boolean;
    bannerRotationSeconds: number;
    homeLogoUrl: string;
    homeHeaderColor: string;
    showSuggestedUsers: boolean;
    showLiveAvatars: boolean;
    showPromoCard: boolean;
    banners: AdBannerItem[];
  };
  install: {
    enableInstallBanner: boolean;
    bonusCoins: number;
    autoDismissSeconds: number;
    titleText: string;
    subtitleText: string;
    buttonText: string;
    installLogoUrl: string;
    downloadUrl: string;
    frequency: 'session' | 'daily' | 'user';
  };
  userRetention: {
    autoDeleteDeletedUsersDays: number;
  };
  withdrawalRules: {
    minWithdrawal: number;
    maxWithdrawal: number;
    withdrawalFeePercent: number;
    autoApproveBelow: number;
    require2FA: boolean;
  };
  kycRules: {
    enableKyc: boolean;
    requiredForWithdrawal: boolean;
    docTypes: { NID: boolean; Passport: boolean; License: boolean };
    autoApproveKyc: boolean;
    reviewTimeHours: number;
    rejectionTemplate: string;
  };
  gaming: {
    enableGaming: boolean;
    games: Record<string, { enabled: boolean; coinCost: number; label: string }>;
    manualResultMode: boolean;
    resultStrategy: 'auto' | 'manual' | 'lowestBet' | 'highestBet';
    forceResult: number;
    minBet: number;
    maxBet: number;
    dailyPlayLimit: number;
    leaderboardEnabled: boolean;
  };
  shopping: {
    enableShopping: boolean;
    categories: { id: string; name: string; iconUrl: string }[];
    showReviews: boolean;
    showStock: boolean;
    hideOutOfStock: boolean;
    minOrderAmount: number;
    freeShippingAbove: number;
    codEnabled: boolean;
    returnPolicy: string;
  };
  live: {
    enableLive: boolean;
    maxViewers: number;
    giftEnabled: boolean;
    autoEndIdleMinutes: number;
    minCoinsToGoLive: number;
    hostApprovalRequired: boolean;
    manualResult: boolean;
  };
  profile: {
    showCoverPhoto: boolean;
    showVerifiedBadge: boolean;
    showLevelBadge: boolean;
    showPremiumBadge: boolean;
    showBio: boolean;
    bioMaxChars: number;
    allowPhotoChange: boolean;
    allowCoverChange: boolean;
    showEarnings: boolean;
    showKycBadge: boolean;
    blockOutsideLinks: boolean;
    profileViewsCounter: boolean;
    trustScoreShow: boolean;
  };
  call: {
    enableAudioCall: boolean;
    enableVideoCall: boolean;
    maxCallDurationMinutes: number;
    minCoinsToStart: number;
    audioRateCoinsPerMin: number;
    videoRateCoinsPerMin: number;
    femaleSharePercent: number;
    platformSharePercent: number;
    autoEndLowBalance: boolean;
    callRecording: boolean;
  };
  chat: {
    enableChat: boolean;
    allowText: boolean;
    allowImage: boolean;
    allowVoice: boolean;
    maxMessageLength: number;
    maxImageSizeMb: number;
    blockPhoneNumbers: boolean;
    blockOutsideLinks: boolean;
    chatHistoryDays: number;
    messageCoinDeduction: boolean;
    coinPerMessage: number;
    blockedWords: string;
  };
  payments: {
    methods: PaymentMethodItem[];
  };
  finance: {
    coinRateBdt: number;
    peakHoursRate: number;
    normalHoursRate: number;
    membershipPrices: { Free: number; Silver: number; Golden: number; Premium: number };
    membershipDurationDays: number;
    autoRenewal: boolean;
    upgradeRule: 'Deposit' | 'Admin';
    gracePeriodDays: number;
  };
  contentDetection: {
    enableAiDetection: boolean;
    detectOutsideLinks: boolean;
    detectPhoneNumbers: boolean;
    detectEmail: boolean;
    detectBannedWords: boolean;
    detectAdultContent: boolean;
    detectSpam: boolean;
    sensitivity: 'Low' | 'Medium' | 'High';
    blockedWords: string;
    autoBlock: boolean;
    replaceWithStars: boolean;
    maxWarnings: number;
    autoBanOnThird: boolean;
    warningTemplate: string;
  };
  languageFilter: {
    blockedLanguages: string[];
    allowedLanguages: string[];
    detectForeignLanguage: boolean;
    audioMessageFilter: boolean;
    videoMessageFilter: boolean;
    liveChatFilter: boolean;
    commentFilter: boolean;
    bioFilter: boolean;
    usernameFilter: boolean;
    autoReplaceStars: boolean;
    warningCountResetDays: number;
    maxWarningsBeforeBan: number;
    banDurationDays: number;
    autoBanOnThird: boolean;
  };
  supportConfig: {
    liveChatSupport: boolean;
    workingHoursStart: string;
    workingHoursEnd: string;
    autoReplyOffline: boolean;
    offlineReplyMessage: string;
    reportCategories: string[];
    faqCategories: string[];
  };
  notificationConfig: {
    popupFrequency: 'once' | 'daily' | 'session';
    legalPrivacyUrl: string;
    legalTermsUrl: string;
    legalRefundUrl: string;
    legalSupportUrl: string;
  };
  features: {
    enableReels: boolean;
    reelsUploadFemale: boolean;
    reelsUploadMaleGoldenOnly: boolean;
    maxReelDurationSec: number;
    maxReelSizeMb: number;
    allowMusic: boolean;
    enableLive: boolean;
    enableGaming: boolean;
    enableShopping: boolean;
    enableAudioVideoCall: boolean;
    enableGift: boolean;
    enableReferral: boolean;
    enableDailyCheckIn: boolean;
    enableFreeSpin: boolean;
    enableBoost: boolean;
    enableStory: boolean;
  };
  security: {
    adminTwoFactorAuth: boolean;
    loginAttemptLimit: number;
    lockoutMinutes: number;
    sessionTimeoutMinutes: number;
    ipWhitelist: string;
    blockedIps: string;
    suspiciousAlert: boolean;
    suspensionDurationDays: number;
    autoSuspendOnThreeWarnings: boolean;
    deviceFingerprint: boolean;
  };
  session: {
    autoLogoutEnable: boolean;
    inactivityTimeoutMinutes: number;
    backgroundInactivityTimeoutMinutes: number;
    rememberMeEnable: boolean;
    sessionTimeoutMinutes: number;
    tokenExpiryDays: number;
    activeSessionsLimit: number;
  };
  languageCurrency: {
    defaultLanguage: 'English' | 'বাংলা' | 'Hindi' | 'Arabic';
    availableLanguages: string[];
    currencySymbol: string;
    currencyCode: string;
    usdRate: number;
    eurRate: number;
    autoCurrencyDetect: boolean;
  };
  referral: {
    enableReferral: boolean;
    commissionL1Percent: number;
    commissionL2Percent: number;
    referralBonusCoins: number;
    minReferralsToWithdraw: number;
    agentProgram: boolean;
    agentCommissionPercent: number;
    hostProgram: boolean;
    hostCommissionPercent: number;
  };
  boost: {
    enableBoost: boolean;
    packages: { id: string; coins: number; durationHours: number; label: string }[];
    reachMultiplier: number;
    maxBudgetPerPost: number;
  };
  maintenance: {
    maintenanceMode: boolean;
    maintenanceMessage: string;
    maintenanceEndTime: string;
    whitelistIps: string;
    forceUpdateEnable: boolean;
    minAppVersion: string;
    latestAppVersion: string;
    updateUrl: string;
    changelog: string;
  };
  backup: {
    autoBackup: boolean;
    frequency: 'Daily' | 'Weekly';
    backupTime: string;
    retentionDays: number;
    lastBackupAt: string;
  };
}

export interface ApiProviderStatus {
  provider: 'cloudinary' | 'agora' | 'smtp' | 'fcm' | 'googleOAuth' | 'endpoints';
  configured: boolean;
  status: 'Connected' | 'Not Configured' | 'Error' | 'Format Valid';
  maskedPreview: string;
  lastTestedAt: string | null;
  lastMessage: string;
  updatedAt: string;
  encryptedEnvelope?: string;
}
