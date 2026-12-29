import type {
  AllAdminSettings,
  BoostHistoryRecord,
  DepositRecord,
  ErrorLogRecord,
  FaqRecord,
  GiftHistoryRecord,
  GiftRecord,
  KycRecord,
  LiveHistoryRecord,
  LoginHistoryRecord,
  NotificationRecord,
  OrderRecord,
  PopupRecord,
  ProductRecord,
  SupportTicketRecord,
  TemplateRecord,
  UserRecord,
  UserReportRecord,
  WithdrawalRecord,
} from '../types/admin';

export const DEFAULT_SETTINGS: AllAdminSettings = {
  branding: {
    appName: 'SKP',
    tagline: 'Connect · Share · Grow',
    appLogoUrl: '',
    faviconUrl: '',
    primaryPurple: '#7C3AED',
    primaryPink: '#EC4899',
    headerGradientStart: '#7C3AED',
    headerGradientEnd: '#EC4899',
    backgroundColor: '#FDF2F8',
    buttonColor: '#7C3AED',
    textColor: '#0F172A',
    darkModeDefault: false,
  },
  auth: {
    showLogoOnLogin: true,
    showAppName: true,
    enableGoogleLogin: true,
    enableEmailPassword: true,
    allowSignup: true,
    requireEmailVerify: true,
    requireKycOnSignup: false,
    welcomeText: 'Welcome to SKP — Connect, Share, and Grow with verified communities.',
    termsConditions: 'By creating an account you agree to follow SKP community safety rules, no outside contact sharing, and zero tolerance for spam or abuse.',
  },
  home: {
    showBannerSlider: true,
    bannerRotationSeconds: 5,
    homeLogoUrl: '',
    homeHeaderColor: '#7C3AED',
    showSuggestedUsers: true,
    showLiveAvatars: true,
    showPromoCard: true,
    banners: [
      {
        id: 'banner-1',
        title: 'Golden Membership Bonus',
        imageUrl: '',
        link: '/membership',
        startDate: '2026-01-01',
        endDate: '2026-12-31',
        active: true,
      },
      {
        id: 'banner-2',
        title: 'Live Host Festival',
        imageUrl: '',
        link: '/live',
        startDate: '2026-01-01',
        endDate: '2026-12-31',
        active: true,
      },
    ],
  },
  install: {
    enableInstallBanner: true,
    bonusCoins: 50,
    autoDismissSeconds: 4,
    titleText: 'Install SKP App',
    subtitleText: 'Get 50 bonus coins on install',
    buttonText: 'Install Now',
    installLogoUrl: '',
    downloadUrl: 'https://skp.app/download',
    frequency: 'session',
  },
  userRetention: {
    autoDeleteDeletedUsersDays: 30,
  },
  withdrawalRules: {
    minWithdrawal: 500,
    maxWithdrawal: 25000,
    withdrawalFeePercent: 2,
    autoApproveBelow: 0,
    require2FA: true,
  },
  kycRules: {
    enableKyc: true,
    requiredForWithdrawal: true,
    docTypes: { NID: true, Passport: true, License: true },
    autoApproveKyc: false,
    reviewTimeHours: 24,
    rejectionTemplate: 'Your KYC document could not be verified. Please upload a clear, well-lit photo showing all four corners.',
  },
  gaming: {
    enableGaming: true,
    games: {
      liveCasino: { enabled: true, coinCost: 20, label: 'Live Casino' },
      crazyTime: { enabled: true, coinCost: 15, label: 'Crazy Time' },
      moneyWheel: { enabled: true, coinCost: 10, label: 'Money Wheel' },
      spinAndWin: { enabled: true, coinCost: 5, label: 'Spin & Win' },
      luckyDice: { enabled: true, coinCost: 10, label: 'Lucky Dice' },
      aviator: { enabled: true, coinCost: 25, label: 'Aviator' },
    },
    manualResultMode: false,
    resultStrategy: 'auto',
    forceResult: 2,
    minBet: 10,
    maxBet: 5000,
    dailyPlayLimit: 50,
    leaderboardEnabled: true,
  },
  shopping: {
    enableShopping: true,
    categories: [
      { id: 'women', name: 'Women', iconUrl: '' },
      { id: 'ladies', name: 'Ladies', iconUrl: '' },
      { id: 'kids', name: 'Kids', iconUrl: '' },
      { id: 'boys', name: 'Boys', iconUrl: '' },
      { id: 'girls', name: 'Girls', iconUrl: '' },
      { id: 'baby', name: 'Baby', iconUrl: '' },
    ],
    showReviews: true,
    showStock: true,
    hideOutOfStock: false,
    minOrderAmount: 300,
    freeShippingAbove: 2000,
    codEnabled: true,
    returnPolicy: 'Items may be returned unworn with tags within 7 days of delivery.',
  },
  live: {
    enableLive: true,
    maxViewers: 500,
    giftEnabled: true,
    autoEndIdleMinutes: 15,
    minCoinsToGoLive: 100,
    hostApprovalRequired: true,
    manualResult: false,
  },
  profile: {
    showCoverPhoto: true,
    showVerifiedBadge: true,
    showLevelBadge: true,
    showPremiumBadge: true,
    showBio: true,
    bioMaxChars: 160,
    allowPhotoChange: true,
    allowCoverChange: true,
    showEarnings: true,
    showKycBadge: true,
    blockOutsideLinks: true,
    profileViewsCounter: true,
    trustScoreShow: true,
  },
  call: {
    enableAudioCall: true,
    enableVideoCall: true,
    maxCallDurationMinutes: 60,
    minCoinsToStart: 20,
    audioRateCoinsPerMin: 12,
    videoRateCoinsPerMin: 15,
    femaleSharePercent: 60,
    platformSharePercent: 40,
    autoEndLowBalance: true,
    callRecording: false,
  },
  chat: {
    enableChat: true,
    allowText: true,
    allowImage: true,
    allowVoice: true,
    maxMessageLength: 500,
    maxImageSizeMb: 5,
    blockPhoneNumbers: true,
    blockOutsideLinks: true,
    chatHistoryDays: 90,
    messageCoinDeduction: true,
    coinPerMessage: 1,
    blockedWords: 'whatsapp, telegram, imo, scam, fraud',
  },
  payments: {
    methods: [
      { id: 'bkash', name: 'bKash', accountNumber: '01614526928', instructions: 'Send Money (Personal) and submit TrxID', enabled: true },
      { id: 'nagad', name: 'Nagad', accountNumber: '01614526928', instructions: 'Send Money (Personal) and submit TrxID', enabled: true },
      { id: 'rocket', name: 'Rocket', accountNumber: '', instructions: 'Send Money and attach receipt', enabled: false },
      { id: 'binance', name: 'Binance', accountNumber: '', instructions: 'TRC-20 USDT deposit', enabled: false },
      { id: 'paypal', name: 'PayPal', accountNumber: '', instructions: 'International payments only', enabled: false },
      { id: 'mastercard', name: 'Mastercard', accountNumber: '', instructions: 'Card gateway integration', enabled: false },
      { id: 'visa', name: 'Visa', accountNumber: '', instructions: 'Card gateway integration', enabled: false },
      { id: 'bank', name: 'Bank Transfer', accountNumber: '', instructions: 'Submit bank slip screenshot', enabled: true },
    ],
  },
  finance: {
    coinRateBdt: 1.5,
    peakHoursRate: 1.8,
    normalHoursRate: 1.5,
    membershipPrices: { Free: 0, Silver: 499, Golden: 1499, Premium: 2999 },
    membershipDurationDays: 30,
    autoRenewal: false,
    upgradeRule: 'Deposit',
    gracePeriodDays: 3,
  },
  contentDetection: {
    enableAiDetection: true,
    detectOutsideLinks: true,
    detectPhoneNumbers: true,
    detectEmail: true,
    detectBannedWords: true,
    detectAdultContent: true,
    detectSpam: true,
    sensitivity: 'High',
    blockedWords: 'whatsapp, telegram, imo, phone, callme, scam',
    autoBlock: true,
    replaceWithStars: true,
    maxWarnings: 3,
    autoBanOnThird: true,
    warningTemplate: 'Warning {{count}}/{{max}}: Sharing prohibited content violates SKP safety rules. Repeated violations lead to automatic ban.',
  },
  languageFilter: {
    blockedLanguages: [],
    allowedLanguages: ['English', 'বাংলা'],
    detectForeignLanguage: true,
    audioMessageFilter: true,
    videoMessageFilter: true,
    liveChatFilter: true,
    commentFilter: true,
    bioFilter: true,
    usernameFilter: true,
    autoReplaceStars: true,
    warningCountResetDays: 30,
    maxWarningsBeforeBan: 3,
    banDurationDays: 0,
    autoBanOnThird: true,
  },
  supportConfig: {
    liveChatSupport: true,
    workingHoursStart: '09:00',
    workingHoursEnd: '22:00',
    autoReplyOffline: true,
    offlineReplyMessage: 'Our support team is offline right now. We will respond within our working hours (09:00–22:00).',
    reportCategories: ['Harassment', 'Spam', 'Phone/Link Sharing', 'Fake Profile', 'Payment Issue', 'Inappropriate Content'],
    faqCategories: ['Account', 'Coins & Payments', 'Withdrawals', 'KYC', 'Live & Calls', 'Shopping'],
  },
  notificationConfig: {
    popupFrequency: 'daily',
    legalPrivacyUrl: 'https://skp.app/privacy',
    legalTermsUrl: 'https://skp.app/terms',
    legalRefundUrl: 'https://skp.app/refund',
    legalSupportUrl: 'https://skp.app/support',
  },
  features: {
    enableReels: true,
    reelsUploadFemale: true,
    reelsUploadMaleGoldenOnly: true,
    maxReelDurationSec: 60,
    maxReelSizeMb: 25,
    allowMusic: true,
    enableLive: true,
    enableGaming: true,
    enableShopping: true,
    enableAudioVideoCall: true,
    enableGift: true,
    enableReferral: true,
    enableDailyCheckIn: true,
    enableFreeSpin: true,
    enableBoost: true,
    enableStory: false, // Explicitly OFF by default per spec
  },
  security: {
    adminTwoFactorAuth: true,
    loginAttemptLimit: 5,
    lockoutMinutes: 15,
    sessionTimeoutMinutes: 30,
    ipWhitelist: '',
    blockedIps: '',
    suspiciousAlert: true,
    suspensionDurationDays: 7,
    autoSuspendOnThreeWarnings: true,
    deviceFingerprint: true,
  },
  session: {
    autoLogoutEnable: true,
    inactivityTimeoutMinutes: 60,
    backgroundInactivityTimeoutMinutes: 30,
    rememberMeEnable: true,
    sessionTimeoutMinutes: 1440,
    tokenExpiryDays: 7,
    activeSessionsLimit: 3,
  },
  languageCurrency: {
    defaultLanguage: 'English',
    availableLanguages: ['English', 'বাংলা'],
    currencySymbol: '৳',
    currencyCode: 'BDT',
    usdRate: 120,
    eurRate: 130,
    autoCurrencyDetect: false,
  },
  referral: {
    enableReferral: true,
    commissionL1Percent: 10,
    commissionL2Percent: 4,
    referralBonusCoins: 50,
    minReferralsToWithdraw: 3,
    agentProgram: true,
    agentCommissionPercent: 8,
    hostProgram: true,
    hostCommissionPercent: 12,
  },
  boost: {
    enableBoost: true,
    packages: [
      { id: 'boost-1h', coins: 50, durationHours: 1, label: '50 coins → 1 hour' },
      { id: 'boost-3h', coins: 100, durationHours: 3, label: '100 coins → 3 hours' },
      { id: 'boost-24h', coins: 500, durationHours: 24, label: '500 coins → 24 hours' },
    ],
    reachMultiplier: 3,
    maxBudgetPerPost: 2000,
  },
  maintenance: {
    maintenanceMode: false,
    maintenanceMessage: 'SKP is undergoing scheduled maintenance. Please check back shortly.',
    maintenanceEndTime: '',
    whitelistIps: '',
    forceUpdateEnable: false,
    minAppVersion: '1.0.0',
    latestAppVersion: '1.2.0',
    updateUrl: 'https://skp.app/download',
    changelog: 'Improved call stability, faster wallet updates, and enhanced safety filters.',
  },
  backup: {
    autoBackup: true,
    frequency: 'Daily',
    backupTime: '03:00',
    retentionDays: 30,
    lastBackupAt: '',
  },
};

