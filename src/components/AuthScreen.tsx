import { useState, type FormEvent } from 'react';
import {
  Eye,
  EyeOff,
  Hammer,
  Lock,
  Mail,
  Phone,
  PlayCircle,
} from 'lucide-react';
import { LANGUAGE_OPTIONS } from '../lib/i18n';
import { useI18n } from '../lib/LanguageContext';
import {
  signInWithMobilePassword,
  type LocalUserSession,
} from '../lib/localAuth';
import { isSupabaseConfigured, supabase } from '../lib/supabase';

interface AuthScreenProps {
  onLocalLogin: (session: LocalUserSession) => void;
  onEnterDemo: () => void;
}

export function AuthScreen({ onLocalLogin, onEnterDemo }: AuthScreenProps) {
  const { lang, setLang, t } = useI18n();
  const [authTab, setAuthTab] = useState<'mobile' | 'cloud'>('mobile');

  // Mobile + Password state
  const [mobile, setMobile] = useState('');
  const [mobilePassword, setMobilePassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  // Supabase Cloud Email + Password state
  const [cloudMode, setCloudMode] = useState<'signin' | 'signup'>('signin');
  const [email, setEmail] = useState('');
  const [cloudPassword, setCloudPassword] = useState('');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  function handleMobileSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setMessage(null);

    const session = signInWithMobilePassword(mobile, mobilePassword);
    if (!session) {
      setError(t('invalidMobileOrPassword'));
      return;
    }
    onLocalLogin(session);
  }

  async function handleCloudSubmit(e: FormEvent) {
    e.preventDefault();
    if (!supabase) return;
    setLoading(true);
    setError(null);
    setMessage(null);

    try {
      if (cloudMode === 'signin') {
        const { error: signInErr } = await supabase.auth.signInWithPassword({
          email,
          password: cloudPassword,
        });
        if (signInErr) throw signInErr;
      } else {
        const { error: signUpErr } = await supabase.auth.signUp({
          email,
          password: cloudPassword,
        });
        if (signUpErr) throw signUpErr;
        setMessage(
          'Account created! Check your email for confirmation (or sign in if email confirmation is disabled).'
        );
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-slate-900 flex flex-col items-center justify-center p-4">
      <div className="w-full max-w-md bg-white rounded-2xl shadow-2xl overflow-hidden border border-slate-200">
        <div className="bg-slate-900 px-6 py-7 text-white border-b border-slate-800 flex items-center justify-between gap-2">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-amber-500 text-slate-950 flex items-center justify-center shadow">
              <Hammer className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-xl font-bold tracking-tight">{t('appName')}</h1>
              <p className="text-xs text-slate-300">{t('authSubtitle')}</p>
            </div>
          </div>

          <div className="flex rounded-xl bg-slate-800 p-1 gap-0.5">
            {LANGUAGE_OPTIONS.map((opt) => (
              <button
                key={opt.code}
                type="button"
                onClick={() => setLang(opt.code)}
                className={`px-2 py-1 rounded-lg text-[11px] font-bold transition ${
                  lang === opt.code
                    ? 'bg-amber-500 text-slate-950'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                {opt.nativeLabel}
              </button>
            ))}
          </div>
        </div>

        <div className="p-6 space-y-5">
          {isSupabaseConfigured && (
            <div className="flex rounded-xl bg-slate-100 p-1">
              <button
                type="button"
                onClick={() => {
                  setAuthTab('mobile');
                  setError(null);
                  setMessage(null);
                }}
                className={`flex-1 py-2 text-xs font-semibold rounded-lg transition ${
                  authTab === 'mobile'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {t('mobileLoginTab')}
              </button>
              <button
                type="button"
                onClick={() => {
                  setAuthTab('cloud');
                  setError(null);
                  setMessage(null);
                }}
                className={`flex-1 py-2 text-xs font-semibold rounded-lg transition ${
                  authTab === 'cloud'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {t('cloudLoginTab')}
              </button>
            </div>
          )}

          {authTab === 'mobile' ? (
            <form onSubmit={handleMobileSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                  {t('mobileNumber')}
                </label>
                <div className="relative">
                  <Phone className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="tel"
                    inputMode="numeric"
                    required
                    value={mobile}
                    onChange={(e) => setMobile(e.target.value)}
                    placeholder={t('mobilePlaceholder')}
                    className="w-full pl-9 pr-3 py-2.5 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                  {t('password')}
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={mobilePassword}
                    onChange={(e) => setMobilePassword(e.target.value)}
                    placeholder="•••••"
                    className="w-full pl-9 pr-10 py-2.5 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700"
                    aria-label="Toggle password visibility"
                  >
                    {showPassword ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>

              {error && (
                <p className="text-xs font-medium text-rose-700 bg-rose-50 border border-rose-200 rounded-lg px-3 py-2">
                  {error}
                </p>
              )}

              <button
                type="submit"
                className="w-full py-2.5 bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold rounded-xl transition shadow-sm"
              >
                {t('signInWithMobile')}
              </button>
            </form>
          ) : (
            <>
              <div className="flex rounded-xl bg-slate-100 p-1">
                <button
                  type="button"
                  onClick={() => {
                    setCloudMode('signin');
                    setError(null);
                    setMessage(null);
                  }}
                  className={`flex-1 py-2 text-sm font-semibold rounded-lg transition ${
                    cloudMode === 'signin'
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {t('signIn')}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setCloudMode('signup');
                    setError(null);
                    setMessage(null);
                  }}
                  className={`flex-1 py-2 text-sm font-semibold rounded-lg transition ${
                    cloudMode === 'signup'
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {t('createAccount')}
                </button>
              </div>

              <form onSubmit={handleCloudSubmit} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                    {t('emailAddress')}
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="owner@nailfactory.com"
                      className="w-full pl-9 pr-3 py-2.5 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                    {t('password')}
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="password"
                      required
                      minLength={6}
                      value={cloudPassword}
                      onChange={(e) => setCloudPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full pl-9 pr-3 py-2.5 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500"
                    />
                  </div>
                </div>

                {error && (
                  <p className="text-xs font-medium text-rose-700 bg-rose-50 border border-rose-200 rounded-lg px-3 py-2">
                    {error}
                  </p>
                )}

                {message && (
                  <p className="text-xs font-medium text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-lg px-3 py-2">
                    {message}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-2.5 bg-slate-900 hover:bg-slate-800 disabled:opacity-60 text-white text-sm font-semibold rounded-xl transition"
                >
                  {loading
                    ? t('saving')
                    : cloudMode === 'signin'
                      ? t('signInCloud')
                      : t('createCloudAccount')}
                </button>
              </form>
            </>
          )}

          <div className="pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={onEnterDemo}
              className="w-full py-2.5 px-4 bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-sm rounded-xl flex items-center justify-center gap-2 transition shadow-sm"
            >
              <PlayCircle className="w-4 h-4" />
              <span>{t('openDemoMode')}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
