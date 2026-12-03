import { useEffect, useMemo, useState, type ReactNode } from 'react';
import {
  ArrowUpRight,
  Bookmark,
  CalendarClock,
  Check,
  CheckCircle2,
  ExternalLink,
  HelpCircle,
  Lightbulb,
  Printer,
  RotateCcw,
  XCircle,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { DOCUMENTS } from '../data/schemes';
import { assess, groupAssessments } from '../engine/eligibility';
import { daysUntil, deadlineStatus } from '../engine/matcher';
import { t } from '../i18n/ui';
import type {
  Bio,
  Category,
  EducationLevel,
  EligibilityAssessment,
  EligibilityCategory,
  Gender,
  Lang,
  Scheme,
  StudentProfile,
  Stream,
} from '../types';
import {
  Badge,
  Card,
  EmptyState,
  Modal,
  PageHeader,
  ProgressBar,
  SampleNote,
  StatCard,
  Tabs,
} from './ui';

type FieldKey =
  | 'fullName'
  | 'mobile'
  | 'state'
  | 'district'
  | 'category'
  | 'gender'
  | 'educationLevel'
  | 'course'
  | 'stream'
  | 'yearOfStudy'
  | 'marksObtained'
  | 'marksMaximum'
  | 'annualIncome'
  | 'rural'
  | 'farmerChild'
  | 'labourFamily'
  | 'hosteller'
  | 'minority'
  | 'pwd';

type FlagKey = 'rural' | 'farmerChild' | 'labourFamily' | 'hosteller' | 'minority' | 'pwd';
type NumericKey = 'annualIncome' | 'yearOfStudy' | 'marksObtained' | 'marksMaximum';
type Errors = Partial<Record<FieldKey, string>>;
type AssessmentRow = { scheme: Scheme; assessment: EligibilityAssessment };

const STEP_KEYS = ['stepBasics', 'stepEducation', 'stepFinance', 'stepConditions', 'stepReview'] as const;
const CATEGORIES: Category[] = ['SC', 'ST', 'OBC-1', 'OBC-2A', 'OBC-2B', 'OBC-3A', 'OBC-3B', 'General'];
const LEVELS: EducationLevel[] = ['school', 'diploma', 'ug', 'pg', 'phd'];
const STREAMS: Stream[] = ['engineering', 'science', 'commerce', 'arts', 'other'];
const GENDERS: Gender[] = ['female', 'male', 'other'];
const FLAGS: Array<{ key: FlagKey; labelKey: string }> = [
  { key: 'rural', labelKey: 'fieldRural' },
  { key: 'farmerChild', labelKey: 'fieldFarmer' },
  { key: 'labourFamily', labelKey: 'fieldLabour' },
  { key: 'hosteller', labelKey: 'fieldHosteller' },
  { key: 'minority', labelKey: 'fieldMinority' },
  { key: 'pwd', labelKey: 'fieldPwd' },
];
const STATES: Array<{ value: string; label: Bio }> = [
  { value: 'Karnataka', label: { en: 'Karnataka', kn: 'ಕರ್ನಾಟಕ' } },
  { value: 'Andhra Pradesh', label: { en: 'Andhra Pradesh', kn: 'ಆಂಧ್ರಪ್ರದೇಶ' } },
  { value: 'Assam', label: { en: 'Assam', kn: 'ಅಸ್ಸಾಂ' } },
  { value: 'Bihar', label: { en: 'Bihar', kn: 'ಬಿಹಾರ' } },
  { value: 'Delhi', label: { en: 'Delhi', kn: 'ದೆಹಲಿ' } },
  { value: 'Gujarat', label: { en: 'Gujarat', kn: 'ಗುಜರಾತ್' } },
  { value: 'Haryana', label: { en: 'Haryana', kn: 'ಹರಿಯಾಣ' } },
  { value: 'Kerala', label: { en: 'Kerala', kn: 'ಕೇರಳ' } },
  { value: 'Madhya Pradesh', label: { en: 'Madhya Pradesh', kn: 'ಮಧ್ಯಪ್ರದೇಶ' } },
  { value: 'Maharashtra', label: { en: 'Maharashtra', kn: 'ಮಹಾರಾಷ್ಟ್ರ' } },
  { value: 'Odisha', label: { en: 'Odisha', kn: 'ಒಡಿಶಾ' } },
  { value: 'Punjab', label: { en: 'Punjab', kn: 'ಪಂಜಾಬ್' } },
  { value: 'Rajasthan', label: { en: 'Rajasthan', kn: 'ರಾಜಸ್ಥಾನ' } },
  { value: 'Tamil Nadu', label: { en: 'Tamil Nadu', kn: 'ತಮಿಳುನಾಡು' } },
  { value: 'Telangana', label: { en: 'Telangana', kn: 'ತೆಲಂಗಾಣ' } },
  { value: 'Uttar Pradesh', label: { en: 'Uttar Pradesh', kn: 'ಉತ್ತರಪ್ರದೇಶ' } },
  { value: 'West Bengal', label: { en: 'West Bengal', kn: 'ಪಶ್ಚಿಮ ಬಂಗಾಳ' } },
  { value: 'Other', label: { en: 'Other', kn: 'ಇತರ' } },
];
const INCOME_PRESETS = [50000, 100000, 150000, 200000, 300000, 500000];
const FIELD_STEP: Record<FieldKey, number> = {
  fullName: 0, mobile: 0, state: 0, district: 0, category: 0, gender: 0,
  educationLevel: 1, course: 1, stream: 1, yearOfStudy: 1, marksObtained: 1, marksMaximum: 1,
  annualIncome: 2,
  rural: 3, farmerChild: 3, labourFamily: 3, hosteller: 3, minority: 3, pwd: 3,
};
const REVIEW_GROUPS: Array<{ titleKey: string; fields: FieldKey[] }> = [
  { titleKey: 'stepBasics', fields: ['fullName', 'mobile', 'state', 'district', 'category', 'gender'] },
  { titleKey: 'stepEducation', fields: ['educationLevel', 'course', 'stream', 'yearOfStudy', 'marksObtained', 'marksMaximum'] },
  { titleKey: 'stepFinance', fields: ['annualIncome'] },
  { titleKey: 'stepConditions', fields: FLAGS.map((flag) => flag.key) },
];

const langText = (lang: Lang, en: string, kn: string) => (lang === 'kn' ? kn : en);
const bioText = (lang: Lang, bio: Bio) => (lang === 'kn' ? bio.kn : bio.en);
const statusLabel = (lang: Lang, status: string) =>
  status === 'OPEN'
    ? t(lang, 'open')
    : status === 'CLOSING SOON'
      ? t(lang, 'closingSoonPill')
      : t(lang, 'closed');
const statusTone = (status: string) =>
  status === 'OPEN' ? 'emerald' : status === 'CLOSING SOON' ? 'amber' : 'slate';

export function Eligibility() {
  const {
    lang, profile, setProfile, schemes, savedIds, toggleSave,
    applications, addApplication, recordView,
  } = useApp();

  const [step, setStep] = useState(0);
  const [maxVisited, setMaxVisited] = useState(0);
  const [errors, setErrors] = useState<Errors>({});
  const [highlight, setHighlight] = useState<FieldKey | null>(null);
  const [showResults, setShowResults] = useState(false);
  const [tab, setTab] = useState<EligibilityCategory>('eligible');
  const [confirmRestart, setConfirmRestart] = useState(false);

  const B = (en: string, kn: string) => langText(lang, en, kn);
  const yes = B('Yes', 'ಹೌದು');
  const no = B('No', 'ಇಲ್ಲ');
  const notAnswered = B('Not answered', 'ಉತ್ತರಿಸಲಾಗಿಲ್ಲ');
  const notProvided = B('Not provided', 'ನೀಡಲಾಗಿಲ್ಲ');

  const labels: Record<FieldKey, string> = {
    fullName: t(lang, 'fieldFullName'),
    mobile: t(lang, 'fieldMobile'),
    state: t(lang, 'fieldState'),
    district: t(lang, 'fieldDistrict'),
    category: t(lang, 'fieldCategory'),
    gender: t(lang, 'fieldGender'),
    educationLevel: t(lang, 'fieldEducationLevel'),
    course: t(lang, 'fieldCourse'),
    stream: t(lang, 'fieldStream'),
    yearOfStudy: t(lang, 'fieldYear'),
    marksObtained: t(lang, 'fieldMarks'),
    marksMaximum: t(lang, 'fieldMaxMarks'),
    annualIncome: t(lang, 'fieldIncome'),
    rural: t(lang, 'fieldRural'),
    farmerChild: t(lang, 'fieldFarmer'),
    labourFamily: t(lang, 'fieldLabour'),
    hosteller: t(lang, 'fieldHosteller'),
    minority: t(lang, 'fieldMinority'),
    pwd: t(lang, 'fieldPwd'),
  };
  const levelText: Record<EducationLevel, string> = {
    school: B('School', 'ಶಾಲೆ'),
    diploma: B('Diploma', 'ಡಿಪ್ಲೊಮಾ'),
    ug: B('Undergraduate', 'ಪದವಿ'),
    pg: B('Postgraduate', 'ಸ್ನಾತಕೋತ್ತರ'),
    phd: B('PhD / Research', 'ಪಿಎಚ್‍ಡಿ / ಸಂಶೋಧನೆ'),
  };
  const genderText: Record<Gender, string> = {
    female: B('Female', 'ಹುಡುಗಿ'),
    male: B('Male', 'ಹುಡುಗ'),
    other: B('Other', 'ಇತರ'),
  };

  const rows = useMemo<AssessmentRow[]>(
    () => schemes.map((scheme) => ({ scheme, assessment: assess(scheme, profile) })),
    [schemes, profile],
  );
  const grouped = useMemo(() => groupAssessments(rows.map((row) => row.assessment)), [rows]);
  const visibleRows = grouped[tab]
    .map((item) => rows.find((row) => row.scheme.id === item.schemeId) ?? null)
    .filter((row): row is AssessmentRow => row !== null);

  // Focus the edited or first invalid field; scroll it into view on small screens.
  useEffect(() => {
    const key = highlight ?? (Object.keys(errors)[0] as FieldKey | undefined);
    if (!key || showResults) return;
    const block = document.getElementById(`field-${key}`);
    const control = document.getElementById(`input-${key}`);
    (control ?? block)?.focus();
    block?.scrollIntoView({ block: 'center', behavior: 'smooth' });
  }, [highlight, errors, step, showResults]);

  const setField = <K extends FieldKey>(key: K, value: StudentProfile[K]) => {
    setProfile((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => {
      if (!prev[key]) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });
    setHighlight((prev) => (prev === key ? null : prev));
  };

  const toggleFlag = (key: FlagKey, value: boolean) => {
    setProfile((prev) => {
      const next = { ...prev };
      if (prev[key] === value) delete next[key];
      else next[key] = value;
      return next;
    });
  };

  const validateStep = (index: number): Errors => {
    const found: Errors = {};
    const required = t(lang, 'validationRequired');
    const numberError = t(lang, 'validationNumber');
    const rangeError = t(lang, 'validationRange');
    const mobile = profile.mobile?.trim();

    if (index === 0) {
      if (!profile.state) found.state = required;
      if (!profile.category) found.category = required;
      if (mobile && !/^\d{10}$/.test(mobile)) found.mobile = t(lang, 'validationMobile');
    }

    if (index === 1) {
      if (!profile.educationLevel) found.educationLevel = required;
      const year = profile.yearOfStudy;
      if (year !== undefined) {
        if (!Number.isFinite(year)) found.yearOfStudy = numberError;
        else if (!Number.isInteger(year) || year < 1 || year > 5) found.yearOfStudy = rangeError;
      }
      const obtained = profile.marksObtained;
      const maximum = profile.marksMaximum;
      if (obtained !== undefined) {
        if (!Number.isFinite(obtained)) found.marksObtained = numberError;
        else if (obtained < 0) found.marksObtained = rangeError;
      }
      if (maximum !== undefined) {
        if (!Number.isFinite(maximum)) found.marksMaximum = numberError;
        else if (maximum <= 0) found.marksMaximum = rangeError;
        else if (obtained !== undefined && obtained > maximum) found.marksMaximum = rangeError;
      }
    }

    if (index === 2) {
      const income = profile.annualIncome;
      if (income === undefined) found.annualIncome = required;
      else if (!Number.isFinite(income)) found.annualIncome = numberError;
      else if (income < 0) found.annualIncome = rangeError;
    }

    return found;
  };

  const focusFirstError = (found: Errors) => {
    const key = (Object.keys(found)[0] as FieldKey | undefined) ?? null;
    if (!key) return;
    const block = document.getElementById(`field-${key}`);
    const control = document.getElementById(`input-${key}`);
    (control ?? block)?.focus();
    block?.scrollIntoView({ block: 'center', behavior: 'smooth' });
  };

  const goToStep = (target: number) => {
    setStep(target);
    setMaxVisited((prev) => Math.max(prev, target));
    setErrors({});
    setHighlight(null);
  };

  const goNext = () => {
    const found = validateStep(step);
    if (Object.keys(found).length) {
      setErrors(found);
      focusFirstError(found);
      return;
    }
    setErrors({});
    goToStep(Math.min(4, step + 1));
  };

  const goBack = () => {
    setShowResults(false);
    goToStep(Math.max(0, step - 1));
  };

  const jumpTo = (target: number) => {
    if (target > maxVisited || target === step) {
      if (showResults && target === step) setShowResults(false);
      return;
    }
    if (target > step) {
      for (let index = step; index < target; index += 1) {
        const found = validateStep(index);
        if (Object.keys(found).length) {
          setShowResults(false);
          setStep(index);
          setErrors(found);
          focusFirstError(found);
          return;
        }
      }
    }
    setShowResults(false);
    goToStep(target);
  };

  const editField = (key: FieldKey) => {
    const target = FIELD_STEP[key];
    setShowResults(false);
    setStep(target);
    setMaxVisited((prev) => Math.max(prev, target));
    setErrors({});
    setHighlight(key);
  };

  const submit = () => {
    for (let index = 0; index < 4; index += 1) {
      const found = validateStep(index);
      if (Object.keys(found).length) {
        setStep(index);
        setErrors(found);
        focusFirstError(found);
        return;
      }
    }
    setErrors({});
    setHighlight(null);
    setShowResults(true);
    setTab('eligible');
  };

  const restart = () => {
    setProfile({});
    setStep(0);
    setMaxVisited(0);
    setErrors({});
    setHighlight(null);
    setShowResults(false);
    setTab('eligible');
    setConfirmRestart(false);
  };

  const fieldBlock = (key: FieldKey, control: ReactNode, options?: { htmlFor?: string; hint?: string }) => (
    <div
      id={`field-${key}`}
      tabIndex={-1}
      role="group"
      aria-label={labels[key]}
      aria-invalid={Boolean(errors[key]) || undefined}
      aria-describedby={errors[key] ? `error-${key}` : undefined}
      className={`rounded-xl border px-3 py-3 transition sm:px-4 ${
        highlight === key
          ? 'border-emerald-400 bg-emerald-50/60 ring-2 ring-emerald-400 dark:bg-emerald-400/[0.07]'
          : errors[key]
            ? 'border-rose-200 dark:border-rose-400/20'
            : 'border-slate-200/70 dark:border-white/10'
      }`}
    >
      {options?.htmlFor
        ? <label className="field-label" htmlFor={options.htmlFor}>{labels[key]}</label>
        : <span className="field-label">{labels[key]}</span>}
      {control}
      {options?.hint && <p className="mt-2 text-[11px] leading-relaxed text-muted">{options.hint}</p>}
      {errors[key] && (
        <p id={`error-${key}`} role="alert" className="mt-2 text-[11px] font-semibold text-rose-600 dark:text-rose-300">
          {errors[key]}
        </p>
      )}
    </div>
  );

  const numberInput = (key: NumericKey, min: number, max?: number) => (
    <input
      id={`input-${key}`}
      type="number"
      inputMode="numeric"
      min={min}
      max={max}
      step={key === 'annualIncome' ? 'any' : 1}
      value={profile[key] ?? ''}
      onChange={(event) => {
        const raw = event.target.value;
        setField(key, raw === '' ? undefined : Number(raw));
      }}
      aria-invalid={Boolean(errors[key])}
      aria-describedby={errors[key] ? `error-${key}` : undefined}
      className={`input-base ${errors[key] ? '!border-rose-400' : ''}`}
    />
  );

  const chipGroup = <T extends string>(
    key: FieldKey,
    values: readonly T[],
    current: T | undefined,
    onPick: (value: T) => void,
    display: (value: T) => string,
  ) => (
    <div className="flex flex-wrap gap-2" role="group" aria-label={labels[key]}>
      {values.map((value, index) => {
        const active = current === value;
        return (
          <button
            key={value}
            type="button"
            id={index === 0 ? `input-${key}` : undefined}
            aria-pressed={active}
            onClick={() => onPick(value)}
            className={`rounded-full border px-3.5 py-2 text-xs font-semibold transition ${
              active
                ? 'border-indigo-400 bg-indigo-500 text-white shadow-lg shadow-indigo-500/20'
                : 'border-slate-200 bg-white/70 text-slate-600 hover:border-indigo-400/70 dark:border-white/10 dark:bg-white/[0.04] dark:text-slate-300'
            }`}
          >
            {display(value)}
          </button>
        );
      })}
    </div>
  );

  const displayValue = (key: FieldKey): string => {
    const value = profile[key];
    if (value === undefined || value === '') return notProvided;
    if (key === 'annualIncome') return `₹${Number(value).toLocaleString('en-IN')}`;
    if (key === 'rural' || key === 'farmerChild' || key === 'labourFamily' || key === 'hosteller' || key === 'minority' || key === 'pwd') {
      return value ? yes : no;
    }
    if (key === 'educationLevel') return levelText[value as EducationLevel];
    if (key === 'gender') return genderText[value as Gender];
    if (key === 'state') {
      return bioText(lang, STATES.find((item) => item.value === value)?.label ?? { en: String(value), kn: String(value) });
    }
    if (key === 'yearOfStudy' || key === 'marksObtained' || key === 'marksMaximum') return String(value);
    return String(value);
  };

  const renderBasics = () => (
    <div className="grid gap-4 sm:grid-cols-2">
      {fieldBlock('fullName', (
        <input
          id="input-fullName"
          type="text"
          autoComplete="name"
          value={profile.fullName ?? ''}
          onChange={(event) => setField('fullName', event.target.value || undefined)}
          className="input-base"
          placeholder={B('As on your official documents', 'ನಿಮ್ಮ ಅಧಿಕೃತ ದಾಖಲೆಗಳಲ್ಲಿರುವಂತೆ')}
        />
      ), { htmlFor: 'input-fullName' })}
      {fieldBlock('mobile', (
        <input
          id="input-mobile"
          type="tel"
          inputMode="numeric"
          autoComplete="tel"
          value={profile.mobile ?? ''}
          onChange={(event) => setField('mobile', event.target.value || undefined)}
          aria-invalid={Boolean(errors.mobile)}
          aria-describedby={errors.mobile ? 'error-mobile' : undefined}
          className={`input-base ${errors.mobile ? '!border-rose-400' : ''}`}
          placeholder={B('10-digit number', '10 ಅಂಕಿಯ ಸಂಖ್ಯೆ')}
        />
      ), { htmlFor: 'input-mobile' })}
      {fieldBlock('state', (
        <select
          id="input-state"
          value={profile.state ?? ''}
          onChange={(event) => setField('state', event.target.value || undefined)}
          aria-invalid={Boolean(errors.state)}
          aria-describedby={errors.state ? 'error-state' : undefined}
          className={`input-base ${errors.state ? '!border-rose-400' : ''}`}
        >
          <option value="">{B('Select a state', 'ರಾಜ್ಯವನ್ನು ಆಯ್ಕೆಮಾಡಿ')}</option>
          {STATES.map((item) => (
            <option key={item.value} value={item.value}>{bioText(lang, item.label)}</option>
          ))}
        </select>
      ), { htmlFor: 'input-state' })}
      {fieldBlock('district', (
        <input
          id="input-district"
          type="text"
          value={profile.district ?? ''}
          onChange={(event) => setField('district', event.target.value || undefined)}
          className="input-base"
          placeholder={B('District of residence / study', 'ನಿವಾಸ / ಅಧ್ಯಯನದ ಜಿಲ್ಲೆ')}
        />
      ), { htmlFor: 'input-district' })}
      <div className="sm:col-span-2">
        {fieldBlock('category', chipGroup('category', CATEGORIES, profile.category, (value) => setField('category', value), (value) => value))}
      </div>
      <div className="sm:col-span-2">
        {fieldBlock('gender', chipGroup('gender', GENDERS, profile.gender, (value) => setField('gender', value), (value) => genderText[value]))}
      </div>
    </div>
  );

  const renderEducation = () => (
    <div className="grid gap-4 sm:grid-cols-2">
      <div className="sm:col-span-2">
        {fieldBlock('educationLevel', chipGroup('educationLevel', LEVELS, profile.educationLevel, (value) => setField('educationLevel', value), (value) => levelText[value]))}
      </div>
      {fieldBlock('course', (
        <input
          id="input-course"
          type="text"
          value={profile.course ?? ''}
          onChange={(event) => setField('course', event.target.value || undefined)}
          className="input-base"
          placeholder={B('e.g. B.Tech, B.Sc, BA', 'ಉದಾ: ಬಿ.ಟೆಕ್, ಬಿ.ಎಸ್ಸಿ, ಬಿ.ಎ')}
        />
      ), { htmlFor: 'input-course' })}
      <div>
        {fieldBlock('stream', chipGroup('stream', STREAMS, profile.stream, (value) => setField('stream', value), (value) => value))}
      </div>
      {fieldBlock('yearOfStudy', numberInput('yearOfStudy', 1, 5), {
        htmlFor: 'input-yearOfStudy',
        hint: B('Enter a year from 1 to 5.', '1 ರಿಂದ 5 ರ ವರೆಗಿನ ವರ್ಷವನ್ನು ನಮೂದಿಸಿ.'),
      })}
      {fieldBlock('marksObtained', numberInput('marksObtained', 0), { htmlFor: 'input-marksObtained' })}
      {fieldBlock('marksMaximum', numberInput('marksMaximum', 1), {
        htmlFor: 'input-marksMaximum',
        hint: t(lang, 'marksNote'),
      })}
    </div>
  );

  const renderFinance = () => (
    <div className="grid gap-4">
      {fieldBlock('annualIncome', (
        <div>
          <div className="relative">
            <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm font-bold text-slate-400">₹</span>
            <input
              id="input-annualIncome"
              type="number"
              inputMode="numeric"
              min={0}
              step="any"
              value={profile.annualIncome ?? ''}
              onChange={(event) => {
                const raw = event.target.value;
                setField('annualIncome', raw === '' ? undefined : Number(raw));
              }}
              aria-invalid={Boolean(errors.annualIncome)}
              aria-describedby={errors.annualIncome ? 'error-annualIncome' : undefined}
              className={`input-base !pl-7 ${errors.annualIncome ? '!border-rose-400' : ''}`}
              placeholder="0"
            />
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-2" role="group" aria-label={B('Quick income values', 'ತ್ವರಿತ ಆದಾಯ ಮೌಲ್ಯಗಳು')}>
            <span className="text-[11px] font-semibold text-muted">{B('Quick fill:', 'ತ್ವರಿತವಾಗಿ:')}</span>
            {INCOME_PRESETS.map((amount) => (
              <button
                key={amount}
                type="button"
                aria-pressed={profile.annualIncome === amount}
                onClick={() => setField('annualIncome', amount)}
                className={`rounded-full border px-2.5 py-1.5 text-[11px] font-semibold transition ${
                  profile.annualIncome === amount
                    ? 'border-emerald-400 bg-emerald-500 text-white'
                    : 'border-slate-200 bg-white/70 text-slate-600 hover:border-emerald-400 dark:border-white/10 dark:bg-white/[0.04] dark:text-slate-300'
                }`}
              >
                ₹{amount.toLocaleString('en-IN')}
              </button>
            ))}
          </div>
        </div>
      ), {
        htmlFor: 'input-annualIncome',
        hint: B('Annual family income from all sources, before taxes.', 'ಎಲ್ಲಾ ಮೂಲಗಳಿಂದ ವಾರ್ಷಿಕ ಕುಟುಂಬ ಆದಾಯ, ತೆರಿಗೆಗಳ ಮೊದಲು.'),
      })}
    </div>
  );

  const renderConditions = () => (
    <div className="grid gap-4 sm:grid-cols-2">
      {FLAGS.map(({ key, labelKey }) => (
        <div key={key}>
          {fieldBlock(key, (
            <div className="flex flex-wrap items-center gap-2" role="group" aria-label={t(lang, labelKey)}>
              {([true, false] as const).map((value) => {
                const active = profile[key] === value;
                return (
                  <button
                    key={String(value)}
                    type="button"
                    id={value ? `input-${key}` : undefined}
                    aria-pressed={active}
                    aria-label={`${t(lang, labelKey)} — ${value ? yes : no}`}
                    onClick={() => toggleFlag(key, value)}
                    className={`min-w-[4.5rem] rounded-lg border px-3 py-2 text-xs font-semibold transition ${
                      active
                        ? 'border-emerald-400 bg-emerald-500 text-white shadow'
                        : 'border-slate-200 bg-white/70 text-slate-600 hover:border-emerald-400 dark:border-white/10 dark:bg-white/[0.04] dark:text-slate-300'
                    }`}
                  >
                    {active && <Check size={12} className="mr-1 inline" />}
                    {value ? yes : no}
                  </button>
                );
              })}
              <span className={`text-[11px] font-medium ${profile[key] === undefined ? 'text-amber-600 dark:text-amber-300' : 'text-emerald-600 dark:text-emerald-300'}`}>
                {profile[key] === undefined ? notAnswered : profile[key] ? yes : no}
              </span>
            </div>
          ), {
            hint: B('Click the selected answer again to leave it unanswered.', 'ಉತ್ತರಿಸಲಾಗಿಲ್ಲ ಎಂದು ಬಿಡಲು ಆಯ್ಕೆಮಾಡಿದ ಉತ್ತರವನ್ನು ಮತ್ತೆ ಒತ್ತಿರಿ.'),
          })}
        </div>
      ))}
    </div>
  );

  const renderReview = () => (
    <div className="grid gap-5 lg:grid-cols-2">
      <div className="space-y-5">
        {REVIEW_GROUPS.slice(0, 2).map((group) => (
          <section key={group.titleKey} className="rounded-xl border border-slate-200/70 p-4 dark:border-white/10">
            <h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-300">{t(lang, group.titleKey)}</h3>
            <div className="divide-y divide-slate-100 dark:divide-white/5">
              {group.fields.map((key) => (
                <div key={key} className="flex items-start justify-between gap-3 py-2.5">
                  <div className="min-w-0">
                    <p className="text-[11px] text-muted">{labels[key]}</p>
                    <p className={`break-words text-sm font-semibold text-main ${displayValue(key) === notProvided ? 'text-slate-400 dark:text-slate-500' : ''}`}>
                      {displayValue(key)}
                    </p>
                  </div>
                  <button type="button" onClick={() => editField(key)} className="btn-ghost !px-2.5 !py-1.5 !text-[11px]">
                    {t(lang, 'edit')}
                  </button>
                </div>
              ))}
            </div>
          </section>
        ))}
      </div>
      <div className="space-y-5">
        {REVIEW_GROUPS.slice(2).map((group) => (
          <section key={group.titleKey} className="rounded-xl border border-slate-200/70 p-4 dark:border-white/10">
            <h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-300">{t(lang, group.titleKey)}</h3>
            <div className="divide-y divide-slate-100 dark:divide-white/5">
              {group.fields.map((key) => (
                <div key={key} className="flex items-start justify-between gap-3 py-2.5">
                  <div className="min-w-0">
                    <p className="text-[11px] text-muted">{labels[key]}</p>
                    <p className={`break-words text-sm font-semibold text-main ${displayValue(key) === notAnswered || displayValue(key) === notProvided ? 'text-slate-400 dark:text-slate-500' : ''}`}>
                      {displayValue(key)}
                    </p>
                  </div>
                  <button type="button" onClick={() => editField(key)} className="btn-ghost !px-2.5 !py-1.5 !text-[11px]">
                    {t(lang, 'edit')}
                  </button>
                </div>
              ))}
            </div>
          </section>
        ))}
        <p className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50/70 px-3 py-3 text-[11px] leading-relaxed text-amber-800 dark:border-amber-400/20 dark:bg-amber-400/5 dark:text-amber-200">
          <HelpCircle size={14} className="mt-0.5 shrink-0" />
          <span>{B(
            'Unanswered conditions are treated as unknown — they never count as a pass. Answer Yes or No to get a definite result.',
            'ಉತ್ತರಿಸದ ಷರತ್ತುಗಳನ್ನು "ತಿಳಿಯದು" ಎಂದು ಪರಿಗಣಿಸಲಾಗುತ್ತದೆ — ಅವು ಎಂದಿಗೂ ಅರ್ಹತೆಯಾಗಿ ಎಣಿಸಲಾಗುವುದಿಲ್ಲ. ಖಚಿತ ಫಲಿತಾಂಶಕ್ಕಾಗಿ ಹೌದು ಅಥವಾ ಇಲ್ಲ ಎಂದು ಉತ್ತರಿಸಿ.',
          )}</span>
        </p>
      </div>
    </div>
  );

  const conditionList = (title: string, items: Bio[], tone: 'emerald' | 'rose' | 'amber', icon: ReactNode) => {
    if (!items.length) return null;
    return (
      <div className="rounded-xl border border-slate-200/70 p-3 dark:border-white/10">
        <p className={`mb-2 flex items-center gap-1.5 text-[11px] font-bold ${
          tone === 'emerald' ? 'text-emerald-600 dark:text-emerald-300' : tone === 'rose' ? 'text-rose-600 dark:text-rose-300' : 'text-amber-600 dark:text-amber-300'
        }`}>
          {icon}{title}
        </p>
        <ul className="space-y-1.5">
          {items.map((item, index) => (
            <li key={`${item.en}-${index}`} className="flex gap-2 text-[11px] leading-relaxed text-muted">
              <span aria-hidden="true">•</span><span>{bioText(lang, item)}</span>
            </li>
          ))}
        </ul>
      </div>
    );
  };

  const renderResultCard = ({ scheme, assessment }: AssessmentRow) => {
    const saved = savedIds.includes(scheme.id);
    const tracked = applications.find((item) => item.schemeId === scheme.id);
    const status = deadlineStatus(scheme.deadline);
    const days = daysUntil(scheme.deadline);
    const title = lang === 'kn' ? scheme.name_kn : scheme.name;
    const documents = scheme.required_document_ids
      .map((id) => DOCUMENTS[id]?.name)
      .filter((name): name is Bio => Boolean(name));
    const tone = assessment.category === 'eligible' ? 'emerald' : assessment.category === 'ineligible' ? 'rose' : 'amber';

    return (
      <article key={scheme.id} className="glass-card flex h-full flex-col p-5">
        <div className="mb-3 flex flex-wrap items-center gap-1.5">
          <Badge tone={tone}>{t(lang, assessment.category)}</Badge>
          <Badge tone={statusTone(status)}><CalendarClock size={11} />{statusLabel(lang, status)}</Badge>
          <Badge tone="navy">{scheme.provider}</Badge>
        </div>

        <Link
          to={`/schemes/${scheme.id}`}
          onClick={() => recordView(scheme.id)}
          className={`text-left font-sans text-base font-bold leading-snug text-main hover:text-indigo-600 dark:hover:text-indigo-300 ${lang === 'kn' ? 'font-kannada' : ''}`}
        >
          {title}
        </Link>
        <p className={`mt-1 text-[11px] leading-relaxed text-muted ${lang === 'kn' ? 'font-kannada' : ''}`}>
          {lang === 'kn' ? scheme.benefit_summary_kn : scheme.benefit_summary}
        </p>

        <div className="mt-4">
          <div className="mb-1.5 flex items-center justify-between text-[11px] font-semibold text-muted">
            <span>{t(lang, 'matchScore')}</span>
            <span className="font-sans text-sm font-extrabold text-main">{assessment.score}%</span>
          </div>
          <ProgressBar value={assessment.score} tone={assessment.category === 'eligible' ? 'emerald' : 'indigo'} />
        </div>

        <div className="mt-4 grid gap-2 sm:grid-cols-2">
          {conditionList(t(lang, 'reasons'), assessment.met, 'emerald', <CheckCircle2 size={13} />)}
          {conditionList(t(lang, 'unmet'), assessment.unmet, 'rose', <XCircle size={13} />)}
          {conditionList(t(lang, 'needInfo'), assessment.unknown, 'amber', <HelpCircle size={13} />)}
          {conditionList(B('Helpful hints', 'ಸಹಾಯಕ ಸೂಚನೆಗಳು'), assessment.hints, 'amber', <Lightbulb size={13} />)}
        </div>

        {documents.length > 0 && (
          <div className="mt-4 rounded-xl border border-indigo-100 bg-indigo-50/60 p-3 dark:border-indigo-400/15 dark:bg-indigo-400/[0.07]">
            <p className="mb-2 flex items-center gap-1.5 text-[11px] font-bold text-indigo-700 dark:text-indigo-200">
              <Check size={13} />{t(lang, 'documents')}
            </p>
            <ul className="space-y-1">
              {documents.map((doc, index) => (
                <li key={`${doc.en}-${index}`} className="text-[11px] text-muted">• {bioText(lang, doc)}</li>
              ))}
            </ul>
          </div>
        )}

        <div className="mt-4 space-y-1 text-[11px] text-muted">
          <p><span className="font-semibold text-main">{t(lang, 'deadline')}:</span> {scheme.deadline} · {days >= 0 ? `${days} ${t(lang, 'daysLeft')}` : t(lang, 'overdue')}</p>
          <p><span className="font-semibold text-main">{t(lang, 'lastVerified')}:</span> {scheme.last_verified_at}</p>
        </div>

        <div className="mt-auto pt-4">
          <div className="flex flex-wrap gap-2">
            <a href={scheme.official_url} target="_blank" rel="noopener noreferrer" className="btn-ghost !px-2.5 !py-2 !text-[11px]">
              {t(lang, 'officialSource')} <ExternalLink size={12} />
            </a>
            <Link to={`/schemes/${scheme.id}`} onClick={() => recordView(scheme.id)} className="btn-ghost !px-2.5 !py-2 !text-[11px]">
              {t(lang, 'viewDetails')} <ArrowUpRight size={12} />
            </Link>
            <button
              type="button"
              onClick={() => toggleSave(scheme.id)}
              aria-pressed={saved}
              aria-label={saved ? t(lang, 'bookmarked') : t(lang, 'bookmark')}
              className={`btn-ghost !px-2.5 !py-2 !text-[11px] ${saved ? '!border-indigo-300 !text-indigo-600 dark:!text-indigo-300' : ''}`}
            >
              <Bookmark size={13} fill={saved ? 'currentColor' : 'none'} />
              {saved ? t(lang, 'bookmarked') : t(lang, 'bookmark')}
            </button>
          </div>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            {tracked ? (
              <>
                <Badge tone="emerald"><CheckCircle2 size={11} />{tracked.status}</Badge>
                <Link to="/applications" className="text-[11px] font-semibold text-indigo-600 hover:underline dark:text-indigo-300">
                  {B('View in tracker', 'ಟ್ರ್ಯಾಕರ್‍ನಲ್ಲಿ ನೋಡಿ')}
                </Link>
              </>
            ) : (
              <button type="button" onClick={() => addApplication(scheme.id)} className="btn-primary !px-3 !py-2 !text-[11px]">
                {B('Track application', 'ಅರ್ಜಿಯನ್ನು ಟ್ರ್ಯಾಕ್ ಮಾಡಿ')}
              </button>
            )}
          </div>
        </div>
      </article>
    );
  };

  const renderResults = () => (
    <div id="eligibility-results">
      <div className="no-print mb-5 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="section-title">{t(lang, 'resultsTitle')}</h2>
          <p className="mt-1 text-xs text-muted">{t(lang, 'resultsSubtitle')}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => window.print()} className="btn-ghost !py-2 !text-xs">
            <Printer size={14} />{t(lang, 'printResults')}
          </button>
          <button type="button" onClick={() => { setShowResults(false); setErrors({}); }} className="btn-ghost !py-2 !text-xs">
            {t(lang, 'editAnswers')}
          </button>
          <button type="button" onClick={() => setConfirmRestart(true)} className="btn-ghost !py-2 !text-xs">
            <RotateCcw size={14} />{t(lang, 'restart')}
          </button>
        </div>
      </div>

      <div className="no-print mb-6 grid gap-3 sm:grid-cols-3">
        <StatCard label={t(lang, 'eligibleCount')} value={grouped.eligible.length} tone="emerald" icon={<CheckCircle2 size={18} />} />
        <StatCard label={t(lang, 'ineligibleCount')} value={grouped.ineligible.length} tone="amber" icon={<XCircle size={18} />} />
        <StatCard label={t(lang, 'insufficientCount')} value={grouped.insufficient.length} tone="indigo" icon={<HelpCircle size={18} />} />
      </div>

      <div className="no-print">
        <Tabs<EligibilityCategory>
          items={[
            { key: 'eligible', label: t(lang, 'eligible'), count: grouped.eligible.length },
            { key: 'ineligible', label: t(lang, 'ineligible'), count: grouped.ineligible.length },
            { key: 'insufficient', label: t(lang, 'insufficient'), count: grouped.insufficient.length },
          ]}
          value={tab}
          onChange={setTab}
        />
      </div>

      {visibleRows.length ? (
        <div className="grid gap-4 md:grid-cols-2">
          {visibleRows.map(renderResultCard)}
        </div>
      ) : (
        <EmptyState
          lang={lang}
          title={tab === 'ineligible' ? t(lang, 'ineligible') : tab === 'insufficient' ? t(lang, 'insufficient') : t(lang, 'eligible')}
          description={tab === 'ineligible' ? t(lang, 'noIneligible') : tab === 'insufficient' ? t(lang, 'noInsufficient') : B('Complete the five steps to see matched schemes.', 'ಹೊಂದುವ ಯೋಜನೆಗಳನ್ನು ನೋಡಲು ಐದು ಹಂತಗಳನ್ನು ಪೂರ್ಣಗೊಳಿಸಿ.')}
          action={
            <button
              type="button"
              className="btn-ghost no-print"
              onClick={() => { setShowResults(false); editField(tab === 'insufficient' ? 'rural' : 'category'); }}
            >
              {t(lang, 'checkAgain')}
            </button>
          }
        />
      )}

      <SampleNote lang={lang} className="mt-6" />
    </div>
  );

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <PageHeader title={t(lang, 'eligibilityTitle')} subtitle={t(lang, 'eligibilitySubtitle')} />

      <Card>
        <div className={`no-print mb-4 flex flex-wrap items-center justify-between gap-2 ${showResults ? 'hidden' : ''}`}>
          <p className="text-xs font-bold text-indigo-600 dark:text-indigo-300">
            {B('Step', 'ಹಂತ')} {step + 1} {B('of', 'ರ')} 5 · {t(lang, STEP_KEYS[step])}
          </p>
          <span className="text-[11px] font-semibold text-muted">{Math.round(((step + 1) / 5) * 100)}%</span>
        </div>
        <ProgressBar className={`no-print mb-5 ${showResults ? 'hidden' : ''}`} value={((step + 1) / 5) * 100} />

        <nav aria-label={B('Eligibility steps', 'ಅರ್ಹತೆಯ ಹಂತಗಳು')} className={`no-print mb-6 grid grid-cols-2 gap-2 sm:grid-cols-5 ${showResults ? 'hidden' : ''}`}>
          {STEP_KEYS.map((key, index) => (
            <button
              key={key}
              type="button"
              disabled={index > maxVisited}
              aria-current={index === step ? 'step' : undefined}
              onClick={() => jumpTo(index)}
              className={`rounded-xl border px-2 py-2.5 text-center text-[11px] font-semibold transition disabled:cursor-not-allowed disabled:opacity-45 ${
                index === step
                  ? 'border-indigo-500 bg-indigo-600 text-white shadow-lg shadow-indigo-600/20'
                  : 'border-slate-200 bg-white/70 text-slate-600 hover:border-indigo-400 dark:border-white/10 dark:bg-white/[0.04] dark:text-slate-300'
              }`}
            >
              <span className="mr-1 opacity-70">{index + 1}</span>
              {t(lang, key)}
            </button>
          ))}
        </nav>

        {step === 0 && renderBasics()}
        {step === 1 && renderEducation()}
        {step === 2 && renderFinance()}
        {step === 3 && renderConditions()}
        {step === 4 && (showResults ? renderResults() : renderReview())}

        <div className={`no-print mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-5 dark:border-white/10 ${showResults ? 'hidden' : ''}`}>
          <button type="button" onClick={goBack} disabled={step === 0} className="btn-ghost disabled:opacity-45">
            {t(lang, 'back')}
          </button>
          {step < 4 ? (
            <button type="button" onClick={goNext} className="btn-primary">
              {t(lang, 'next')}
            </button>
          ) : (
            <button type="button" onClick={submit} className="btn-navy">
              {t(lang, 'submit')}
            </button>
          )}
        </div>
      </Card>

      <Modal
        open={confirmRestart}
        onClose={() => setConfirmRestart(false)}
        title={t(lang, 'restart')}
        footer={
          <>
            <button type="button" className="btn-ghost" onClick={() => setConfirmRestart(false)}>{t(lang, 'cancel')}</button>
            <button type="button" className="btn-primary" onClick={restart}>{t(lang, 'restart')}</button>
          </>
        }
      >
        <p className="text-sm leading-relaxed text-muted">
          {B(
            'Clear all answers and start again? This removes your saved answers on this device.',
            'ಎಲ್ಲಾ ಉತ್ತರಗಳನ್ನು ಅಳಿಸಿ ಮತ್ತೆ ಪ್ರಾರಂಭಿಸುವುದೇ? ಇದು ಈ ಸಾಧನದಲ್ಲಿನ ನಿಮ್ಮ ಉತ್ತರಗಳನ್ನು ತೆಗೆದುಹಾಕುತ್ತದೆ.',
          )}
        </p>
      </Modal>
    </div>
  );
}