export const PUBLIC_SETTING_SECTIONS = new Set<string>([
  'branding',
  'auth',
  'home',
  'install',
  'maintenance',
  'features',
  'languageCurrency',
]);

export const DEFAULT_TEMPLATES: TemplateRecord[] = [
  { id: 'email-welcome', channel: 'Email', key: 'welcome', name: 'Welcome', subject: 'Welcome to SKP, {{name}}', body: 'Hello {{name}}, your account is active on {{date}}. Start connecting with {{coins}} bonus coins!', updatedAt: new Date().toISOString() },
  { id: 'email-deposit', channel: 'Email', key: 'deposit_approved', name: 'Deposit Approved', subject: 'Deposit of {{amount}} approved', body: 'Hi {{name}}, your deposit of {{amount}} ({{coins}} coins) was credited on {{date}}.', updatedAt: new Date().toISOString() },
  { id: 'email-withdraw', channel: 'Email', key: 'withdrawal_approved', name: 'Withdrawal Approved', subject: 'Withdrawal of {{amount}} processed', body: 'Hi {{name}}, your payout request of {{amount}} has been processed on {{date}}.', updatedAt: new Date().toISOString() },
  { id: 'email-kyc', channel: 'Email', key: 'kyc_approved', name: 'KYC Approved', subject: 'Identity Verified', body: 'Congratulations {{name}}, your KYC verification succeeded on {{date}}.', updatedAt: new Date().toISOString() },
  { id: 'email-reset', channel: 'Email', key: 'password_reset', name: 'Password Reset', subject: 'Reset your SKP password', body: 'Hi {{name}}, a password reset was requested on {{date}}.', updatedAt: new Date().toISOString() },
  { id: 'email-otp', channel: 'Email', key: 'otp', name: 'OTP', subject: 'Your SKP verification code', body: 'Hi {{name}}, use your one-time verification code generated on {{date}}.', updatedAt: new Date().toISOString() },
  { id: 'sms-otp', channel: 'SMS', key: 'sms_otp', name: 'OTP', subject: '', body: 'SKP OTP for {{name}} generated on {{date}}. Do not share.', updatedAt: new Date().toISOString() },
  { id: 'sms-deposit', channel: 'SMS', key: 'sms_deposit', name: 'Deposit Alert', subject: '', body: '{{name}}: Deposit {{amount}} (+{{coins}} coins) credited on {{date}}.', updatedAt: new Date().toISOString() },
  { id: 'sms-login', channel: 'SMS', key: 'sms_login', name: 'Login Alert', subject: '', body: 'New SKP login for {{name}} detected on {{date}}.', updatedAt: new Date().toISOString() },
  { id: 'push-msg', channel: 'Push', key: 'push_message', name: 'New Message', subject: 'New Message', body: '{{name}}, you have a new message waiting.', updatedAt: new Date().toISOString() },
  { id: 'push-gift', channel: 'Push', key: 'push_gift', name: 'New Gift', subject: 'Gift Received', body: '{{name}} received a gift worth {{coins}} coins!', updatedAt: new Date().toISOString() },
  { id: 'push-live', channel: 'Push', key: 'push_live', name: 'Live Started', subject: 'Host is Live', body: '{{name}} just started a live broadcast on {{date}}.', updatedAt: new Date().toISOString() },
];

