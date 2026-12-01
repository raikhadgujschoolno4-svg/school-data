import type { SheetErrorState } from '../types/school';

export const DEFAULT_SPREADSHEET_ID = '1ncVgKRRo-OT4Z6Dlr6nlaCXVeSwbd4BK9UUPiQn7STA';

export interface RawSpreadsheetTab {
  sheetId: number;
  title: string;
  values: string[][];
}

export interface RawSpreadsheetResponse {
  spreadsheetId: string;
  spreadsheetTitle: string;
  sourceMode: 'oauth' | 'public';
  tabs: RawSpreadsheetTab[];
  fetchedAt: string;
}

interface CacheEntry {
  data: RawSpreadsheetResponse;
  expiresAt: number;
}

const CACHE_TTL_MS = 2 * 60 * 1000; // 2 minutes sensible cache
const memoryCache = new Map<string, CacheEntry>();

export class SpreadsheetFetchError extends Error {
  public readonly state: SheetErrorState;

  constructor(state: SheetErrorState) {
    super(state.messageGu);
    this.state = state;
  }
}

function escapeSheetTitleForRange(title: string): string {
  const escaped = title.replace(/'/g, "''");
  return `'${escaped}'`;
}

export function clearSpreadsheetCache(spreadsheetId?: string) {
  if (spreadsheetId) {
    memoryCache.delete(spreadsheetId);
  } else {
    memoryCache.clear();
  }
}

export async function fetchSpreadsheetData(
  spreadsheetId: string,
  accessToken: string | null,
  options: { forceRefresh?: boolean } = {}
): Promise<RawSpreadsheetResponse> {
  if (!options.forceRefresh) {
    const cached = memoryCache.get(spreadsheetId);
    if (cached && cached.expiresAt > Date.now()) {
      return cached.data;
    }
  }

  if (!navigator.onLine) {
    throw new SpreadsheetFetchError({
      code: 'NETWORK_ERROR',
      titleGu: 'ઇન્ટરનેટ કનેક્શન ઉપલબ્ધ નથી',
      messageGu: 'કૃપા કરીને તમારું ઇન્ટરનેટ કનેક્શન તપાસો અને ફરીથી પ્રયાસ કરો.',
    });
  }

  if (accessToken) {
    const data = await fetchViaSheetsApi(spreadsheetId, accessToken);
    memoryCache.set(spreadsheetId, {
      data,
      expiresAt: Date.now() + CACHE_TTL_MS,
    });
    return data;
  }

  // Attempt read-only public gviz probe only when no OAuth token is present
  try {
    const publicData = await fetchPublicSpreadsheetProbe(spreadsheetId);
    memoryCache.set(spreadsheetId, {
      data: publicData,
      expiresAt: Date.now() + CACHE_TTL_MS,
    });
    return publicData;
  } catch (err) {
    if (err instanceof SpreadsheetFetchError) {
      throw err;
    }
    throw new SpreadsheetFetchError({
      code: 'AUTH_REQUIRED',
      titleGu: 'Google Sheets જોડાણ જરૂરી છે',
      messageGu:
        'આ સ્પ્રેડશીટ ખાનગી (Private) છે. વાસ્તવિક શાળા અને વિદ્યાર્થી માહિતી જોવા માટે Google Sheets સાથે જોડાઓ.',
    });
  }
}

async function fetchViaSheetsApi(
  spreadsheetId: string,
  accessToken: string
): Promise<RawSpreadsheetResponse> {
  let metaRes: Response;
  try {
    metaRes = await fetch(
      `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(
        spreadsheetId
      )}?fields=properties.title,sheets.properties(sheetId,title,index)`,
      {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      }
    );
  } catch (err) {
    throw new SpreadsheetFetchError({
      code: 'NETWORK_ERROR',
      titleGu: 'નેટવર્ક સમસ્યા',
      messageGu: 'Google Sheets સર્વર સાથે સંપર્ક થઈ શક્યો નથી. ઇન્ટરનેટ કનેક્શન તપાસો.',
      detail: err instanceof Error ? err.message : undefined,
    });
  }

  if (metaRes.status === 401) {
    throw new SpreadsheetFetchError({
      code: 'AUTH_REQUIRED',
      titleGu: 'સત્ર સમાપ્ત થયું છે',
      messageGu: 'Google Sheets એક્સેસ ટોકન સમાપ્ત થયો છે. કૃપા કરીને ફરીથી Google સાથે જોડાઓ.',
    });
  }

  if (metaRes.status === 403) {
    const errBody = await metaRes.text().catch(() => '');
    throw new SpreadsheetFetchError({
      code: 'FORBIDDEN',
      titleGu: 'સ્પ્રેડશીટ વાંચવાની પરવાનગી નથી',
      messageGu:
        'તમારા Google એકાઉન્ટને આ સ્પ્રેડશીટ જોવાની પરવાનગી નથી. કૃપા કરીને સ્પ્રેડશીટ માલિક પાસેથી "Viewer" પરવાનગી મેળવો અથવા યોગ્ય એકાઉન્ટથી જોડાઓ.',
      detail: errBody,
    });
  }

  if (metaRes.status === 404) {
    throw new SpreadsheetFetchError({
      code: 'NOT_FOUND',
      titleGu: 'સ્પ્રેડશીટ મળી નથી',
      messageGu: 'આપેલ Spreadsheet ID Google Drive પર ઉપલબ્ધ નથી અથવા કાઢી નાખવામાં આવી છે.',
    });
  }

  if (!metaRes.ok) {
    const errText = await metaRes.text().catch(() => '');
    throw new SpreadsheetFetchError({
      code: 'API_ERROR',
      titleGu: 'Google Sheets ડેટા લાવવામાં ભૂલ',
      messageGu: `Google Sheets API માંથી ભૂલ આવી (Status ${metaRes.status}).`,
      detail: errText,
    });
  }

  const metaJson = (await metaRes.json()) as {
    properties?: { title?: string };
    sheets?: Array<{
      properties?: { sheetId?: number; title?: string; index?: number };
    }>;
  };

  const spreadsheetTitle = metaJson.properties?.title || 'શાળાની માહિતી સ્પ્રેડશીટ';
  const sheetProps = (metaJson.sheets || [])
    .map((s) => s.properties)
    .filter((p): p is { sheetId?: number; title: string; index?: number } => Boolean(p?.title));

  if (sheetProps.length === 0) {
    return {
      spreadsheetId,
      spreadsheetTitle,
      sourceMode: 'oauth',
      tabs: [],
      fetchedAt: new Date().toISOString(),
    };
  }

  const rangesQuery = sheetProps
    .map((p) => `ranges=${encodeURIComponent(escapeSheetTitleForRange(p.title))}`)
    .join('&');

  const valuesRes = await fetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(
      spreadsheetId
    )}/values:batchGet?${rangesQuery}&valueRenderOption=FORMATTED_VALUE&dateTimeRenderOption=FORMATTED_STRING`,
    {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    }
  );

  if (!valuesRes.ok) {
    const errText = await valuesRes.text().catch(() => '');
    throw new SpreadsheetFetchError({
      code: 'API_ERROR',
      titleGu: 'શીટનો ડેટા વાંચવામાં ભૂલ',
      messageGu: 'વર્કશીટ ટેબ્સમાંથી પંક્તિઓ વાંચી શકાઈ નથી. કૃપા કરીને ફરી પ્રયાસ કરો.',
      detail: errText,
    });
  }

  const valuesJson = (await valuesRes.json()) as {
    valueRanges?: Array<{ range?: string; values?: string[][] }>;
  };

  const valueRanges = valuesJson.valueRanges || [];
  const tabs: RawSpreadsheetTab[] = sheetProps.map((prop, index) => ({
    sheetId: prop.sheetId ?? index,
    title: prop.title,
    values: (valueRanges[index]?.values || []).map((row) =>
      row.map((cell) => (cell === null || cell === undefined ? '' : String(cell)))
    ),
  }));

  return {
    spreadsheetId,
    spreadsheetTitle,
    sourceMode: 'oauth',
    tabs,
    fetchedAt: new Date().toISOString(),
  };
}

async function fetchPublicSpreadsheetProbe(
  spreadsheetId: string
): Promise<RawSpreadsheetResponse> {
  const url = `https://docs.google.com/spreadsheets/d/${encodeURIComponent(
    spreadsheetId
  )}/gviz/tq?tqx=out:json`;

  const res = await fetch(url);
  if (res.status === 401 || res.status === 403 || res.redirected) {
    throw new SpreadsheetFetchError({
      code: 'AUTH_REQUIRED',
      titleGu: 'Google Sheets જોડાણ જરૂરી છે',
      messageGu:
        'આ સ્પ્રેડશીટ ખાનગી છે. તમારી શાળાનો વાસ્તવિક ડેટા સુરક્ષિત રીતે વાંચવા માટે નીચેના બટન દ્વારા Google Sheets સાથે જોડાઓ.',
    });
  }

  if (!res.ok) {
    throw new SpreadsheetFetchError({
      code: 'AUTH_REQUIRED',
      titleGu: 'Google Sheets જોડાણ જરૂરી છે',
      messageGu: 'સ્પ્રેડશીટ વાંચવા માટે Google Sheets પરવાનગી જરૂરી છે.',
    });
  }

  const text = await res.text();
  if (!text.includes('google.visualization.Query.setResponse')) {
    throw new SpreadsheetFetchError({
      code: 'AUTH_REQUIRED',
      titleGu: 'Google Sheets જોડાણ જરૂરી છે',
      messageGu: 'આ સ્પ્રેડશીટ વાંચવા માટે Google એકાઉન્ટ વડે જોડાણ જરૂરી છે.',
    });
  }

  const jsonStart = text.indexOf('{');
  const jsonEnd = text.lastIndexOf('}');
  const parsed = JSON.parse(text.slice(jsonStart, jsonEnd + 1)) as {
    table?: {
      cols?: Array<{ label?: string }>;
      rows?: Array<{ c?: Array<{ v?: unknown; f?: string } | null> }>;
    };
  };

  const cols = (parsed.table?.cols || []).map((c) => c.label || '');
  const rows = (parsed.table?.rows || []).map((r) =>
    (r.c || []).map((cell) => {
      if (!cell) return '';
      if (cell.f !== undefined && cell.f !== null) return String(cell.f);
      if (cell.v !== undefined && cell.v !== null) return String(cell.v);
      return '';
    })
  );

  const values: string[][] = cols.some((c) => c.trim().length > 0) ? [cols, ...rows] : rows;

  return {
    spreadsheetId,
    spreadsheetTitle: 'શાળાની માહિતી સ્પ્રેડશીટ',
    sourceMode: 'public',
    tabs: [
      {
        sheetId: 0,
        title: 'Sheet1',
        values,
      },
    ],
    fetchedAt: new Date().toISOString(),
  };
}
