import { SlidersHorizontal } from 'lucide-react';
import { STRINGS } from '../i18n/translations';
import type { Category, EducationLevel, Gender, Lang, Stream, UserProfile } from '../types';

interface Props {
  lang: Lang;
  profile: UserProfile;
  onChange: (patch: Partial<UserProfile>) => void;
  highlight?: keyof UserProfile | null;
}

const CATEGORIES: Category[] = ['SC', 'ST', 'OBC-1', 'OBC-2A', 'OBC-2B', 'OBC-3A', 'OBC-3B', 'General'];
const LEVELS: EducationLevel[] = ['school', 'diploma', 'ug', 'pg', 'phd'];
const STREAMS: Stream[] = ['engineering', 'science', 'commerce', 'arts'];

export function QuickFilter({ lang, profile, onChange, highlight }: Props) {
  const s = STRINGS[lang];
  const ring = (key: keyof UserProfile) =>
    highlight === key ? 'ring-2 ring-emerald-400 ring-offset-2 ring-offset-transparent' : '';

  const pillRow = <T extends string>(
    values: readonly T[],
    current: T | undefined,
    onPick: (value: T) => void,
    display?: (value: T) => string,
  ) => (
    <div className="flex flex-wrap gap-2">
      {values.map((value) => {
        const active = current === value;
        return (
          <button
            key={value}
            type="button"
            onClick={() => onPick(value)}
            className={`rounded-full border px-3.5 py-2 text-xs font-semibold transition ${
              active
                ? 'border-emerald-400 bg-emerald-500 text-white shadow-lg shadow-emerald-500/20'
                : 'border-slate-200 bg-white/70 text-slate-600 hover:border-emerald-400/70 dark:border-white/10 dark:bg-white/[0.04] dark:text-slate-300'
            }`}
          >
            {display ? display(value) : value}
          </button>
        );
      })}
    </div>
  );

  const flagButtons: Array<{ key: keyof UserProfile; label: string }> = [
    { key: 'rural', label: lang === 'kn' ? 'ಗ್ರಾಮೀಣ' : 'Rural' },
    { key: 'farmerChild', label: lang === 'kn' ? 'ರೈತ ಮಕ್ಕಳು' : 'Farmer family' },
    { key: 'labourFamily', label: lang === 'kn' ? 'ಕಾರ್ಮಿಕ ಕುಟುಂಬ' : 'Labour family' },
    { key: 'hosteller', label: lang === 'kn' ? 'ವಸತಿ ವಿದ್ಯಾರ್ಥಿ' : 'Hosteller' },
    { key: 'minority', label: lang === 'kn' ? 'ಅಲ್ಪಸಂಖ್ಯಾತ' : 'Minority' },
    { key: 'pwd', label: lang === 'kn' ? 'ಅಂಗವಿಕಲ' : 'PwD' },
  ];

  return (
    <div className="glass-card p-5 sm:p-6">
      <div className="mb-5 flex items-center gap-2">
        <SlidersHorizontal size={17} className="text-indigo-500" />
        <h3 className="text-sm font-bold text-main">{s.quickFilterTitle}</h3>
      </div>

      <div className="grid gap-5 md:grid-cols-2">
        <div className={`rounded-xl border border-slate-200/70 p-4 dark:border-white/10 ${ring('annualIncome')}`}>
          <label className="field-label" htmlFor="income-slider">{s.income}</label>
          <div className="mb-3 flex items-baseline gap-2">
            <span className="font-sans text-2xl font-extrabold text-emerald-600 dark:text-emerald-300">
              ₹{(profile.annualIncome ?? 0).toLocaleString('en-IN')}
            </span>
            <span className="text-xs text-muted">{lang === 'kn' ? 'ವಾರ್ಷಿಕ' : 'per year'}</span>
          </div>
          <input
            id="income-slider"
            type="range"
            min={0}
            max={1000000}
            step={10000}
            value={profile.annualIncome ?? 0}
            onChange={(event) => onChange({ annualIncome: Number(event.target.value) })}
            className="w-full"
          />
          <div className="mt-1.5 flex justify-between text-[10px] text-muted">
            <span>₹0</span>
            <span>₹10,00,000</span>
          </div>
        </div>

        <div className={`rounded-xl border border-slate-200/70 p-4 dark:border-white/10 ${ring('category')}`}>
          <span className="field-label">{s.category}</span>
          {pillRow(CATEGORIES, profile.category, (value) => onChange({ category: value }))}
        </div>

        <div className={`rounded-xl border border-slate-200/70 p-4 dark:border-white/10 ${ring('educationLevel')}`}>
          <span className="field-label">{s.education}</span>
          {pillRow(
            LEVELS,
            profile.educationLevel,
            (value) => onChange({ educationLevel: value }),
            (value) => value.toUpperCase(),
          )}
        </div>

        <div className={`rounded-xl border border-slate-200/70 p-4 dark:border-white/10 ${ring('gender')}`}>
          <span className="field-label">{s.gender}</span>
          {pillRow(
            (['female', 'male'] as Gender[]),
            profile.gender,
            (value) => onChange({ gender: value }),
            (value) => (lang === 'kn' ? (value === 'female' ? 'ಹುಡುಗಿ' : 'ಹುಡುಗ') : value === 'female' ? 'Female' : 'Male'),
          )}
          <div className="mt-4">
            <span className="field-label">{s.stream}</span>
            {pillRow(STREAMS, profile.stream, (value) => onChange({ stream: value }))}
          </div>
        </div>
      </div>

      <div className={`mt-5 rounded-xl border border-slate-200/70 p-4 dark:border-white/10 ${ring('hosteller')}`}>
        <span className="field-label">{s.moreDetails}</span>
        <div className="flex flex-wrap gap-2">
          {flagButtons.map(({ key, label }) => {
            const active = profile[key] === true;
            return (
              <button
                key={key}
                type="button"
                onClick={() => onChange({ [key]: !active } as Partial<UserProfile>)}
                className={`rounded-full border px-3.5 py-2 text-xs font-semibold transition ${
                  active
                    ? 'border-indigo-400 bg-indigo-500 text-white shadow'
                    : 'border-slate-200 bg-white/70 text-slate-600 hover:border-indigo-400 dark:border-white/10 dark:bg-white/[0.04] dark:text-slate-300'
                }`}
              >
                {active ? '✓ ' : '+ '}
                {label}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