export const INITIAL_DEMO_USERS: UserRecord[] = [
  { id: 'usr-1001', displayName: 'Nusrat Jahan', username: 'nusrat_j', email: 'nusrat@example.com', phone: '01711000101', gender: 'Female', status: 'Active', membership: 'Golden', coins: 4820, bonusCoins: 150, warnings: 0, isAgent: false, isHost: true, isDeleted: false, role: 'host', createdAt: '2026-10-12T09:15:00Z', updatedAt: '2026-12-27T14:22:00Z', ipAddress: '103.112.44.10' },
  { id: 'usr-1002', displayName: 'Tanvir Ahmed', username: 'tanvir_a', email: 'tanvir@example.com', phone: '01711000102', gender: 'Male', status: 'Active', membership: 'Golden', coins: 12400, bonusCoins: 200, warnings: 1, isAgent: true, isHost: false, isDeleted: false, role: 'agent', createdAt: '2026-09-20T11:30:00Z', updatedAt: '2026-12-28T08:10:00Z', ipAddress: '103.112.44.18' },
  { id: 'usr-1003', displayName: 'Farhana Akter', username: 'farhana_a', email: 'farhana@example.com', phone: '01819000201', gender: 'Female', status: 'Active', membership: 'Premium', coins: 9650, bonusCoins: 400, warnings: 0, isAgent: false, isHost: true, isDeleted: false, role: 'host', createdAt: '2026-08-05T16:40:00Z', updatedAt: '2026-12-28T10:05:00Z', ipAddress: '114.130.92.12' },
  { id: 'usr-1004', displayName: 'Rakib Hasan', username: 'rakib_h', email: 'rakib@example.com', phone: '01911000304', gender: 'Male', status: 'Suspended', membership: 'Silver', coins: 740, bonusCoins: 50, warnings: 2, isAgent: false, isHost: false, isDeleted: false, role: 'user', createdAt: '2026-11-01T12:00:00Z', updatedAt: '2026-12-26T18:50:00Z', ipAddress: '45.125.220.4' },
  { id: 'usr-1005', displayName: 'Mehnaz Karim', username: 'mehnaz_k', email: 'mehnaz@example.com', phone: '01612000509', gender: 'Female', status: 'Active', membership: 'Free', coins: 320, bonusCoins: 50, warnings: 0, isAgent: false, isHost: false, isDeleted: false, role: 'user', createdAt: '2026-12-10T07:20:00Z', updatedAt: '2026-12-27T19:15:00Z', ipAddress: '202.84.42.9' },
  { id: 'usr-1006', displayName: 'Sajid Islam', username: 'sajid_i', email: 'sajid@example.com', phone: '01755000811', gender: 'Male', status: 'Banned', membership: 'Free', coins: 0, bonusCoins: 0, warnings: 3, isAgent: false, isHost: false, isDeleted: false, role: 'user', createdAt: '2026-11-18T14:11:00Z', updatedAt: '2026-12-22T09:42:00Z', ipAddress: '103.92.111.7' },
];

