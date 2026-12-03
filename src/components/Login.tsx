import {
  AlertCircle,
  CloudOff,
  GraduationCap,
  Loader2,
  LogIn,
  ShieldCheck,
  UserPlus,
} from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { t } from '../i18n/ui';
import { Badge, Card, PageHeader, SampleNote } from './ui';

/**
 * Authentication screen. Cloud credentials are only ever sent to the
 * configured Supabase backend (via context). In demo mode we never pretend
 * to validate an email or password — only local sample accounts are offered.
 */
export function Login() {
  const { lang, mode, user, authError, authLoading, signIn, signUp, signInDemo } = useApp();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const adminIntent = searchParams.get('admin') === '1';

  const [intent, setIntent] = useState<'signin' | 'signup'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [waitingForUser, setWaitingForUser] = useState(false);

  const say = (en: string, kn: string) => (lang === 'kn' ? kn : en);
  const shownError = formError ?? authError;

  // The context sets the user after the async cloud call resolves, so route
  // using the resulting role rather than assuming every account is a student.
  useEffect(() => {
    if (!waitingForUser || !user) return;
    setWaitingForUser(false);
    navigate(user.role === 'admin' ? '/admin' : '/dashboard', { replace: true });
  }, [waitingForUser, user, navigate]);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError(null);

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setFormError(say('Enter a valid email address.', 'ಮಾನ್ಯ ಇಮೇಲ್ ವಿಳಾಸ ನಮೂದಿಸಿ.'));
      return;
    }
    if (password.length < 6) {
      setFormError(say('Use a password of at least 6 characters.', 'ಕನಿಷ್ಠ 6 ಅಕ್ಷರಗಳ ಪಾಸ್‍ವರ್ಡ್ ಬಳಸಿ.'));
      return;
    }
    if (intent === 'signup' && !name.trim()) {
      setFormError(say('Enter your full name.', 'ನಿಮ್ಮ ಪೂರ್ಣ ಹೆಸರು ನಮೂದಿಸಿ.'));
      return;
    }
    if (mode === 'demo') {
      setFormError(t(lang, 'cloudUnavailable'));
      return;
    }

    try {
      if (intent === 'signin') await signIn(email.trim(), password);
      else await signUp(email.trim(), password, name.trim());
      setWaitingForUser(true);
    } catch {
      // Detailed failure text is written to authError by the context.
    }
  };

  const enterDemo = (role: 'student' | 'admin') => {
    setFormError(null);
    signInDemo(role);
    navigate(role === 'admin' ? '/admin' : '/dashboard', { replace: true });
  };

  const demoStudent = (
    <button type="button" onClick={() => enterDemo('student')} className={`w-full justify-center ${adminIntent ? 'btn-ghost' : 'btn-primary'}`}>
      <GraduationCap size={16} />
      <span>{t(lang, 'demoStudent')}</span>
    </button>
  );
  const demoAdmin = (
    <button type="button" onClick={() => enterDemo('admin')} className={`w-full justify-center ${adminIntent ? 'btn-primary' : 'btn-ghost'}`}>
      <ShieldCheck size={16} />
      <span>{t(lang, 'demoAdmin')}</span>
    </button>
  );

  return (
    <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <PageHeader
        title={t(lang, 'loginTitle')}
        subtitle={t(lang, 'loginSubtitle')}
        action={<Badge tone={mode === 'cloud' ? 'emerald' : 'amber'}>{t(lang, mode === 'cloud' ? 'cloudMode' : 'demoMode')}</Badge>}
      />

      {adminIntent && (
        <div role="note" className="mb-6 flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50/80 px-4 py-3 text-sm text-amber-900 dark:border-amber-400/25 dark:bg-amber-400/10 dark:text-amber-100">
          <ShieldCheck size={18} className="mt-0.5 shrink-0" />
          <div>
            <p className="font-semibold">{t(lang, 'adminOnly')}</p>
            <p className="mt-1 text-xs leading-relaxed">
              {say(
                'Use the demo administrator button below, or sign in with an account that has administrator access.',
                'ಕೆಳಗಿನ ಡೆಮೊ ನಿರ್ವಾಹಕ ಬಟನ್ ಬಳಸಿ, ಅಥವಾ ನಿರ್ವಾಹಕ ಪ್ರವೇಶವಿರುವ ಖಾತೆಯಿಂದ ಸೈನ್ ಇನ್ ಮಾಡಿ.',
              )}
            </p>
          </div>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-[1.05fr_.95fr]">
        <Card>
          <div className="mb-5 flex gap-2 border-b border-slate-200 dark:border-white/10" role="tablist" aria-label={t(lang, 'loginTitle')}>
            <button
              type="button"
              role="tab"
              aria-selected={intent === 'signin'}
              onClick={() => { setIntent('signin'); setFormError(null); }}
              className={`flex items-center gap-2 px-3 py-2.5 text-sm font-semibold transition ${intent === 'signin' ? 'border-b-2 border-indigo-600 text-indigo-600 dark:border-indigo-400 dark:text-indigo-300' : 'text-muted hover:text-main'}`}
            >
              <LogIn size={15} />{t(lang, 'signIn')}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={intent === 'signup'}
              onClick={() => { setIntent('signup'); setFormError(null); }}
              className={`flex items-center gap-2 px-3 py-2.5 text-sm font-semibold transition ${intent === 'signup' ? 'border-b-2 border-indigo-600 text-indigo-600 dark:border-indigo-400 dark:text-indigo-300' : 'text-muted hover:text-main'}`}
            >
              <UserPlus size={15} />{t(lang, 'signUp')}
            </button>
          </div>

          {mode === 'demo' && (
            <p role="note" className="mb-5 flex items-start gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs leading-relaxed text-muted dark:border-white/10 dark:bg-white/5">
              <CloudOff size={15} className="mt-0.5 shrink-0" />
              <span>{t(lang, 'cloudUnavailable')} {say('Use a local demo account instead.', 'ಬದಲಾಗಿ ಸ್ಥಳೀಯ ಡೆಮೊ ಖಾತೆ ಬಳಸಿ.')}</span>
            </p>
          )}

          <form onSubmit={(event) => { void submit(event); }} className="space-y-4" noValidate>
            {intent === 'signup' && (
              <div>
                <label className="field-label" htmlFor="auth-name">{t(lang, 'fullName')}</label>
                <input
                  id="auth-name"
                  className="input-base"
                  type="text"
                  autoComplete="name"
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  placeholder={say('Your name', 'ನಿಮ್ಮ ಹೆಸರು')}
                  aria-invalid={Boolean(formError) && !name.trim()}
                />
              </div>
            )}
            <div>
              <label className="field-label" htmlFor="auth-email">{t(lang, 'email')}</label>
              <input
                id="auth-email"
                className="input-base"
                type="email"
                inputMode="email"
                autoComplete="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="name@example.com"
                aria-invalid={Boolean(formError) && !email.trim()}
              />
            </div>
            <div>
              <label className="field-label" htmlFor="auth-password">{t(lang, 'password')}</label>
              <input
                id="auth-password"
                className="input-base"
                type="password"
                autoComplete={intent === 'signup' ? 'new-password' : 'current-password'}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="••••••••"
                aria-invalid={Boolean(formError) && password.length < 6}
              />
            </div>

            {shownError && (
              <p role="alert" className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50/70 px-3 py-2.5 text-xs font-medium text-rose-700 dark:border-rose-400/25 dark:bg-rose-400/10 dark:text-rose-200">
                <AlertCircle size={15} className="mt-0.5 shrink-0" />
                <span>{shownError}</span>
              </p>
            )}

            <button type="submit" className="btn-primary w-full justify-center" disabled={authLoading}>
              {authLoading ? <Loader2 size={16} className="animate-spin" /> : intent === 'signin' ? <LogIn size={16} /> : <UserPlus size={16} />}
              <span>{t(lang, intent === 'signin' ? 'signIn' : 'signUp')}</span>
            </button>
          </form>

          <p className="mt-4 text-center text-xs text-muted">
            {intent === 'signin' ? t(lang, 'noAccount') : t(lang, 'haveAccount')}{' '}
            <button
              type="button"
              className="font-semibold text-indigo-600 hover:underline dark:text-indigo-300"
              onClick={() => { setIntent(intent === 'signin' ? 'signup' : 'signin'); setFormError(null); }}
            >
              {t(lang, intent === 'signin' ? 'signUp' : 'signIn')}
            </button>
          </p>
        </Card>

        <div className="space-y-6">
          <Card>
            <h2 className="mb-1 text-lg font-bold text-main">
              {say('Local demo access', 'ಸ್ಥಳೀಯ ಡೆಮೊ ಪ್ರವೇಶ')}
            </h2>
            <p className="mb-5 text-xs leading-relaxed text-muted">
              {say('Choose a sample role to explore the app without an account.', 'ಖಾತೆಯಿಲ್ಲದೆ ಆ್ಯಪ್ ಅನ್ವೇಷಿಸಲು ಮಾದರಿ ಪಾತ್ರವನ್ನು ಆಯ್ಕೆಮಾಡಿ.')}
            </p>
            <div className="space-y-3">
              {adminIntent ? (
                <>
                  {demoAdmin}
                  {demoStudent}
                </>
              ) : (
                <>
                  {demoStudent}
                  {demoAdmin}
                </>
              )}
            </div>
            <p className="mt-5 flex items-start gap-2 rounded-xl border border-indigo-100 bg-indigo-50/60 px-3 py-2.5 text-[11px] leading-relaxed text-indigo-900 dark:border-indigo-400/20 dark:bg-indigo-400/10 dark:text-indigo-100">
              <ShieldCheck size={14} className="mt-0.5 shrink-0" />
              <span>{t(lang, 'demoNote')}</span>
            </p>
          </Card>

          <Card>
            <p className="text-sm leading-relaxed text-muted">
              {say(
                'Your answers and tracked applications stay on this device unless cloud sync is configured and you choose to sign in.',
                'ಕ್ಲೌಡ್ ಸಿಂಕ್ ಕಾನ್ಫಿಗರ್ ಆಗಿ ನೀವು ಸೈನ್ ಇನ್ ಮಾಡುವವರೆಗೆ ನಿಮ್ಮ ಉತ್ತರಗಳು ಮತ್ತು ಅರ್ಜಿಗಳು ಈ ಸಾಧನದಲ್ಲಿಯೇ ಉಳಿಯುತ್ತವೆ.',
              )}
            </p>
            <Link to="/" className="btn-ghost mt-4 !py-2 !text-xs">
              {t(lang, 'back')}
            </Link>
          </Card>
        </div>
      </div>

      <SampleNote lang={lang} className="mt-6" />
    </section>
  );
}
