import { deadlineStatus } from '../engine/matcher';
import type { Lang, MatchResult, Scheme, UserProfile } from '../types';

export interface KnowledgeContext {
  profile: UserProfile;
  results: MatchResult[];
  schemes: Scheme[];
}

export interface KnowledgeAnswer {
  text: string;
  results?: MatchResult[];
  reset?: boolean;
}

const money = (value: number) => `₹${value.toLocaleString('en-IN')}`;

/** Deterministic, context-aware answers derived from curated scheme fields. */
export function answerFollowUp(question: string, context: KnowledgeContext, lang: Lang): KnowledgeAnswer {
  const q = question.toLowerCase();
  const { profile, results, schemes } = context;
  const eligible = results.filter((result) => result.eligible && deadlineStatus(result.scheme.deadline) !== 'CLOSED');
  const kn = lang === 'kn';

  if (/\breset|start over|clear\b/.test(q)) {
    return {
      text: kn ? 'ಪ್ರೊಫೈಲ್ ತೆರವುಗೊಳಿಸಲಾಗಿದೆ. ನಿಮ್ಮ ಬಗ್ಗೆ ಮತ್ತೊಮ್ಮೆ ಹೇಳಿ.' : 'Profile cleared. Tell me about yourself again.',
      reset: true,
    };
  }

  if (/show|list|schemes|eligib|match/.test(q)) {
    return {
      text: eligible.length
        ? kn
          ? `${eligible.length} ಯೋಜನೆಗಳು ಲಭ್ಯವಿದೆ. ಕೆಳಗಿನ ಪಟ್ಟಿ ಪರಿಶೀಲಿಸಿ.`
          : `${eligible.length} schemes match your profile. They are listed below.`
        : kn
          ? 'ಪ್ರಸ್ತುತ ಯಾವುದೇ ಯೋಜನೆ ಸಂಪೂರ್ಣವಾಗಿ ಹೊಂದುವುದಿಲ್ಲ. ವಿವರಗಳನ್ನು ಪರಿಶೀಲಿಸಿ.'
          : 'No scheme is a full match yet. Please review the missing criteria.',
      results: eligible,
    };
  }

  if (/total|sum|benefit|amount|how much/.test(q)) {
    const total = eligible.reduce((sum, result) => sum + result.scheme.benefit_amount, 0);
    return {
      text: kn
        ? `${eligible.length} ಅರ್ಹ ಯೋಜನೆಗಳ ಒಟ್ಟು ಅಂದಾಜು ಪ್ರಯೋಜನ ${money(total)}. ನಿಜವಾದ ಮೊತ್ತವನ್ನು ಅಧಿಕೃತ ಪೋರ್ಟಲ್ ನಿರ್ಧರಿಸುತ್ತದೆ.`
        : `${eligible.length} eligible schemes carry an estimated combined benefit of ${money(total)}. The official portal determines the actual sanctioned amount.`,
    };
  }

  if (/document|certificate|paper|proof/.test(q)) {
    const ids = new Set<string>();
    eligible.forEach((result) => result.scheme.required_document_ids.forEach((id) => ids.add(id)));
    if (ids.size === 0) {
      return { text: kn ? 'ದಾಖಲೆಗಳ ಪಟ್ಟಿಯನ್ನು ರಚಿಸಲು ಮೊದಲು ಅರ್ಹ ಯೋಜನೆ ಆಯ್ಕೆಮಾಡಿ.' : 'Select an eligible scheme first to build a document list.' };
    }
    return {
      text: kn
        ? `ಅಗತ್ಯ ದಾಖಲೆಗಳು (${ids.size}): ${[...ids].join(', ')}. ಸಂಪೂರ್ಣ ಪಟ್ಟಿಯನ್ನು ಡಾಕ್ಯುಮೆಂಟ್ ಚೆಕ್‍ಲಿಸ್ಟ್‍ನಲ್ಲಿ ನೋಡಿ.`
        : `Your matched schemes require ${ids.size} distinct documents: ${[...ids].join(', ')}. The full grouped list is on the Document Checklist page.`,
    };
  }

  if (/renew|renewal|next year/.test(q)) {
    const sample = eligible[0]?.scheme;
    return {
      text: sample
        ? kn
          ? `${sample.name_kn}: ${sample.renewal_rules}`
          : `${sample.name}: ${sample.renewal_rules}`
        : kn
          ? 'ಪ್ರತಿ ವರ್ಷ ಹೊಸ ಬೋನಫೈಡ್, ಅಂಕಪಟ್ಟಿ, ಆದಾಯ ಪ್ರಮಾಣಪತ್ರ ಮತ್ತು ಸಂಸ್ಥೆಯ ಪರಿಶೀಲನೆ ಅಗತ್ಯ.'
          : 'Renewal generally needs a fresh bonafide, marksheet, income certificate and institution verification each academic year.',
    };
  }

  if (/explain|about|what is|details|portal/.test(q)) {
    const match = schemes.find((scheme) => {
      const needle = q.replace(/^(explain|about|what is|details of|tell me about)\s*/, '').trim();
      return needle.length > 2 && (scheme.name.toLowerCase().includes(needle) || q.includes(scheme.id.replace(/-/g, ' ')));
    });
    if (match) {
      return {
        text: kn
          ? `${match.name_kn}: ${match.portal_overview} ಪ್ರಯೋಜನ ${match.benefit_summary_kn}. ಅಧಿಕೃತ ಪೋರ್ಟಲ್: ${match.official_url}`
          : `${match.name}: ${match.portal_overview} Benefit: ${match.benefit_summary}. Official portal: ${match.official_url}`,
      };
    }
  }

  if (/private pg|hostel|day scholar|rent/.test(q)) {
    const hostelScheme = schemes.find((scheme) => scheme.id === 'vidyasiri');
    return {
      text: kn
        ? 'ವಸತಿ ನಿಲಯ ಸ್ಥಿತಿ (hosteller) ಎಂದರೆ ಸಂಸ್ಥೆಯ ಅಧಿಕೃತ ಹಾಸ್ಟೆಲ್‍ನಲ್ಲಿ ವಾಸಿಸುವುದು. ಖಾಸಗಿ PG ಸಾಮಾನ್ಯವಾಗಿ ಅರ್ಹವಲ್ಲ; ವಾರ್ಡನ್ ಸಹಿಯ ಪುರಾವೆ ಅಗತ್ಯ.'
        : 'Hosteller status means residing in an institution-hostel with a warden-signed proof. A private PG is generally not accepted. Check the specific scheme rules on its details page.',
    };
  }

  const income = profile.annualIncome ?? profile.annual_income;
  return {
    text: kn
      ? `ನಿಮ್ಮ ದಾಖಲಾದ ಪ್ರೊಫೈಲ್: ಆದಾಯ ${income === undefined ? 'ನಮೂದಿಸಲಾಗಿಲ್ಲ' : money(income)}, ವರ್ಗ ${profile.category ?? profile.category_code ?? 'ನಮೂದಿಸಲಾಗಿಲ್ಲ'}, ಶಿಕ್ಷಣ ${profile.educationLevel ?? profile.education_level ?? 'ನಮೂದಿಸಲಾಗಿಲ್ಲ'}. ಫಲಿತಾಂಶ, ದಾಖಲೆಗಳು, ನವೀಕರಣ ಅಥವಾ ಯೋಜನೆಯ ಹೆಸರನ್ನು ಕೇಳಿ.`
      : `Your recorded profile: income ${income === undefined ? 'not stated' : money(income)}, category ${profile.category ?? profile.category_code ?? 'not stated'}, education ${profile.educationLevel ?? profile.education_level ?? 'not stated'}. Ask about results, documents, renewal, or a specific scheme.`,
  };
}