export const INITIAL_DEMO_DEPOSITS: DepositRecord[] = [
  { id: 'dep-201', userId: 'usr-1002', userName: 'Tanvir Ahmed', method: 'bKash', amount: 3000, coins: 2000, txnId: 'BK8934KL21', screenshotUrl: '', status: 'Pending', adminNote: '', createdAt: '2026-12-28T09:12:00Z', updatedAt: '2026-12-28T09:12:00Z' },
  { id: 'dep-202', userId: 'usr-1004', userName: 'Rakib Hasan', method: 'Nagad', amount: 1500, coins: 1000, txnId: 'NG4421ZX88', screenshotUrl: '', status: 'Pending', adminNote: '', createdAt: '2026-12-28T11:45:00Z', updatedAt: '2026-12-28T11:45:00Z' },
  { id: 'dep-203', userId: 'usr-1003', userName: 'Farhana Akter', method: 'bKash', amount: 7500, coins: 5000, txnId: 'BK1209MN55', screenshotUrl: '', status: 'Approved', adminNote: 'Verified statement', createdAt: '2026-12-26T15:20:00Z', updatedAt: '2026-12-26T15:40:00Z' },
];

export const INITIAL_DEMO_WITHDRAWALS: WithdrawalRecord[] = [
  { id: 'wd-301', userId: 'usr-1001', userName: 'Nusrat Jahan', method: 'bKash', accountNumber: '01711000101', amount: 4000, fee: 80, coins: 2667, status: 'Pending', adminNote: '', createdAt: '2026-12-28T07:30:00Z', updatedAt: '2026-12-28T07:30:00Z' },
  { id: 'wd-302', userId: 'usr-1003', userName: 'Farhana Akter', method: 'Nagad', accountNumber: '01819000201', amount: 8500, fee: 170, coins: 5667, status: 'Approved', adminNote: 'Ready for payout batch', createdAt: '2026-12-27T12:10:00Z', updatedAt: '2026-12-27T14:00:00Z' },
];

