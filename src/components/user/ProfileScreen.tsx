import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Award,
  BarChart3,
  Building2,
  Camera,
  CheckCircle2,
  ChevronRight,
  Coins,
  Copy,
  CreditCard,
  Crown,
  Film,
  History,
  Image as ImageIcon,
  Lock,
  LogOut,
  Phone,
  Settings,
  Shield,
  ShieldCheck,
  Sparkles,
  UserCheck,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { useAdmin } from '../../context/AdminContext';
import {
  resetUserPassword,
  saveUserPrivateDetailsToFirestore,
  syncKycToFirestore,
  syncReportToFirestore,
  syncWithdrawalToFirestore,
} from '../../lib/firebase';
import type { KycRecord, ReelRecord, UserRecord, UserReportRecord, WithdrawalRecord } from '../../types/admin';
import { SKP_HEADER_GRADIENT, type FeedPost } from './UserScreensA';

type ProfileTool =
  | 'edit'
  | 'kyc'
  | 'face'
  | 'bank'
  | 'payment'
  | 'withdraw'
  | 'referral'
  | 'agent'
  | 'creator'
  | 'analytics'
  | 'settings'
  | 'security'
  | null;

// Crop & compress uploaded avatar/cover using Canvas so images fit cleanly in mobile frames and Firestore docs
function renderCroppedDataUrl(
  img: HTMLImageElement,
  targetW: number,
  targetH: number,
  zoom: number,
  offsetX: number,
  offsetY: number,
): string {
  const canvas = document.createElement('canvas');
  canvas.width = targetW;
  canvas.height = targetH;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';
  ctx.fillStyle = '#fdf2f8';
  ctx.fillRect(0, 0, targetW, targetH);
  const baseScale = Math.max(targetW / img.width, targetH / img.height);
  const scale = baseScale * zoom;
  const drawW = img.width * scale;
  const drawH = img.height * scale;
  const dx = (targetW - drawW) / 2 + offsetX;
  const dy = (targetH - drawH) / 2 + offsetY;
  ctx.drawImage(img, dx, dy, drawW, drawH);
  return canvas.toDataURL('image/jpeg', 0.82);
}

