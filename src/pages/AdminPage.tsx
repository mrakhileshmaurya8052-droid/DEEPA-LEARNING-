import {useEffect, useRef, useState} from 'react';
import {
  ArrowDown,
  ArrowUp,
  Check,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  LogOut,
  Pencil,
  Plus,
  Store,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {AppStoreCard} from '../components/AppStoreCard';
import {CHECKMARK_PRESETS, PremiumCheckmark, getCheckmarkPreset} from '../data/checkmarks';
import type {AdminStatus, StoreApp} from '../types';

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

interface AdminPageProps {
  apps: StoreApp[];
  onAppsChange: (nextApps: StoreApp[]) => void;
  onNavigateStore: () => void;
  onNavigateHome: () => void;
}

export function AdminPage({
  apps,
  onAppsChange,
  onNavigateStore,
  onNavigateHome,
}: AdminPageProps) {
  const [status, setStatus] = useState<AdminStatus | null>(null);
  const [statusLoading, setStatusLoading] = useState(true);
  const [token, setToken] = useState<string | null>(null);
  const [accessCodeInput, setAccessCodeInput] = useState('');
  const [showCode, setShowCode] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [authSubmitting, setAuthSubmitting] = useState(false);

  // App editor state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [url, setUrl] = useState('');
  const [logoUrl, setLogoUrl] = useState('');
  const [checkmarkId, setCheckmarkId] = useState<number>(1);
  const [accentColor, setAccentColor] = useState<string>('#0f3d32');
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formMessage, setFormMessage] = useState<{type: 'error' | 'success'; text: string} | null>(
    null,
  );
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    let active = true;
    fetch('/api/admin/status')
      .then((res) => res.json())
      .then((data: AdminStatus) => {
        if (active) {
          setStatus(data);
        }
      })
      .catch(() => {
        if (active) {
          setAuthError('Unable to reach server. Please refresh.');
        }
      })
      .finally(() => {
        if (active) setStatusLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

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

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    const trimmed = accessCodeInput.trim();
    if (!trimmed) {
      setAuthError('Please enter the admin access code.');
      return;
    }

    setAuthSubmitting(true);
    try {
      const endpoint = status?.needsSetup ? '/api/admin/setup' : '/api/admin/login';
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({accessCode: trimmed}),
      });
      const data = (await res.json()) as {token?: string; error?: string};
      if (!res.ok || !data.token) {
        setAuthError(data.error || 'Authentication failed.');
        return;
      }
      setToken(data.token);
      setAccessCodeInput('');
      setStatus((prev) => (prev ? {...prev, isClaimed: true, needsSetup: false} : prev));
    } catch {
      setAuthError('Network error while verifying access code.');
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleLogoFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !token) return;
    setFormMessage(null);

    if (file.size > 2 * 1024 * 1024) {
      setFormMessage({type: 'error', text: 'Logo file must be under 2 MB.'});
      return;
    }

    setUploading(true);
    try {
      const base64 = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ''));
        reader.onerror = () => reject(new Error('Failed to read file'));
        reader.readAsDataURL(file);
      });

      const res = await fetch('/api/upload', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({dataBase64: base64}),
      });
      const data = (await res.json()) as {url?: string; error?: string};
      if (res.status === 401) {
        setToken(null);
        setAuthError('Session expired. Please sign in again.');
        return;
      }
      if (!res.ok || !data.url) {
        setFormMessage({type: 'error', text: data.error || 'Logo upload failed.'});
        return;
      }
      setLogoUrl(data.url);
      setFormMessage({type: 'success', text: 'Logo uploaded.'});
    } catch {
      setFormMessage({type: 'error', text: 'Could not upload logo file.'});
    } finally {
      setUploading(false);
    }
  };

  const handleSaveApp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    setFormMessage(null);

    if (!name.trim()) {
      setFormMessage({type: 'error', text: 'App name is required.'});
      return;
    }

    setSaving(true);
    try {
      const isEdit = Boolean(editingId);
      const endpoint = isEdit ? `/api/apps/${encodeURIComponent(editingId!)}` : '/api/apps';
      const res = await fetch(endpoint, {
        method: isEdit ? 'PUT' : 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          name: name.trim(),
          url: url.trim(),
          logoUrl: logoUrl.trim(),
          checkmarkId,
          accentColor,
        }),
      });
      const data = (await res.json()) as {apps?: StoreApp[]; error?: string};
      if (res.status === 401) {
        setToken(null);
        setAuthError('Session expired. Please sign in again.');
        return;
      }
      if (!res.ok || !data.apps) {
        setFormMessage({type: 'error', text: data.error || 'Could not save app.'});
        return;
      }
      onAppsChange(data.apps);
      setFormMessage({
        type: 'success',
        text: isEdit ? 'App updated in DEEPA STORE.' : 'New app added to DEEPA STORE.',
      });
      resetForm();
    } catch {
      setFormMessage({type: 'error', text: 'Network error while saving app.'});
    } finally {
      setSaving(false);
    }
  };

  const handleEditStart = (app: StoreApp) => {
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
    if (!token) return;
    try {
      const res = await fetch(`/api/apps/${encodeURIComponent(id)}`, {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      const data = (await res.json()) as {apps?: StoreApp[]; error?: string};
      if (res.status === 401) {
        setToken(null);
        setAuthError('Session expired. Please sign in again.');
        return;
      }
      if (res.ok && data.apps) {
        onAppsChange(data.apps);
        if (editingId === id) {
          resetForm();
        }
        setConfirmDeleteId(null);
        setFormMessage({type: 'success', text: 'App removed from store.'});
      }
    } catch {
      setFormMessage({type: 'error', text: 'Failed to delete app.'});
    }
  };

  const handleMove = async (index: number, direction: -1 | 1) => {
    if (!token) return;
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= apps.length) return;
    const copy = [...apps];
    const [moved] = copy.splice(index, 1);
    copy.splice(targetIndex, 0, moved);
    onAppsChange(copy);

    try {
      const res = await fetch('/api/apps/reorder', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({orderedIds: copy.map((item) => item.id)}),
      });
      if (res.status === 401) {
        setToken(null);
        setAuthError('Session expired. Please sign in again.');
      }
    } catch {
      // ignore transient reorder sync error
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
    createdAt: '',
  };

  if (statusLoading) {
    return (
      <main className="min-h-screen bg-[#06070B] flex items-center justify-center p-6">
        <div className="h-10 w-10 rounded-full border-2 border-amber-400/40 border-t-amber-300 animate-spin" />
      </main>
    );
  }

  if (!token) {
    const isSetup = Boolean(status?.needsSetup);
    return (
      <main className="min-h-screen bg-[#06070B] flex items-center justify-center px-4 py-10">
        <div className="w-full max-w-md rounded-3xl border border-amber-400/25 bg-[#0C0E16]/95 p-6 sm:p-8 shadow-[0_0_50px_-14px_rgba(245,158,11,0.3)]">
          <div className="mb-6 flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl border border-amber-400/35 bg-amber-500/10 text-amber-300">
              {isSetup ? <KeyRound className="h-5 w-5" /> : <Lock className="h-5 w-5" />}
            </div>
            <div>
              <h1 className="font-display text-xl font-bold tracking-wide text-white">
                {isSetup ? 'Set Admin Access Code' : 'DEEPA STORE ADMIN'}
              </h1>
              <p className="text-xs text-slate-400">
                {isSetup
                  ? 'Enter your admin access code once to lock this panel.'
                  : 'Enter your admin access code to manage apps and badges.'}
              </p>
            </div>
          </div>

          <form onSubmit={handleAuthSubmit} className="space-y-4">
            <div>
              <label
                htmlFor="admin-access-code"
                className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-300"
              >
                Admin Access Code
              </label>
              <div className="relative flex items-center">
                <input
                  id="admin-access-code"
                  type={showCode ? 'text' : 'password'}
                  value={accessCodeInput}
                  onChange={(e) => setAccessCodeInput(e.target.value)}
                  placeholder={isSetup ? 'Create access code' : 'Enter access code'}
                  autoComplete="current-password"
                  className="w-full rounded-xl border border-white/15 bg-[#07080E] px-4 py-3 pr-11 text-sm text-white placeholder:text-slate-500 focus:border-amber-400/60 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowCode((s) => !s)}
                  aria-label={showCode ? 'Hide access code' : 'Show access code'}
                  className="absolute right-2 flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg text-slate-400 hover:text-white"
                >
                  {showCode ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            {authError && (
              <p role="alert" className="rounded-xl border border-rose-500/35 bg-rose-950/50 px-3 py-2 text-xs text-rose-200">
                {authError}
              </p>
            )}

            <button
              type="submit"
              disabled={authSubmitting}
              className="explore-cta-btn flex min-h-[46px] w-full cursor-pointer items-center justify-center rounded-xl px-5 py-2.5 font-display text-sm font-extrabold uppercase tracking-wider text-[#140d02] disabled:opacity-60"
            >
              {authSubmitting
                ? 'Verifying...'
                : isSetup
                  ? 'Save Access Code & Enter'
                  : 'Unlock Admin Panel'}
            </button>
          </form>

          <div className="mt-5 flex items-center justify-between border-t border-white/10 pt-4 text-xs text-slate-400">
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

  return (
    <div className="min-h-screen bg-[#06070B] text-slate-100">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 border-b border-white/10 bg-[#06070B]/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="font-display text-lg sm:text-xl font-extrabold tracking-wide text-white whitespace-nowrap shrink-0">
              DEEPA STORE ADMIN
            </span>
            <PremiumCheckmark id={1} size={20} />
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={onNavigateStore}
              className="flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-xl border border-indigo-400/35 bg-indigo-500/15 px-3.5 py-2 text-xs font-semibold text-indigo-100 hover:bg-indigo-500/25 whitespace-nowrap"
            >
              <Store className="h-4 w-4" />
              <span>View Store</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setToken(null);
                resetForm();
              }}
              className="flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3.5 py-2 text-xs font-semibold text-slate-200 hover:bg-white/10 whitespace-nowrap"
            >
              <LogOut className="h-4 w-4" />
              <span>Lock</span>
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8">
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
                    <span>{uploading ? 'Uploading...' : 'Upload Logo Image'}</span>
                  </label>

                  <input
                    type="text"
                    value={logoUrl}
                    onChange={(e) => setLogoUrl(e.target.value)}
                    placeholder="Or paste logo image URL (https://...)"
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
                    ? 'Saving...'
                    : editingId
                      ? 'Update App in Store'
                      : 'Add App to Store'}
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
              <div className="mx-auto max-w-[230px]">
                <AppStoreCard app={previewApp} />
              </div>
            </div>

            {/* Existing Apps List */}
            <div className="rounded-3xl border border-white/10 bg-[#0B0D16]/95 p-5">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="font-display text-sm font-bold uppercase tracking-wider text-slate-300">
                  Store Apps ({apps.length})
                </h2>
              </div>

              {apps.length === 0 ? (
                <p className="text-xs text-slate-400 py-4 text-center">
                  No apps in DEEPA STORE yet. Add your first app using the form.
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
                            <span className="font-display text-xs font-bold text-sky-100">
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