export const INITIAL_DEMO_KYC: KycRecord[] = [
  { id: 'kyc-401', userId: 'usr-1001', userName: 'Nusrat Jahan', documentType: 'NID', documentNumber: '1997269400123', frontUrl: '', backUrl: '', status: 'Pending', reason: '', createdAt: '2026-12-28T06:00:00Z', updatedAt: '2026-12-28T06:00:00Z' },
  { id: 'kyc-402', userId: 'usr-1005', userName: 'Mehnaz Karim', documentType: 'Passport', documentNumber: 'BQ0491234', frontUrl: '', backUrl: '', status: 'Pending', reason: '', createdAt: '2026-12-27T21:15:00Z', updatedAt: '2026-12-27T21:15:00Z' },
];

export const INITIAL_DEMO_PRODUCTS: ProductRecord[] = [
  { id: 'prod-1', name: 'Georgette Embroidered Kurti', category: 'Women', price: 1850, comparePrice: 2400, stock: 24, description: 'Lightweight stitched kurti with tonal embroidery.', imageUrl: '', active: true, createdAt: '2026-12-01T10:00:00Z', updatedAt: '2026-12-20T10:00:00Z' },
  { id: 'prod-2', name: 'Cotton Frock Set (Girls)', category: 'Girls', price: 980, comparePrice: 1250, stock: 18, description: 'Breathable summer cotton set with ribbon trim.', imageUrl: '', active: true, createdAt: '2026-12-05T10:00:00Z', updatedAt: '2026-12-20T10:00:00Z' },
];

