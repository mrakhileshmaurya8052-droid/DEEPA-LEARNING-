import {useEffect, useRef, useState} from 'react';
import {onAuthStateChanged, signInWithPopup, signOut, type User} from 'firebase/auth';
import {
  ArrowDown,
  ArrowUp,
  Check,
  LogIn,
  LogOut,
  Pencil,
  Plus,
  ShieldAlert,
  Sparkles,
  Store,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {AppStoreCard} from '../components/AppStoreCard';
import {CHECKMARK_PRESETS, PremiumCheckmark, getCheckmarkPreset} from '../data/checkmarks';
import {ADMIN_EMAIL, FIREBASE_PROJECT_ID, auth, googleProvider} from '../lib/firebase';
import {
  checkIsAdminUser,
  createStoreApp,
  deleteStoreApp,
  reorderStoreApps,
  seedStarterAppsToFirestore,
  updateStoreApp,
} from '../lib/storeService';
import type {StoreApp} from '../types';

const ACCENT_SWATCHES = [
  '#0f3d32',
  '#0e364f',
  '#251c5a',
  '#4c1423',
  '#3f270c',
  '#1e293b',
  '#3b0764',
  '#172554',
];

async function compressLogoToDataUrl(file: File): Promise<string> {
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Invalid image file.'));
      el.src = objectUrl;
    });

    const maxSize = 192;
    const scale = Math.min(1, maxSize / Math.max(img.width || maxSize, img.height || maxSize));
    const width = Math.max(1, Math.round((img.width || maxSize) * scale));
    const height = Math.max(1, Math.round((img.height || maxSize) * scale));

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Could not process image.');
    }
    ctx.drawImage(img, 0, 0, width, height);

    const webpUrl = canvas.toDataURL('image/webp', 0.85);
    if (webpUrl.startsWith('data:image/webp;base64,') && webpUrl.length <= 60000) {
      return webpUrl;
    }

    const jpegUrl = canvas.toDataURL('image/jpeg', 0.82);
    if (jpegUrl.length <= 60000) {
      return jpegUrl;
    }

    throw new Error('Logo is too large after compression. Please choose a simpler icon.');
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

interface AdminPageProps {
  apps: StoreApp[];
  hasRemoteApps: boolean;
  onNavigateStore: () => void;
  onNavigateHome: () => void;
}

