import { findAllTerms, insertTerm, setTermActiveById, TermRow } from './terms.model.js';

export interface TermResponse {
  termId: number;
  name: string;
  startDate: string;
  endDate: string;
  isActive: boolean;
}

function mapTerm(row: TermRow): TermResponse {
  return {
    termId: Number(row.term_id),
    name: row.name,
    startDate: row.start_date,
    endDate: row.end_date,
    isActive: row.is_active,
  };
}

export async function getAllTerms(): Promise<TermResponse[]> {
  const rows = await findAllTerms();
  return rows.map(mapTerm);
}

export async function addTerm(
  name: string,
  startDate: string,
  endDate: string
): Promise<TermResponse> {
  const row = await insertTerm(name, startDate, endDate);
  return mapTerm(row);
}

export async function activateTerm(termId: number): Promise<TermResponse | null> {
  const row = await setTermActiveById(termId);
  return row ? mapTerm(row) : null;
}