export const INITIAL_DEMO_ORDERS: OrderRecord[] = [
  { id: 'ord-501', userId: 'usr-1003', userName: 'Farhana Akter', productName: 'Georgette Embroidered Kurti', quantity: 1, total: 1850, paymentMethod: 'COD', status: 'Processing', createdAt: '2026-12-28T08:40:00Z', updatedAt: '2026-12-28T09:00:00Z' },
];

export const INITIAL_DEMO_GIFTS: GiftRecord[] = [
  { id: 'gift-1', name: 'Red Rose', icon: 'Rose', coinCost: 10, femaleShare: 60, active: true, createdAt: '2026-12-01T00:00:00Z', updatedAt: '2026-12-01T00:00:00Z' },
  { id: 'gift-2', name: 'Golden Crown', icon: 'Crown', coinCost: 250, femaleShare: 60, active: true, createdAt: '2026-12-01T00:00:00Z', updatedAt: '2026-12-01T00:00:00Z' },
  { id: 'gift-3', name: 'Royal Diamond', icon: 'Gem', coinCost: 1000, femaleShare: 65, active: true, createdAt: '2026-12-01T00:00:00Z', updatedAt: '2026-12-01T00:00:00Z' },
];

export const INITIAL_DEMO_GIFT_HISTORY: GiftHistoryRecord[] = [
  { id: 'gh-1', senderName: 'Tanvir Ahmed', receiverName: 'Nusrat Jahan', giftName: 'Golden Crown', coins: 250, femaleShareCoins: 150, createdAt: '2026-12-28T10:20:00Z' },
];

export const INITIAL_DEMO_LIVE_HISTORY: LiveHistoryRecord[] = [
  { id: 'live-1', hostName: 'Nusrat Jahan', title: 'Evening Q&A Session', peakViewers: 312, giftCoins: 4250, durationMinutes: 64, status: 'Ended', createdAt: '2026-12-27T17:00:00Z' },
  { id: 'live-2', hostName: 'Farhana Akter', title: 'Style & Music Hour', peakViewers: 194, giftCoins: 2110, durationMinutes: 42, status: 'Ended', createdAt: '2026-12-26T18:30:00Z' },
];

export const INITIAL_DEMO_TICKETS: SupportTicketRecord[] = [
  { id: 'tkt-1', userId: 'usr-1002', userName: 'Tanvir Ahmed', subject: 'Deposit confirmation delay', priority: 'High', status: 'Open', lastMessage: 'Sent 3000 BDT via bKash TrxID BK8934KL21 20 mins ago.', createdAt: '2026-12-28T09:30:00Z', updatedAt: '2026-12-28T09:30:00Z' },
  { id: 'tkt-2', userId: 'usr-1005', userName: 'Mehnaz Karim', subject: 'How to complete KYC?', priority: 'Low', status: 'Replied', lastMessage: 'Uploaded passport front photo.', reply: 'Please also verify your full name matches your profile.', createdAt: '2026-12-27T16:10:00Z', updatedAt: '2026-12-27T17:00:00Z' },
];