export function AdminPage({
  apps,
  hasRemoteApps,
  onNavigateStore,
  onNavigateHome,
}: AdminPageProps) {
  const [user, setUser] = useState<User | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [authReady, setAuthReady] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [unauthorizedDomainHint, setUnauthorizedDomainHint] = useState<string | null>(null);

  // App editor state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [url, setUrl] = useState('');
  const [logoUrl, setLogoUrl] = useState('');
  const [checkmarkId, setCheckmarkId] = useState<number>(1);
  const [accentColor, setAccentColor] = useState<string>('#0f3d32');
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [formMessage, setFormMessage] = useState<{type: 'error' | 'success'; text: string} | null>(
    null,
  );
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);
      if (!currentUser) {
        setIsAdmin(false);
        setAuthReady(true);
        return;
      }
      try {
        const allowed = await checkIsAdminUser(currentUser.uid, currentUser.email);
        setIsAdmin(allowed);
      } catch {
        setIsAdmin(false);
      } finally {
        setAuthReady(true);
      }
    });
    return () => unsub();
  }, []);

  useEffect(() => {
    if (!isAdmin || !hasRemoteApps) return;
    const legacyItems = apps.filter(
      (item) =>
        item.id === 'app-deepa-learning' ||
        (item.name.trim().toUpperCase() === 'DEEPA LEARNING' &&
          item.url.trim().toLowerCase().includes('deepalearning.vercel.app')),
    );
    if (legacyItems.length === 0) return;

    legacyItems.forEach((item) => {
      void deleteStoreApp(item.id).catch(() => {});
      if (editingId === item.id) {
        resetForm();
      }
    });
  }, [isAdmin, hasRemoteApps, apps, editingId]);

  const resetForm = () => {
    setEditingId(null);
    setName('');
    setUrl('');
    setLogoUrl('');
    setCheckmarkId(1);
    setAccentColor('#0f3d32');
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleGoogleSignIn = async () => {
    setAuthError(null);
    setUnauthorizedDomainHint(null);
    setAuthLoading(true);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err: unknown) {
      const code =
        typeof err === 'object' && err !== null && 'code' in err
          ? String((err as {code?: unknown}).code)
          : '';
      if (code === 'auth/unauthorized-domain') {
        const host = window.location.hostname;
        setUnauthorizedDomainHint(host);
        setAuthError(
          `Domain "${host}" is not authorized in Firebase Authentication yet.`,
        );
      } else if (code === 'auth/popup-closed-by-user') {
        setAuthError('Sign-in popup was closed. Please try again.');
      } else {
        setAuthError(err instanceof Error ? err.message : 'Google sign-in failed.');
      }
    } finally {
      setAuthLoading(false);
    }
  };

  const handleSignOut = async () => {
    await signOut(auth);
    resetForm();
  };

  const handleLogoFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFormMessage(null);

    if (!/^image\/(png|jpeg|webp)$/i.test(file.type)) {
      setFormMessage({type: 'error', text: 'Please select a PNG, JPG, or WebP image.'});
      return;
    }

    setUploading(true);
    try {
      const compressed = await compressLogoToDataUrl(file);
      setLogoUrl(compressed);
      setFormMessage({type: 'success', text: 'Logo ready.'});
    } catch (err) {
      setFormMessage({
        type: 'error',
        text: err instanceof Error ? err.message : 'Could not process logo image.',
      });
    } finally {
      setUploading(false);
    }
  };

  const handleSaveApp = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormMessage(null);

    if (!name.trim()) {
      setFormMessage({type: 'error', text: 'App name is required.'});
      return;
    }

    setSaving(true);
    try {
      if (editingId) {
        await updateStoreApp(editingId, {
          name,
          url,
          logoUrl,
          checkmarkId,
          accentColor,
        });
        setFormMessage({type: 'success', text: 'App updated and published live to DEEPA STORE.'});
      } else {
        const nextOrder =
          hasRemoteApps && apps.length > 0
            ? Math.max(...apps.map((a) => a.order)) + 1
            : 0;
        await createStoreApp(
          {
            name,
            url,
            logoUrl,
            checkmarkId,
            accentColor,
          },
          nextOrder,
        );
        setFormMessage({type: 'success', text: 'New app published live to DEEPA STORE.'});
      }
      resetForm();
    } catch (err) {
      setFormMessage({
        type: 'error',
        text: err instanceof Error ? err.message : 'Could not save app.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleEditStart = (app: StoreApp) => {
    if (!hasRemoteApps) {
      setFormMessage({
        type: 'error',
        text: 'Click "Import Starter Apps" first to edit the default cards in Firestore.',
      });
      return;
    }
    setEditingId(app.id);
    setName(app.name);
    setUrl(app.url);
    setLogoUrl(app.logoUrl);
    setCheckmarkId(app.checkmarkId);
    setAccentColor(app.accentColor || '#0f3d32');
    setFormMessage(null);
    window.scrollTo({top: 0, behavior: 'smooth'});
  };

  const handleDeleteApp = async (id: string) => {
    try {
      await deleteStoreApp(id);
      if (editingId === id) {
        resetForm();
      }
      setConfirmDeleteId(null);
      setFormMessage({type: 'success', text: 'App removed from DEEPA STORE.'});
    } catch (err) {
      setFormMessage({
        type: 'error',
        text: err instanceof Error ? err.message : 'Failed to delete app.',
      });
    }
  };

  const handleMove = async (index: number, direction: -1 | 1) => {
    if (!hasRemoteApps) return;
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= apps.length) return;
    const copy = [...apps];
    const [moved] = copy.splice(index, 1);
    copy.splice(targetIndex, 0, moved);
    try {
      await reorderStoreApps(copy);
    } catch (err) {
      setFormMessage({
        type: 'error',
        text: err instanceof Error ? err.message : 'Failed to reorder apps.',
      });
    }
  };

  const handleSeedStarters = async () => {
    setSeeding(true);
    setFormMessage(null);
    try {
      await seedStarterAppsToFirestore();
      setFormMessage({
        type: 'success',
        text: 'Default starter apps published to Firestore. You can now edit or delete them.',
      });
    } catch (err) {
      setFormMessage({
        type: 'error',
        text: err instanceof Error ? err.message : 'Could not import starter apps.',
      });
    } finally {
      setSeeding(false);
    }
  };

  const selectedPreset = getCheckmarkPreset(checkmarkId);
  const previewApp: StoreApp = {
    id: editingId || 'preview',
    name: name.trim() || 'YOUR APP NAME',
    url: url.trim() || 'https://example.com',
    logoUrl: logoUrl.trim(),
    checkmarkId,
    accentColor,
    order: 0,
    createdAt: '',
  };

  if (!authReady) {
    return (
      <main className="min-h-screen bg-[#06070B] flex items-center justify-center p-6">
        <div className="h-10 w-10 rounded-full border-2 border-amber-400/40 border-t-amber-300 animate-spin" />
      </main>
    );
  }

  if (!user) {
    return (
      <main className="min-h-screen bg-[#06070B] flex items-center justify-center px-4 py-10">
        <div className="w-full max-w-md rounded-3xl border border-amber-400/25 bg-[#0C0E16]/95 p-6 sm:p-8 shadow-[0_0_50px_-14px_rgba(245,158,11,0.3)] space-y-5">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl border border-amber-400/35 bg-amber-500/10 text-amber-300">
              <LogIn className="h-5 w-5" />
            </div>
            <div>
              <h1 className="font-display text-xl font-bold tracking-wide text-white">
                DEEPA STORE ADMIN
              </h1>
              <p className="text-xs text-slate-400">
                Sign in with your Google Admin account to publish apps live.
              </p>
            </div>
          </div>

          {authError && (
            <div
              role="alert"
              className="rounded-xl border border-rose-500/35 bg-rose-950/50 px-3.5 py-3 text-xs text-rose-200 space-y-2"
            >
              <p>{authError}</p>
              {unauthorizedDomainHint && (
                <p className="text-amber-200 leading-relaxed">
                  Add <span className="font-mono font-semibold">{unauthorizedDomainHint}</span> in
                  Firebase Console ({FIREBASE_PROJECT_ID}) → Authentication → Settings → Authorized
                  domains, then click Sign In again.
                </p>
              )}
            </div>
          )}

          <button
            type="button"
            onClick={handleGoogleSignIn}
            disabled={authLoading}
            className="explore-cta-btn flex min-h-[48px] w-full cursor-pointer items-center justify-center gap-2 rounded-xl px-5 py-3 font-display text-sm font-extrabold uppercase tracking-wider text-[#140d02] disabled:opacity-60"
          >
            <LogIn className="h-4 w-4 stroke-[2.5]" />
            <span>{authLoading ? 'Signing in...' : 'Sign in with Google'}</span>
          </button>

          <div className="flex items-center justify-between border-t border-white/10 pt-4 text-xs text-slate-400">
            <button
              type="button"
              onClick={onNavigateHome}
              className="cursor-pointer hover:text-amber-200 transition-colors"
            >
              Back to Deepa Learning
            </button>
            <button
              type="button"
              onClick={onNavigateStore}
              className="cursor-pointer hover:text-sky-200 transition-colors"
            >
              Open Deepa Store
            </button>
          </div>
        </div>
      </main>
    );
  }

  if (!isAdmin) {
    return (
      <main className="min-h-screen bg-[#06070B] flex items-center justify-center px-4 py-10">
        <div className="w-full max-w-md rounded-3xl border border-rose-500/30 bg-[#0C0E16]/95 p-6 sm:p-8 text-center space-y-4">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-rose-400/35 bg-rose-500/10 text-rose-300">
            <ShieldAlert className="h-6 w-6" />
          </div>
          <h1 className="font-display text-lg font-bold text-white">
            Admin Access Required
          </h1>
          <p className="text-xs text-slate-300 leading-relaxed">
            Signed in as <span className="font-semibold text-white">{user.email}</span>. Please
            sign in with the authorized admin account ({ADMIN_EMAIL}) to publish apps.
          </p>
          <div className="flex flex-col sm:flex-row gap-2.5 pt-2">
            <button
              type="button"
              onClick={handleSignOut}
              className="flex-1 min-h-[44px] cursor-pointer rounded-xl border border-amber-400/35 bg-amber-500/15 px-4 py-2 text-xs font-semibold text-amber-100 hover:bg-amber-500/25"
            >
              Switch Account
            </button>
            <button
              type="button"
              onClick={onNavigateStore}
              className="flex-1 min-h-[44px] cursor-pointer rounded-xl border border-white/15 bg-white/5 px-4 py-2 text-xs font-semibold text-slate-200 hover:bg-white/10"
            >
              Open Store
            </button>
          </div>
        </div>
      </main>
    );
  }

  return (
    <div className="min-h-screen bg-[#06070B] text-slate-100">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 border-b border-white/10 bg-[#06070B]/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 sm:gap-4 px-3.5 py-3 sm:px-6 sm:py-3.5">
          <div className="flex items-center gap-2 min-w-0 flex-1">
            <span className="font-display text-sm sm:text-xl font-extrabold tracking-wide text-white truncate">
              DEEPA STORE ADMIN
            </span>
            <PremiumCheckmark id={1} size={18} />
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
            <button
              type="button"
              onClick={onNavigateStore}
              className="flex min-h-[38px] sm:min-h-[40px] cursor-pointer items-center gap-1.5 rounded-xl border border-indigo-400/35 bg-indigo-500/15 px-2.5 sm:px-3.5 py-1.5 sm:py-2 text-[11px] sm:text-xs font-semibold text-indigo-100 hover:bg-indigo-500/25 whitespace-nowrap"
            >
              <Store className="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0" />
              <span>View Store</span>
            </button>
            <button
              type="button"
              onClick={handleSignOut}
              className="flex min-h-[38px] sm:min-h-[40px] cursor-pointer items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-2.5 sm:px-3.5 py-1.5 sm:py-2 text-[11px] sm:text-xs font-semibold text-slate-200 hover:bg-white/10 whitespace-nowrap"
            >
              <LogOut className="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0" />
              <span className="hidden sm:inline">Sign Out</span>
              <span className="sm:hidden">Out</span>
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8">
        {!hasRemoteApps && (
          <div className="mb-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 rounded-2xl border border-amber-400/30 bg-amber-500/10 px-4 py-3.5">
            <div className="flex items-center gap-2.5 text-xs sm:text-sm text-amber-100">
              <Sparkles className="h-4 w-4 shrink-0 text-amber-300" />
              <span>
                Your Firestore store is empty. Add a new app below or import the starter app to
                customize it.
              </span>
            </div>
            <button
              type="button"
              onClick={handleSeedStarters}
              disabled={seeding}
              className="shrink-0 cursor-pointer rounded-xl border border-amber-300/50 bg-amber-400 px-3.5 py-2 text-xs font-bold text-[#140d02] hover:bg-amber-300 disabled:opacity-60 whitespace-nowrap"
            >
              {seeding ? 'Importing...' : 'Import Starter Apps'}
            </button>
          </div>
        )}

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
          {/* Left: App Editor + 45 Checkmarks Picker */}
          <section className="lg:col-span-7 rounded-3xl border border-white/10 bg-[#0B0D16]/95 p-5 sm:p-6">
            <div className="mb-5 flex items-center justify-between gap-3">
              <h2 className="font-display text-lg font-bold text-white">
                {editingId ? 'Edit Store App' : 'Add New App to Store'}
              </h2>
              {editingId && (
                <button
                  type="button"
                  onClick={resetForm}
                  className="flex cursor-pointer items-center gap-1 rounded-lg border border-white/15 px-2.5 py-1.5 text-xs text-slate-300 hover:text-white"
                >
                  <X className="h-3.5 w-3.5" />
                  <span>Cancel Edit</span>
                </button>
              )}
            </div>

            <form onSubmit={handleSaveApp} className="space-y-5">
              {/* App Name & Link */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="app-name"
                    className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-300"
                  >
                    App Name
                  </label>
                  <input
                    id="app-name"
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. NEXT TOPPER"
                    maxLength={60}
                    className="w-full rounded-xl border border-white/15 bg-[#07080E] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-amber-400/60 focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="app-url"
                    className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-300"
                  >
                    App Link (URL)
                  </label>
                  <input
                    id="app-url"
                    type="url"
                    value={url}
                    onChange={(e) => setUrl(e.target.value)}
                    placeholder="https://..."
                    className="w-full rounded-xl border border-white/15 bg-[#07080E] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-amber-400/60 focus:outline-none"
                  />
                </div>
              </div>

              {/* Upload Logo */}
              <div className="rounded-2xl border border-white/10 bg-[#080A12] p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-semibold uppercase tracking-wider text-slate-300">
                    App Logo (Upload or URL)
                  </span>
                  {logoUrl && (
                    <button
                      type="button"
                      onClick={() => {
                        setLogoUrl('');
                        if (fileInputRef.current) fileInputRef.current.value = '';
                      }}
                      className="cursor-pointer text-xs text-rose-300 hover:text-rose-200"
                    >
                      Remove Logo
                    </button>
                  )}
                </div>

                <div className="flex flex-col sm:flex-row gap-3">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    onChange={handleLogoFileChange}
                    className="hidden"
                    id="logo-file-upload"
                  />
                  <label
                    htmlFor="logo-file-upload"
                    className="flex min-h-[44px] cursor-pointer items-center justify-center gap-2 rounded-xl border border-amber-400/35 bg-amber-500/10 px-4 py-2 text-xs font-semibold text-amber-200 hover:bg-amber-500/20 whitespace-nowrap"
                  >
                    <Upload className="h-4 w-4" />
                    <span>{uploading ? 'Processing...' : 'Upload Logo Image'}</span>
                  </label>

                  <input
                    type="text"
                    value={logoUrl.startsWith('data:') ? '' : logoUrl}
                    onChange={(e) => setLogoUrl(e.target.value)}
                    placeholder={
                      logoUrl.startsWith('data:')
                        ? 'Uploaded logo attached (click Remove Logo to replace)'
                        : 'Or paste logo image URL (https://...)'
                    }
                    aria-label="Logo image URL"
                    className="flex-1 rounded-xl border border-white/15 bg-[#07080E] px-3.5 py-2 text-xs text-white placeholder:text-slate-500 focus:border-amber-400/60 focus:outline-none"
                  />
                </div>

                {/* Fallback Monogram Color */}
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <span className="text-[11px] text-slate-400 mr-1">Icon Glow Color:</span>
                  {ACCENT_SWATCHES.map((swatch) => (
                    <button
                      key={swatch}
                      type="button"
                      onClick={() => setAccentColor(swatch)}
                      aria-label={`Select color ${swatch}`}
                      className={`h-7 w-7 cursor-pointer rounded-lg border transition-transform ${
                        accentColor === swatch
                          ? 'scale-110 border-white ring-2 ring-amber-400/60'
                          : 'border-white/20'
                      }`}
                      style={{backgroundColor: swatch}}
                    />
                  ))}
                </div>
              </div>

              {/* 45 Ultra Glow HD Premium Check Marks Selector */}
              <div className="rounded-2xl border border-white/10 bg-[#080A12] p-4">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-200">
                      Select Ultra Glow HD Premium Check Mark (45 Badges)
                    </h3>
                    <p className="text-xs text-slate-400 mt-0.5">
                      Selected: #{selectedPreset.id} · {selectedPreset.name}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.03] px-3 py-1.5">
                    <span className="text-xs font-medium text-white truncate max-w-[110px]">
                      {name.trim() || 'APP NAME'}
                    </span>
                    <PremiumCheckmark id={checkmarkId} size={20} />
                  </div>
                </div>

                <div className="grid grid-cols-5 sm:grid-cols-9 gap-2 max-h-64 overflow-y-auto pr-1 py-1">
                  {CHECKMARK_PRESETS.map((preset) => {
                    const isSelected = preset.id === checkmarkId;
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => setCheckmarkId(preset.id)}
                        title={`#${preset.id} ${preset.name}`}
                        aria-label={`Checkmark ${preset.id}: ${preset.name}`}
                        aria-pressed={isSelected}
                        className={`flex flex-col items-center justify-center gap-1 rounded-xl border p-2 cursor-pointer transition-all ${
                          isSelected
                            ? 'border-amber-400 bg-amber-500/15 shadow-[0_0_16px_-4px_rgba(251,191,36,0.5)]'
                            : 'border-white/10 bg-white/[0.02] hover:border-white/25 hover:bg-white/[0.05]'
                        }`}
                      >
                        <PremiumCheckmark id={preset.id} size={22} />
                        <span className="font-mono text-[10px] tabular-nums text-slate-300">
                          {String(preset.id).padStart(2, '0')}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {formMessage && (
                <div
                  role="status"
                  className={`flex items-center gap-2 rounded-xl border px-3.5 py-2.5 text-xs ${
                    formMessage.type === 'error'
                      ? 'border-rose-500/35 bg-rose-950/50 text-rose-200'
                      : 'border-emerald-500/35 bg-emerald-950/50 text-emerald-200'
                  }`}
                >
                  {formMessage.type === 'success' && <Check className="h-4 w-4 shrink-0" />}
                  <span>{formMessage.text}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={saving || uploading}
                className="explore-cta-btn flex min-h-[48px] w-full cursor-pointer items-center justify-center gap-2 rounded-xl px-6 py-3 font-display text-sm font-extrabold uppercase tracking-wider text-[#140d02] disabled:opacity-60"
              >
                <Plus className="h-4 w-4 stroke-[2.5]" />
                <span>
                  {saving
                    ? 'Publishing...'
                    : editingId
                      ? 'Update & Publish App'
                      : 'Publish App to Store'}
                </span>
              </button>
            </form>
          </section>

          {/* Right: Live Store Card Preview + Manage List */}
          <aside className="lg:col-span-5 space-y-6">
            {/* Live Preview */}
            <div className="rounded-3xl border border-white/10 bg-[#0B0D16]/95 p-5">
              <h2 className="mb-4 font-display text-sm font-bold uppercase tracking-wider text-slate-300">
                Live Store Box Preview
              </h2>
              <div className="mx-auto max-w-[230px] pt-2">
                <AppStoreCard app={previewApp} />
              </div>
            </div>

            {/* Existing Apps List */}
            <div className="rounded-3xl border border-white/10 bg-[#0B0D16]/95 p-5">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="font-display text-sm font-bold uppercase tracking-wider text-slate-300">
                  Published Apps ({hasRemoteApps ? apps.length : 0})
                </h2>
              </div>

              {!hasRemoteApps ? (
                <p className="text-xs text-slate-400 py-4 text-center">
                  No custom apps published yet. Add an app or import starter apps above.
                </p>
              ) : (
                <ul className="space-y-2.5">
                  {apps.map((item, idx) => (
                    <li
                      key={item.id}
                      className="flex items-center justify-between gap-2 rounded-2xl border border-white/10 bg-[#070910] px-3 py-2.5"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-white/15 bg-[#101322]">
                          {item.logoUrl ? (
                            <img
                              src={item.logoUrl}
                              alt={item.name}
                              referrerPolicy="no-referrer"
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <span className="font-display text-xs font-bold text-amber-300">
                              {item.name.slice(0, 2).toUpperCase()}
                            </span>
                          )}
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="text-sm font-semibold text-white truncate">
                              {item.name}
                            </span>
                            <PremiumCheckmark id={item.checkmarkId} size={16} />
                          </div>
                          <p className="text-[11px] text-slate-400 truncate max-w-[180px]">
                            {item.url || 'Link not set'}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleMove(idx, -1)}
                          disabled={idx === 0}
                          aria-label={`Move ${item.name} up`}
                          className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-slate-400 hover:bg-white/10 hover:text-white disabled:opacity-30"
                        >
                          <ArrowUp className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleMove(idx, 1)}
                          disabled={idx === apps.length - 1}
                          aria-label={`Move ${item.name} down`}
                          className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-slate-400 hover:bg-white/10 hover:text-white disabled:opacity-30"
                        >
                          <ArrowDown className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleEditStart(item)}
                          aria-label={`Edit ${item.name}`}
                          className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-amber-300 hover:bg-amber-500/15"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        {confirmDeleteId === item.id ? (
                          <button
                            type="button"
                            onClick={() => handleDeleteApp(item.id)}
                            className="cursor-pointer rounded-lg bg-rose-600 px-2 py-1 text-[11px] font-semibold text-white hover:bg-rose-500"
                          >
                            Confirm
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(item.id)}
                            aria-label={`Delete ${item.name}`}
                            className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-rose-400 hover:bg-rose-500/15"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </aside>
        </div>
      </main>
    </div>
  );
}
