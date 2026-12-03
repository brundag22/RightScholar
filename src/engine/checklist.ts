import { DOCUMENTS, OFFICE_ORDER, SCHEMES } from '../data/schemes';
import type { DocOffice, DocRequirement } from '../types';

export interface DocGroup {
  office: DocOffice;
  documents: DocRequirement[];
}

/** Merge documents across selected schemes, then group by issuing office. */
export function buildChecklist(schemeIds: string[], source: typeof SCHEMES = SCHEMES): DocGroup[] {
  const ids = new Set<string>();
  for (const id of schemeIds) {
    const scheme = source.find((item) => item.id === id);
    scheme?.documents.forEach((docId) => ids.add(docId));
  }

  return OFFICE_ORDER.map((office) => ({
    office,
    documents: Array.from(ids)
      .map((id) => DOCUMENTS[id])
      .filter((doc): doc is DocRequirement => Boolean(doc) && doc.office === office)
      .sort((a, b) => a.name.en.localeCompare(b.name.en)),
  })).filter((group) => group.documents.length > 0);
}

export function checklistProgress(groups: DocGroup[], checks: Record<string, boolean>) {
  const documents = groups.flatMap((group) => group.documents);
  const done = documents.filter((doc) => checks[doc.id]).length;
  return {
    done,
    total: documents.length,
    percent: documents.length === 0 ? 0 : Math.round((done / documents.length) * 100),
  };
}