export const INITIAL_DEMO_REPORTS: UserReportRecord[] = [
  { id: 'rep-1', reporterName: 'Nusrat Jahan', targetUserId: 'usr-1004', targetName: 'Rakib Hasan', category: 'Phone/Link Sharing', reason: 'Repeatedly posted external messaging number in live chat.', status: 'Pending', createdAt: '2026-12-28T08:15:00Z' },
];

export const INITIAL_DEMO_FAQS: FaqRecord[] = [
  { id: 'faq-1', category: 'Withdrawals', question: 'What is the minimum withdrawal amount?', answer: 'Minimum withdrawal is 500 BDT with a 2% processing fee. KYC verification is required before payout.', active: true, createdAt: '2026-12-01T00:00:00Z', updatedAt: '2026-12-01T00:00:00Z' },
  { id: 'faq-2', category: 'Coins & Payments', question: 'How long do bKash deposits take?', answer: 'Deposits are credited after admin verification, typically within 10–30 minutes.', active: true, createdAt: '2026-12-01T00:00:00Z', updatedAt: '2026-12-01T00:00:00Z' },
];

export const INITIAL_DEMO_NOTIFICATIONS: NotificationRecord[] = [
  { id: 'notif-1', audience: 'All', title: 'Welcome to SKP Updates', body: 'New live gifts and instant boost packages are available.', link: '/', imageUrl: '', scheduledAt: '2026-12-27T12:00:00Z', sound: true, badge: true, status: 'Sent', createdAt: '2026-12-27T12:00:00Z' },
];

export const INITIAL_DEMO_POPUPS: PopupRecord[] = [
  { id: 'pop-1', title: 'Install SKP App & Earn 50 Coins', body: 'Enjoy faster video calls and instant notifications.', imageUrl: '', link: '/install', frequency: 'daily', active: true, createdAt: '2026-12-15T00:00:00Z' },
];

export const INITIAL_DEMO_BOOST_HISTORY: BoostHistoryRecord[] = [
  { id: 'bst-1', userName: 'Farhana Akter', postTitle: 'Winter Lookbook Reel', packageLabel: '100 coins → 3 hours', coins: 100, durationHours: 3, reachMultiplier: 3, status: 'Completed', createdAt: '2026-12-27T14:00:00Z' },
];

export const INITIAL_DEMO_ERROR_LOGS: ErrorLogRecord[] = [
  { id: 'err-1', level: 'WARN', message: 'Cloudinary API key not configured — upload skipped', endpoint: '/api/admin/cloudinary/sign', createdAt: '2026-12-28T09:05:00Z' },
];

export const INITIAL_DEMO_LOGIN_HISTORY: LoginHistoryRecord[] = [
  { id: 'lgn-1', user: '01614526928', device: 'Chrome / Desktop', ip: '103.112.44.1', status: 'Success', createdAt: '2026-12-28T10:00:00Z' },
];

export const GROWTH_CHART_DATA = [
  { month: 'Jul', users: 1240, female: 580, male: 660 },
  { month: 'Aug', users: 1890, female: 910, male: 980 },
  { month: 'Sep', users: 2640, female: 1300, male: 1340 },
  { month: 'Oct', users: 3520, female: 1790, male: 1730 },
  { month: 'Nov', users: 4610, female: 2380, male: 2230 },
  { month: 'Dec', users: 5940, female: 3110, male: 2830 },
];

export const REVENUE_CHART_DATA = [
  { month: 'Jul', deposits: 145000, withdrawals: 62000 },
  { month: 'Aug', deposits: 210000, withdrawals: 91000 },
  { month: 'Sep', deposits: 284000, withdrawals: 118000 },
  { month: 'Oct', deposits: 362000, withdrawals: 155000 },
  { month: 'Nov', deposits: 448000, withdrawals: 192000 },
  { month: 'Dec', deposits: 536000, withdrawals: 219000 },
];