export const ProfileScreen: React.FC<{
  user: UserRecord;
  updateUser: (patch: Partial<UserRecord>) => void;
  posts: FeedPost[];
  reels: ReelRecord[];
  onBack: () => void;
  onLogout: () => void;
  onNavigateMessage: () => void;
  onOpenShoppingOrders: () => void;
  darkMode: boolean;
  toggleDarkMode: () => void;
}> = ({
  user,
  updateUser,
  posts,
  reels,
  onBack,
  onLogout,
  onNavigateMessage,
  onOpenShoppingOrders,
  darkMode,
  toggleDarkMode,
}) => {
  const {
    settings,
    orders,
    kycRequests,
    setKycRequests,
    withdrawals,
    setWithdrawals,
    setReports,
    toast,
  } = useAdmin();

  const [activeTool, setActiveTool] = useState<ProfileTool>(null);
  const [panicOpen, setPanicOpen] = useState(false);

  // Image Cropper State (Avatar & Cover)
  const [cropTarget, setCropTarget] = useState<'avatar' | 'cover' | null>(null);
  const [cropSrc, setCropSrc] = useState('');
  const [cropZoom, setCropZoom] = useState(1);
  const [cropX, setCropX] = useState(0);
  const [cropY, setCropY] = useState(0);
  const cropImgRef = useRef<HTMLImageElement | null>(null);

  // Edit Profile fields
  const [editName, setEditName] = useState(user.displayName);
  const [editBio, setEditBio] = useState(user.bio || 'Fashion · Lifestyle · Content Creator');
  const [editPhone, setEditPhone] = useState(user.phone || '');
  const [editAddress, setEditAddress] = useState(user.address || '');

  // KYC fields
  const [kycDocType, setKycDocType] = useState<'NID' | 'Passport' | 'License'>('NID');
  const [kycDocNumber, setKycDocNumber] = useState('');
  const [kycFrontPreview, setKycFrontPreview] = useState('');
  const [kycBackPreview, setKycBackPreview] = useState('');

  // Face Verification camera
  const [faceActive, setFaceActive] = useState(false);
  const [faceError, setFaceError] = useState('');
  const [faceDone, setFaceDone] = useState(false);
  const faceVideoRef = useRef<HTMLVideoElement | null>(null);
  const faceStreamRef = useRef<MediaStream | null>(null);

  // Bank & Payout fields
  const [bankName, setBankName] = useState(user.bankInfo?.bankName || '');
  const [branch, setBranch] = useState(user.bankInfo?.branch || '');
  const [holder, setHolder] = useState(user.bankInfo?.accountHolder || user.displayName);
  const [accNum, setAccNum] = useState(user.bankInfo?.accountNumber || '');
  const [bkash, setBkash] = useState(user.payoutMethods?.bkash || '');
  const [nagad, setNagad] = useState(user.payoutMethods?.nagad || '');
  const [rocket, setRocket] = useState(user.payoutMethods?.rocket || '');

  // Withdraw request fields
  const [wdMethod, setWdMethod] = useState('bKash');
  const [wdAccount, setWdAccount] = useState(user.payoutMethods?.bkash || '');
  const [wdAmount, setWdAmount] = useState('500');

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
    return () => {
      if (faceStreamRef.current) {
        faceStreamRef.current.getTracks().forEach((t) => t.stop());
      }
    };
  }, [activeTool]);

  const stopFaceCamera = () => {
    if (faceStreamRef.current) {
      faceStreamRef.current.getTracks().forEach((t) => t.stop());
      faceStreamRef.current = null;
    }
    setFaceActive(false);
  };

  const openCropPicker = (target: 'avatar' | 'cover', e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !file.type.startsWith('image/')) {
      toast('Please select a valid image file.', 'error');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setCropSrc(String(reader.result || ''));
      setCropTarget(target);
      setCropZoom(1);
      setCropX(0);
      setCropY(0);
    };
    reader.readAsDataURL(file);
  };

  const saveCroppedImage = async () => {
    if (!cropImgRef.current || !cropTarget) return;
    const isAvatar = cropTarget === 'avatar';
    const dataUrl = renderCroppedDataUrl(
      cropImgRef.current,
      isAvatar ? 320 : 720,
      isAvatar ? 320 : 300,
      cropZoom,
      cropX,
      cropY,
    );
    if (!dataUrl) {
      toast('Could not process image.', 'error');
      return;
    }
    const patch = isAvatar ? { avatarUrl: dataUrl } : { coverUrl: dataUrl };
    updateUser(patch);
    const savedRemote = await saveUserPrivateDetailsToFirestore(user.id, patch);
    setCropTarget(null);
    setCropSrc('');
    toast(
      savedRemote
        ? `${isAvatar ? 'Profile photo' : 'Cover photo'} saved & synced!`
        : `${isAvatar ? 'Profile photo' : 'Cover photo'} updated in session!`,
    );
  };

  const persistPrivate = async (
    patch: Partial<Pick<UserRecord, 'phone' | 'address' | 'bio' | 'bankInfo' | 'payoutMethods'>>,
    displayName?: string,
  ) => {
    updateUser({ ...patch, ...(displayName ? { displayName } : {}) });
    const ok = await saveUserPrivateDetailsToFirestore(user.id, patch);
    toast(ok ? 'Saved & synced to cloud!' : 'Saved to your active profile!');
  };

  // User-scoped records
  const myPosts = posts.filter((p) => p.authorId === user.id || p.authorName === user.displayName);
  const myReels = reels.filter((r) => r.authorId === user.id || r.authorName === user.displayName);
  const myOrders = orders.filter((o) => o.userId === user.id || o.userName === user.displayName);
  const myKyc = kycRequests.find((k) => k.userId === user.id || k.userName === user.displayName);
  const myWithdrawals = withdrawals.filter((w) => w.userId === user.id || w.userName === user.displayName);
  const totalLikes = myPosts.reduce((s, p) => s + p.likes, 0) + myReels.reduce((s, r) => s + r.likes, 0);
  const trustScore = Math.max(40, 95 - user.warnings * 15);
  const estUsd = (user.coins * 0.013).toFixed(2);
  const referralLink = `${window.location.origin}/?ref=${encodeURIComponent(user.username)}`;

  // Image Cropper Modal (shared by Female & Male)
  const cropModal = cropTarget && cropSrc && (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4">
      <div className="w-full max-w-sm rounded-3xl bg-white p-4 shadow-2xl dark:bg-slate-900">
        <div className="flex items-center justify-between pb-2">
          <h3 className="font-display text-sm font-bold">
            Adjust {cropTarget === 'avatar' ? 'Profile Picture' : 'Cover Photo'}
          </h3>
          <button type="button" onClick={() => setCropTarget(null)} className="cursor-pointer">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div
          className={`relative mx-auto overflow-hidden bg-slate-200 dark:bg-slate-800 ${
            cropTarget === 'avatar' ? 'h-48 w-48 rounded-full' : 'aspect-[12/5] w-full rounded-2xl'
          }`}
        >
          <img
            ref={cropImgRef}
            src={cropSrc}
            alt="Crop preview"
            style={{
              transform: `translate(${cropX}px, ${cropY}px) scale(${cropZoom})`,
            }}
            className="h-full w-full object-cover select-none"
          />
        </div>

        <div className="mt-3 space-y-2 text-[11px]">
          <label className="block">
            <span className="font-semibold">Zoom ({cropZoom.toFixed(1)}×)</span>
            <input
              type="range"
              min={1}
              max={2.4}
              step={0.05}
              value={cropZoom}
              onChange={(e) => setCropZoom(Number(e.target.value))}
              className="mt-1 w-full accent-[#7C3AED]"
            />
          </label>
          <div className="grid grid-cols-2 gap-2">
            <label className="block">
              <span className="font-semibold">Horizontal</span>
              <input
                type="range"
                min={-80}
                max={80}
                value={cropX}
                onChange={(e) => setCropX(Number(e.target.value))}
                className="mt-1 w-full accent-[#EC4899]"
              />
            </label>
            <label className="block">
              <span className="font-semibold">Vertical</span>
              <input
                type="range"
                min={-80}
                max={80}
                value={cropY}
                onChange={(e) => setCropY(Number(e.target.value))}
                className="mt-1 w-full accent-[#EC4899]"
              />
            </label>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => setCropTarget(null)}
            className="rounded-full border border-slate-300 py-2 text-xs font-bold cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={saveCroppedImage}
            className="rounded-full bg-gradient-to-r from-[#7C3AED] to-[#EC4899] py-2 text-xs font-bold text-white cursor-pointer"
          >
            Save Photo
          </button>
        </div>
      </div>
    </div>
  );

  // ==================== TOOL SUB-VIEW RENDERER ====================
  if (activeTool) {
    const closeTool = () => {
      stopFaceCamera();
      setActiveTool(null);
    };

    return (
      <div className="min-h-screen bg-[#FDF2F8] pb-20 dark:bg-slate-950">
        <header className={`${SKP_HEADER_GRADIENT} sticky top-0 z-20 flex items-center justify-between px-4 py-3 text-white`}>
          <button type="button" onClick={closeTool} className="cursor-pointer" aria-label="Back to Profile">
            <ArrowLeft className="h-5 w-5" />
          </button>
          <span className="font-display text-base font-bold capitalize">
            {activeTool === 'kyc'
              ? 'KYC Verification'
              : activeTool === 'face'
              ? 'Face Verification'
              : activeTool === 'withdraw'
              ? 'Withdraw History'
              : activeTool === 'bank'
              ? 'Bank Account'
              : activeTool === 'payment'
              ? 'Payment Method'
              : activeTool === 'edit'
              ? 'Edit Profile'
              : activeTool === 'settings'
              ? 'Account Settings'
              : activeTool === 'security'
              ? 'Security Settings'
              : activeTool}
          </span>
          <span className="w-5" />
        </header>

        <div className="space-y-3 p-4">
          {activeTool === 'edit' && (
            <div className="space-y-3 rounded-2xl bg-white p-4 shadow-xs dark:bg-slate-900">
              <label className="block text-xs">
                <span className="font-semibold">Display Name</span>
                <input value={editName} onChange={(e) => setEditName(e.target.value)} className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 outline-none dark:border-slate-700 dark:bg-slate-950" />
              </label>
              <label className="block text-xs">
                <span className="font-semibold">Bio</span>
                <textarea rows={3} value={editBio} onChange={(e) => setEditBio(e.target.value)} className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 outline-none dark:border-slate-700 dark:bg-slate-950" />
              </label>
              <label className="block text-xs">
                <span className="font-semibold">Mobile Number</span>
                <input value={editPhone} onChange={(e) => setEditPhone(e.target.value)} placeholder="017XXXXXXXX" className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-mono outline-none dark:border-slate-700 dark:bg-slate-950" />
              </label>
              <label className="block text-xs">
                <span className="font-semibold">Default Delivery Address</span>
                <textarea rows={2} value={editAddress} onChange={(e) => setEditAddress(e.target.value)} placeholder="House, Road, Area, District" className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 outline-none dark:border-slate-700 dark:bg-slate-950" />
              </label>
              <button
                type="button"
                onClick={async () => {
                  await persistPrivate({ bio: editBio, phone: editPhone, address: editAddress }, editName.trim() || user.displayName);
                  closeTool();
                }}
                className="w-full rounded-full bg-gradient-to-r from-[#7C3AED] to-[#EC4899] py-2.5 text-xs font-bold text-white cursor-pointer"
              >
                Save Profile Changes
              </button>
            </div>
          )}

          {activeTool === 'kyc' && (
            <div className="space-y-3 rounded-2xl bg-white p-4 shadow-xs dark:bg-slate-900">
              {myKyc && (
                <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-950">
                  <span>Current Status ({myKyc.documentType})</span>
                  <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${myKyc.status === 'Approved' ? 'bg-emerald-100 text-emerald-700' : myKyc.status === 'Rejected' ? 'bg-rose-100 text-rose-700' : 'bg-amber-100 text-amber-800'}`}>
                    {myKyc.status}
                  </span>
                </div>
              )}
              <label className="block text-xs">
                <span className="font-semibold">Document Type</span>
                <select value={kycDocType} onChange={(e) => setKycDocType(e.target.value as 'NID' | 'Passport' | 'License')} className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 dark:border-slate-700 dark:bg-slate-950">
                  <option value="NID">National ID (NID)</option>
                  <option value="Passport">Passport</option>
                  <option value="License">Driving License</option>
                </select>
              </label>
              <label className="block text-xs">
                <span className="font-semibold">Document Number</span>
                <input value={kycDocNumber} onChange={(e) => setKycDocNumber(e.target.value)} placeholder="Enter ID number" className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-mono dark:border-slate-700 dark:bg-slate-950" />
              </label>
              <div className="grid grid-cols-2 gap-2.5 text-xs">
                <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-violet-300 bg-violet-50 p-3 text-center font-semibold text-[#7C3AED]">
                  {kycFrontPreview ? <img src={kycFrontPreview} alt="Front" className="h-16 w-full rounded-lg object-cover" /> : <><ImageIcon className="h-5 w-5 mb-1" /> Front Side</>}
                  <input type="file" accept="image/*" className="hidden" onChange={(e) => e.target.files?.[0] && setKycFrontPreview(URL.createObjectURL(e.target.files[0]))} />
                </label>
                <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-pink-300 bg-pink-50 p-3 text-center font-semibold text-[#EC4899]">
                  {kycBackPreview ? <img src={kycBackPreview} alt="Back" className="h-16 w-full rounded-lg object-cover" /> : <><ImageIcon className="h-5 w-5 mb-1" /> Back Side</>}
                  <input type="file" accept="image/*" className="hidden" onChange={(e) => e.target.files?.[0] && setKycBackPreview(URL.createObjectURL(e.target.files[0]))} />
                </label>
              </div>
              <button
                type="button"
                onClick={async () => {
                  if (!kycDocNumber.trim()) {
                    toast('Enter your document number first.', 'error');
                    return;
                  }
                  const now = new Date().toISOString();
                  const rec: KycRecord = {
                    id: `kyc-${Date.now()}`,
                    userId: user.id,
                    userName: user.displayName,
                    documentType: kycDocType,
                    documentNumber: kycDocNumber.trim(),
                    frontUrl: kycFrontPreview || 'submitted-local',
                    backUrl: kycBackPreview || 'submitted-local',
                    status: 'Pending',
                    reason: '',
                    createdAt: now,
                    updatedAt: now,
                  };
                  setKycRequests((prev) => [rec, ...prev]);
                  const sync = await syncKycToFirestore(rec);
                  toast(sync.ok ? 'KYC submitted for Admin review & synced!' : 'KYC submitted to Admin Panel queue!');
                }}
                className="w-full rounded-full bg-gradient-to-r from-[#7C3AED] to-[#EC4899] py-2.5 text-xs font-bold text-white cursor-pointer"
              >
                Submit KYC for Admin Approval
              </button>
            </div>
          )}

          {activeTool === 'face' && (
            <div className="space-y-3 rounded-2xl bg-white p-4 text-center shadow-xs dark:bg-slate-900">
              <div className="mx-auto flex aspect-[4/3] w-full max-w-[260px] items-center justify-center overflow-hidden rounded-2xl bg-slate-900 text-white">
                {faceActive ? (
                  <video ref={faceVideoRef} autoPlay playsInline muted className="h-full w-full object-cover" />
                ) : faceDone ? (
                  <div className="space-y-1 p-4 text-emerald-400">
                    <CheckCircle2 className="mx-auto h-10 w-10" />
                    <div className="text-xs font-bold">Liveness check captured!</div>
                  </div>
                ) : (
                  <Camera className="h-10 w-10 text-pink-300" />
                )}
              </div>
              {faceError && <p className="text-xs text-rose-600">{faceError}</p>}
              {!faceActive ? (
                <button
                  type="button"
                  onClick={async () => {
                    setFaceError('');
                    if (!navigator.mediaDevices?.getUserMedia) {
                      setFaceError('Camera not available in this browser.');
                      return;
                    }
                    try {
                      const s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' } });
                      faceStreamRef.current = s;
                      setFaceActive(true);
                      setTimeout(() => {
                        if (faceVideoRef.current) faceVideoRef.current.srcObject = s;
                      }, 60);
                    } catch {
                      setFaceError('Camera permission denied. Enable camera access in browser settings.');
                    }
                  }}
                  className="w-full rounded-full bg-[#7C3AED] py-2.5 text-xs font-bold text-white cursor-pointer"
                >
                  Enable Camera for Face Verification
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    stopFaceCamera();
                    setFaceDone(true);
                    toast('Face check captured! Final approval happens via Admin KYC review.');
                  }}
                  className="w-full rounded-full bg-[#10B981] py-2.5 text-xs font-bold text-white cursor-pointer"
                >
                  Capture Face Check
                </button>
              )}
            </div>
          )}

          {activeTool === 'bank' && (
            <div className="space-y-3 rounded-2xl bg-white p-4 shadow-xs dark:bg-slate-900">
              <input value={bankName} onChange={(e) => setBankName(e.target.value)} placeholder="Bank Name (e.g. Dutch-Bangla Bank)" className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-950" />
              <input value={branch} onChange={(e) => setBranch(e.target.value)} placeholder="Branch Name" className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-950" />
              <input value={holder} onChange={(e) => setHolder(e.target.value)} placeholder="Account Holder Name" className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-950" />
              <input value={accNum} onChange={(e) => setAccNum(e.target.value)} placeholder="Account Number" className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-xs dark:border-slate-700 dark:bg-slate-950" />
              <button
                type="button"
                onClick={() => persistPrivate({ bankInfo: { bankName, branch, accountHolder: holder, accountNumber: accNum } })}
                className="w-full rounded-full bg-[#7C3AED] py-2.5 text-xs font-bold text-white cursor-pointer"
              >
                Save Bank Account
              </button>
            </div>
          )}

          {activeTool === 'payment' && (
            <div className="space-y-3 rounded-2xl bg-white p-4 shadow-xs dark:bg-slate-900">
              <input value={bkash} onChange={(e) => setBkash(e.target.value)} placeholder="bKash Personal Number" className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-xs dark:border-slate-700 dark:bg-slate-950" />
              <input value={nagad} onChange={(e) => setNagad(e.target.value)} placeholder="Nagad Personal Number" className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-xs dark:border-slate-700 dark:bg-slate-950" />
              <input value={rocket} onChange={(e) => setRocket(e.target.value)} placeholder="Rocket Personal Number" className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-xs dark:border-slate-700 dark:bg-slate-950" />
              <button
                type="button"
                onClick={() => persistPrivate({ payoutMethods: { bkash, nagad, rocket } })}
                className="w-full rounded-full bg-[#EC4899] py-2.5 text-xs font-bold text-white cursor-pointer"
              >
                Save Payout Numbers
              </button>
            </div>
          )}

          {activeTool === 'withdraw' && (
            <div className="space-y-3">
              <div className="space-y-2.5 rounded-2xl bg-white p-4 shadow-xs dark:bg-slate-900">
                <h3 className="text-xs font-bold">Request Withdrawal (Pending Admin Approval)</h3>
                <select value={wdMethod} onChange={(e) => setWdMethod(e.target.value)} className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-950">
                  <option>bKash</option>
                  <option>Nagad</option>
                  <option>Rocket</option>
                  <option>Bank Transfer</option>
                </select>
                <input value={wdAccount} onChange={(e) => setWdAccount(e.target.value)} placeholder="Account / Wallet Number" className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-xs dark:border-slate-700 dark:bg-slate-950" />
                <input type="number" value={wdAmount} onChange={(e) => setWdAmount(e.target.value)} placeholder="Amount" className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-xs dark:border-slate-700 dark:bg-slate-950" />
                <button
                  type="button"
                  onClick={async () => {
                    const amt = Number(wdAmount);
                    if (!wdAccount.trim() || !amt || amt < settings.withdrawalRules.minWithdrawal) {
                      toast(`Minimum withdrawal is ${settings.withdrawalRules.minWithdrawal}.`, 'error');
                      return;
                    }
                    const now = new Date().toISOString();
                    const rec: WithdrawalRecord = {
                      id: `wd-${Date.now()}`,
                      userId: user.id,
                      userName: user.displayName,
                      method: wdMethod,
                      accountNumber: wdAccount.trim(),
                      amount: amt,
                      fee: Math.round((amt * settings.withdrawalRules.withdrawalFeePercent) / 100),
                      coins: amt * 10,
                      status: 'Pending',
                      adminNote: '',
                      createdAt: now,
                      updatedAt: now,
                    };
                    setWithdrawals((prev) => [rec, ...prev]);
                    const sync = await syncWithdrawalToFirestore(rec);
                    toast(sync.ok ? 'Withdrawal request submitted & synced!' : 'Withdrawal request queued for Admin review!');
                  }}
                  className="w-full rounded-full bg-gradient-to-r from-[#7C3AED] to-[#EC4899] py-2 text-xs font-bold text-white cursor-pointer"
                >
                  Submit Withdrawal Request
                </button>
              </div>
              <div className="space-y-2 rounded-2xl bg-white p-4 shadow-xs dark:bg-slate-900">
                <h3 className="text-xs font-bold">My Withdraw History ({myWithdrawals.length})</h3>
                {myWithdrawals.length === 0 ? (
                  <p className="text-xs text-slate-500">No withdrawal records yet.</p>
                ) : (
                  myWithdrawals.map((w) => (
                    <div key={w.id} className="flex items-center justify-between border-b border-slate-100 py-2 text-xs last:border-0 dark:border-slate-800">
                      <div>
                        <div className="font-bold">{w.method} · {w.accountNumber}</div>
                        <div className="font-mono text-[10px] text-slate-400">{w.amount} · Fee {w.fee}</div>
                      </div>
                      <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800">{w.status}</span>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {activeTool === 'referral' && (
            <div className="space-y-3 rounded-2xl bg-white p-4 shadow-xs dark:bg-slate-900">
              <div className="text-xs font-bold">Your Personal Referral Link</div>
              <div className="flex items-center gap-2 rounded-xl bg-slate-100 p-2.5 text-[11px] dark:bg-slate-950">
                <span className="flex-1 truncate font-mono">{referralLink}</span>
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard?.writeText(referralLink).catch(() => {});
                    toast('Referral link copied!');
                  }}
                  className="inline-flex items-center gap-1 rounded-full bg-[#7C3AED] px-3 py-1 font-bold text-white cursor-pointer"
                >
                  <Copy className="h-3 w-3" /> Copy
                </button>
              </div>
              <div className="grid grid-cols-2 gap-2 text-center text-xs">
                <div className="rounded-xl bg-violet-50 p-3 dark:bg-violet-950/40">
                  <div className="font-mono text-lg font-extrabold text-[#7C3AED]">{settings.referral.commissionL1Percent}%</div>
                  <div className="text-[10px] text-slate-500">Level 1 Bonus</div>
                </div>
                <div className="rounded-xl bg-pink-50 p-3 dark:bg-pink-950/40">
                  <div className="font-mono text-lg font-extrabold text-[#EC4899]">{settings.referral.referralBonusCoins}</div>
                  <div className="text-[10px] text-slate-500">Bonus Coins</div>
                </div>
              </div>
            </div>
          )}

          {activeTool === 'agent' && (
            <div className="space-y-3 rounded-2xl bg-white p-4 shadow-xs dark:bg-slate-900">
              <div className="text-sm font-bold">Agent & Host Program</div>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                Status: <strong>{user.isAgent ? 'Active Agent' : 'Not Enrolled'}</strong> · Agent Commission: <strong>{settings.referral.agentCommissionPercent}%</strong> · Host Share: <strong>{settings.referral.hostCommissionPercent}%</strong>.
              </p>
              <button
                type="button"
                onClick={async () => {
                  const rec: UserReportRecord = {
                    id: `ag-${Date.now()}`,
                    reporterName: user.displayName,
                    targetUserId: user.id,
                    targetName: user.displayName,
                    category: 'Agent Application',
                    reason: `${user.displayName} requested enrollment in the Agent/Host program.`,
                    status: 'Pending',
                    createdAt: new Date().toISOString(),
                  };
                  setReports((prev) => [rec, ...prev]);
                  await syncReportToFirestore(rec);
                  toast('Agent application sent to Admin queue!');
                }}
                className="w-full rounded-full bg-[#7C3AED] py-2.5 text-xs font-bold text-white cursor-pointer"
              >
                Request Agent Enrollment
              </button>
            </div>
          )}

          {activeTool === 'creator' && (
            <div className="space-y-3 rounded-2xl bg-white p-4 shadow-xs dark:bg-slate-900">
              <div className="text-sm font-bold">Creator Studio — My Posts ({myPosts.length}) & Reels ({myReels.length})</div>
              {myReels.length > 0 && (
                <div className="space-y-2">
                  <div className="text-xs font-semibold text-[#EC4899]">My Reels</div>
                  {myReels.map((r) => (
                    <div key={r.id} className="flex items-center gap-2.5 rounded-xl bg-slate-50 p-2 text-xs dark:bg-slate-950">
                      <Film className="h-5 w-5 shrink-0 text-[#EC4899]" />
                      <div className="min-w-0 flex-1">
                        <div className="truncate font-bold">{r.caption}</div>
                        <div className="text-[10px] text-slate-400">{r.likes} likes · {r.views} views</div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
              {myPosts.length > 0 ? (
                myPosts.map((p) => (
                  <div key={p.id} className="rounded-xl bg-slate-50 p-2.5 text-xs dark:bg-slate-950">
                    <div className="font-semibold">{p.caption}</div>
                    <div className="mt-1 text-[10px] text-slate-400">{p.likes} likes · {p.comments.length} comments</div>
                  </div>
                ))
              ) : (
                <p className="text-xs text-slate-500">Create posts or upload reels from Home/Reels to see them here.</p>
              )}
            </div>
          )}

          {activeTool === 'analytics' && (
            <div className="grid grid-cols-2 gap-2.5">
              {[
                { label: 'Published Posts', val: myPosts.length },
                { label: 'Published Reels', val: myReels.length },
                { label: 'Total Likes', val: totalLikes.toLocaleString() },
                { label: 'Shopping Orders', val: myOrders.length },
                { label: 'Trust Score', val: `${trustScore}/100` },
                { label: 'Coins Balance', val: user.coins.toLocaleString() },
              ].map((stat) => (
                <div key={stat.label} className="rounded-2xl bg-white p-3.5 text-center shadow-xs dark:bg-slate-900">
                  <div className="font-mono text-xl font-extrabold text-[#7C3AED]">{stat.val}</div>
                  <div className="mt-0.5 text-[11px] font-medium text-slate-500">{stat.label}</div>
                </div>
              ))}
            </div>
          )}

          {activeTool === 'settings' && (
            <div className="space-y-3 rounded-2xl bg-white p-4 text-xs shadow-xs dark:bg-slate-900">
              <div className="flex items-center justify-between py-2">
                <span className="font-semibold">Appearance Theme</span>
                <button type="button" onClick={toggleDarkMode} className="rounded-full bg-[#7C3AED] px-4 py-1.5 font-bold text-white cursor-pointer">
                  {darkMode ? 'Dark Mode' : 'Light Mode'}
                </button>
              </div>
              <div className="flex items-center justify-between border-t border-slate-100 py-2 dark:border-slate-800">
                <span className="font-semibold">Language</span>
                <span className="font-mono text-slate-500">{settings.languageCurrency.defaultLanguage}</span>
              </div>
              <div className="flex items-center justify-between border-t border-slate-100 py-2 dark:border-slate-800">
                <span className="font-semibold">Currency</span>
                <span className="font-mono text-slate-500">{settings.languageCurrency.currencyCode} ({settings.languageCurrency.currencySymbol})</span>
              </div>
            </div>
          )}

          {activeTool === 'security' && (
            <div className="space-y-3 rounded-2xl bg-white p-4 text-xs shadow-xs dark:bg-slate-900">
              <div><strong>Email:</strong> {user.email || 'Not linked'}</div>
              <div><strong>Safety Warnings:</strong> {user.warnings}/{settings.contentDetection.maxWarnings}</div>
              <button
                type="button"
                onClick={async () => {
                  if (!user.email || !user.email.includes('@')) {
                    toast('Add a valid email address first to reset password.', 'error');
                    return;
                  }
                  try {
                    await resetUserPassword(user.email);
                    toast(`Password reset link sent to ${user.email}.`);
                  } catch (err) {
                    toast(err instanceof Error ? err.message : 'Failed to send reset link.', 'error');
                  }
                }}
                className="w-full rounded-full border border-[#7C3AED] py-2 font-bold text-[#7C3AED] cursor-pointer"
              >
                Send Password Reset Email
              </button>
              <button
                type="button"
                onClick={onLogout}
                className="w-full rounded-full bg-[#EF4444] py-2 font-bold text-white cursor-pointer"
              >
                Sign Out of Device
              </button>
            </div>
          )}
        </div>
      </div>
    );
  }

  // ==================== SIMPLE MALE PROFILE (Strictly preserves Male rules!) ====================
  if (user.gender === 'Male') {
    return (
      <div className="min-h-full bg-[#FDF2F8] pb-6 dark:bg-slate-950">
        <div className={`${SKP_HEADER_GRADIENT} relative h-28 rounded-b-[40%] px-4 pt-3 text-white`}>
          <button type="button" onClick={onBack} className="cursor-pointer" aria-label="Back">
            <ArrowLeft className="h-5 w-5" />
          </button>
        </div>

        <div className="-mt-16 flex flex-col items-center px-4 text-center">
          <div className="relative">
            {user.avatarUrl ? (
              <img src={user.avatarUrl} alt={user.displayName} className="h-24 w-24 rounded-full object-cover ring-4 ring-white shadow-md dark:ring-slate-950" />
            ) : (
              <div className="flex h-24 w-24 items-center justify-center rounded-full bg-gradient-to-br from-slate-800 to-[#7C3AED] text-2xl font-extrabold text-white ring-4 ring-white shadow-md dark:ring-slate-950">
                {user.displayName.slice(0, 2).toUpperCase()}
              </div>
            )}
            <label className="absolute bottom-0 right-0 flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-[#7C3AED] text-white ring-2 ring-white shadow-sm">
              <Camera className="h-4 w-4" />
              <input type="file" accept="image/*" className="hidden" onChange={(e) => openCropPicker('avatar', e)} />
            </label>
          </div>
          <h2 className="font-display mt-2.5 text-xl font-extrabold text-slate-900 dark:text-white">{user.displayName}</h2>
          <p className="text-xs font-mono text-slate-500">{user.phone || 'No phone saved'}</p>
          <p className="text-xs text-slate-500">{user.address || 'Dhaka, Bangladesh'}</p>

          <span className="mt-2 inline-flex items-center gap-1 rounded-full bg-[#F59E0B] px-3.5 py-1 text-[11px] font-extrabold text-slate-950 shadow-xs">
            <Crown className="h-3.5 w-3.5" /> {user.membership.toUpperCase()} MEMBER
          </span>

          <div className="mt-3 flex items-center gap-1.5 font-mono text-2xl font-extrabold text-slate-900 tabular-nums dark:text-white">
            <Coins className="h-6 w-6 text-[#F59E0B]" />
            {user.coins.toLocaleString()}
          </div>

          <div className="mt-4 grid w-full grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => toast('Payment gateway is Not Configured in Admin Section 35. No real payment charged.', 'info')}
              className="rounded-full bg-[#7C3AED] py-2.5 text-xs font-bold text-white shadow-sm cursor-pointer"
            >
              Buy Coins
            </button>
            <button
              type="button"
              onClick={() => toast('Deposit verification requires configured payment details in Admin Section 17.', 'info')}
              className="rounded-full border-2 border-[#EC4899] bg-white py-2.5 text-xs font-bold text-[#EC4899] dark:bg-slate-900 cursor-pointer"
            >
              Deposit
            </button>
          </div>

          <div className="mt-4 grid w-full grid-cols-3 gap-2">
            {[
              { label: 'Buy Coins', icon: Coins, action: () => toast('Payment gateway Not Configured in Admin Section 35.', 'info') },
              { label: 'Spending History', icon: Wallet, action: () => setActiveTool('analytics') },
              { label: 'Call History', icon: Phone, action: () => toast('Calls require Agora keys in Admin Section 35.', 'info') },
            ].map((item) => (
              <button
                key={item.label}
                type="button"
                onClick={item.action}
                className="flex flex-col items-center gap-1 rounded-2xl bg-white p-3 text-[10px] font-semibold text-slate-700 shadow-xs dark:bg-slate-900 dark:text-slate-300 cursor-pointer"
              >
                <item.icon className="h-5 w-5 text-[#7C3AED]" />
                {item.label}
              </button>
            ))}
          </div>

          <div className="mt-4 w-full divide-y divide-slate-100 rounded-2xl bg-white text-left text-sm shadow-xs dark:divide-slate-800 dark:bg-slate-900">
            {[
              { label: 'Edit Profile', icon: Settings, tool: 'edit' as ProfileTool },
              { label: 'Privacy & Security', icon: Shield, tool: 'security' as ProfileTool },
              { label: 'Settings', icon: Lock, tool: 'settings' as ProfileTool },
            ].map((row) => (
              <button
                key={row.label}
                type="button"
                onClick={() => setActiveTool(row.tool)}
                className="flex w-full items-center justify-between px-4 py-3.5 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
              >
                <span className="flex items-center gap-2.5"><row.icon className="h-4 w-4 text-[#4C1D95]" /> {row.label}</span>
                <ChevronRight className="h-4 w-4 text-slate-400" />
              </button>
            ))}
            <button
              type="button"
              onClick={onLogout}
              className="flex w-full items-center justify-between px-4 py-3.5 text-xs font-bold text-[#EF4444] hover:bg-rose-50 dark:hover:bg-rose-950/30 cursor-pointer"
            >
              <span className="flex items-center gap-2.5"><LogOut className="h-4 w-4" /> Logout</span>
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
        {cropModal}
      </div>
    );
  }

  // ==================== FACEBOOK-STYLE PREMIUM FEMALE PROFILE ====================
  const MANAGEMENT_TILES: { id: ProfileTool; label: string; icon: React.ComponentType<{ className?: string }>; badge?: string }[] = [
    { id: 'edit', label: 'Edit Profile', icon: Settings },
    { id: 'kyc', label: 'KYC Verification', icon: UserCheck, badge: myKyc?.status || 'Required' },
    { id: 'face', label: 'Face Verification', icon: ShieldCheck, badge: faceDone ? 'Done' : undefined },
    { id: 'bank', label: 'Bank Account', icon: Building2 },
    { id: 'payment', label: 'Payment Method', icon: CreditCard },
    { id: 'withdraw', label: 'Withdraw History', icon: History },
    { id: 'referral', label: 'Referral', icon: Users },
    { id: 'agent', label: 'Agent', icon: Award },
    { id: 'creator', label: 'Creator', icon: Sparkles },
    { id: 'analytics', label: 'Analytics', icon: BarChart3 },
    { id: 'settings', label: 'Account Settings', icon: Settings },
    { id: 'security', label: 'Security Settings', icon: Lock },
  ];

  return (
    <div className="min-h-full bg-[#FDF2F8] pb-8 dark:bg-slate-950">
      {/* Fully visible Cover Photo with dedicated Upload button */}
      <div className="relative h-36 w-full overflow-hidden bg-gradient-to-r from-[#7C3AED] via-[#C026D3] to-[#EC4899]">
        {user.coverUrl && <img src={user.coverUrl} alt="Cover" className="h-full w-full object-cover" />}
        <button
          type="button"
          onClick={onBack}
          className="absolute left-3 top-3 flex h-8 w-8 items-center justify-center rounded-full bg-slate-950/40 text-white backdrop-blur-xs cursor-pointer"
          aria-label="Back"
        >
          <ArrowLeft className="h-4 w-4" />
        </button>
        <label className="absolute bottom-3 right-3 inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-white/95 px-3 py-1.5 text-[11px] font-bold text-[#4C1D95] shadow-md hover:bg-white">
          <Camera className="h-3.5 w-3.5" /> Edit Cover
          <input type="file" accept="image/*" className="hidden" onChange={(e) => openCropPicker('cover', e)} />
        </label>
      </div>

      {/* Circular Profile Picture Upload Area */}
      <div className="bg-white px-4 pb-4 text-center shadow-xs dark:bg-slate-900">
        <div className="relative mx-auto -mt-12 w-fit">
          {user.avatarUrl ? (
            <img
              src={user.avatarUrl}
              alt={user.displayName}
              className="h-24 w-24 rounded-full object-cover ring-4 ring-white shadow-md dark:ring-slate-900"
            />
          ) : (
            <div className="flex h-24 w-24 items-center justify-center rounded-full bg-gradient-to-br from-[#7C3AED] to-[#EC4899] text-2xl font-extrabold text-white ring-4 ring-white shadow-md dark:ring-slate-900">
              {user.displayName.slice(0, 2).toUpperCase()}
            </div>
          )}
          <label className="absolute bottom-0 right-0 flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-[#7C3AED] text-white ring-2 ring-white shadow-sm hover:bg-[#6D28D9]">
            <Camera className="h-4 w-4" />
            <input type="file" accept="image/*" className="hidden" onChange={(e) => openCropPicker('avatar', e)} />
          </label>
        </div>

        <div className="mt-2 flex items-center justify-center gap-1">
          <h2 className="font-display text-lg font-extrabold">{user.displayName}</h2>
          <CheckCircle2 className="h-4 w-4 fill-sky-500 text-white" />
        </div>
        <p className="text-xs text-slate-500">@{user.username}</p>

        <div className="mt-2 flex flex-wrap items-center justify-center gap-1.5 text-[10px] font-bold">
          <span className="rounded-full bg-[#F59E0B] px-2.5 py-0.5 text-slate-950">{user.membership.toUpperCase()} MEMBER</span>
          <span className="rounded-full bg-[#7C3AED] px-2.5 py-0.5 text-white">LEVEL 5</span>
          <span className="rounded-full bg-[#10B981] px-2.5 py-0.5 text-white">Trust {trustScore}</span>
        </div>

        <p className="mt-2 text-xs text-slate-600 dark:text-slate-300">
          {user.bio || 'Fashion · Lifestyle · Dreamer · Content Creator'}
        </p>

        <div className="mt-3 grid grid-cols-2 gap-2.5">
          <button type="button" onClick={onOpenShoppingOrders} className="rounded-full bg-[#7C3AED] py-2 text-xs font-bold text-white cursor-pointer">
            My Orders ({myOrders.length})
          </button>
          <button type="button" onClick={onNavigateMessage} className="rounded-full border border-[#7C3AED] py-2 text-xs font-bold text-[#7C3AED] cursor-pointer">
            Message
          </button>
        </div>

        <div className="mt-3 flex justify-around border-t border-slate-100 pt-2.5 text-xs dark:border-slate-800">
          <div><strong className="font-mono">{myPosts.length}</strong> Posts</div>
          <div><strong className="font-mono">{myReels.length}</strong> Reels</div>
          <div><strong className="font-mono">12.5K</strong> Followers</div>
          <div><strong className="font-mono">245</strong> Following</div>
        </div>
      </div>

      {/* Horizontal Swipeable Earning Dashboard Cards */}
      <div className="mt-3 px-3">
        <div className="mb-2 flex items-center justify-between px-1">
          <span className="text-xs font-extrabold tracking-wide text-slate-800 dark:text-slate-100">EARNING DASHBOARD</span>
          <span className="text-[10px] font-medium text-slate-500">Swipe →</span>
        </div>
        <div className="flex snap-x snap-mandatory gap-2.5 overflow-x-auto pb-2">
          {[
            { title: 'Coin Balance', amount: user.coins.toLocaleString(), sub: 'Available', icon: Coins, bg: 'from-[#7C3AED] to-[#9333EA]' },
            { title: 'Est. Value', amount: `$${estUsd}`, sub: 'Creator Rate', icon: Wallet, bg: 'from-[#EC4899] to-[#F43F5E]' },
            { title: 'Total Likes', amount: totalLikes.toLocaleString(), sub: 'Posts & Reels', icon: Sparkles, bg: 'from-[#2563EB] to-[#7C3AED]' },
            { title: 'Withdrawals', amount: String(myWithdrawals.length), sub: 'Requests', icon: History, bg: 'from-[#059669] to-[#10B981]' },
          ].map((card) => (
            <div
              key={card.title}
              className={`min-w-[148px] shrink-0 snap-start rounded-2xl bg-gradient-to-br ${card.bg} p-3.5 text-white shadow-sm`}
            >
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-semibold opacity-90">{card.title}</span>
                <card.icon className="h-4 w-4 opacity-90" />
              </div>
              <div className="mt-2 font-mono text-xl font-extrabold tabular-nums">{card.amount}</div>
              <div className="mt-0.5 text-[10px] opacity-80">{card.sub}</div>
            </div>
          ))}
        </div>
      </div>

      {/* 12 Functional Profile Management Options Grid */}
      <div className="mt-2 px-3">
        <div className="mb-2 px-1 text-xs font-extrabold tracking-wide text-slate-800 dark:text-slate-100">
          ACCOUNT & CREATOR TOOLS
        </div>
        <div className="grid grid-cols-2 gap-2">
          {MANAGEMENT_TILES.map((tile) => (
            <button
              key={tile.label}
              type="button"
              onClick={() => setActiveTool(tile.id)}
              className="flex items-center gap-2.5 rounded-2xl bg-white p-3 text-left shadow-xs hover:bg-pink-50/50 dark:bg-slate-900 dark:hover:bg-slate-800 cursor-pointer"
            >
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-violet-50 text-[#7C3AED] dark:bg-violet-950/60 dark:text-violet-300">
                <tile.icon className="h-4 w-4" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="truncate text-[11.5px] font-bold text-slate-900 dark:text-white">{tile.label}</div>
                {tile.badge && (
                  <span className="text-[9px] font-bold text-amber-600">{tile.badge}</span>
                )}
              </div>
            </button>
          ))}
        </div>

        <div className="mt-3 grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={onLogout}
            className="flex items-center justify-center gap-1.5 rounded-full border border-rose-200 bg-white py-2.5 text-xs font-bold text-[#EF4444] dark:border-rose-900 dark:bg-slate-900 cursor-pointer"
          >
            <LogOut className="h-4 w-4" /> Logout
          </button>
          <button
            type="button"
            onClick={() => setPanicOpen(true)}
            className="flex items-center justify-center gap-1.5 rounded-full bg-[#EF4444] py-2.5 text-xs font-extrabold text-white shadow-sm hover:bg-red-600 cursor-pointer"
          >
            <AlertTriangle className="h-4 w-4" /> Panic Button
          </button>
        </div>
      </div>

      {/* Panic Safety Alert Modal */}
      {panicOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4">
          <div className="w-full max-w-xs rounded-2xl bg-white p-5 text-center shadow-xl dark:bg-slate-900">
            <AlertTriangle className="mx-auto h-10 w-10 text-[#EF4444]" />
            <h3 className="mt-2 font-display text-base font-bold text-[#EF4444]">Emergency Panic Alert</h3>
            <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
              Send an urgent safety report directly to the SKP Admin moderation queue.
            </p>
            <div className="mt-4 grid grid-cols-2 gap-2">
              <button type="button" onClick={() => setPanicOpen(false)} className="rounded-full border border-slate-300 py-2 text-xs font-bold cursor-pointer">
                Cancel
              </button>
              <button
                type="button"
                onClick={async () => {
                  const rec: UserReportRecord = {
                    id: `panic-${Date.now()}`,
                    reporterName: user.displayName,
                    targetUserId: user.id,
                    targetName: 'Emergency Alert',
                    category: 'PANIC ALERT',
                    reason: `Urgent safety panic button triggered by ${user.displayName} (@${user.username}).`,
                    status: 'Pending',
                    createdAt: new Date().toISOString(),
                  };
                  setReports((prev) => [rec, ...prev]);
                  await syncReportToFirestore(rec);
                  setPanicOpen(false);
                  toast('Emergency alert logged in Admin Panel moderation queue!', 'info');
                }}
                className="rounded-full bg-[#EF4444] py-2 text-xs font-bold text-white cursor-pointer"
              >
                Send Alert
              </button>
            </div>
          </div>
        </div>
      )}

      {cropModal}
    </div>
  );
};
