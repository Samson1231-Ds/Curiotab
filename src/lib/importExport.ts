import type { CustomSiteInput, PriceModel, Site } from '../types/site';
import { exportSitesAsDefaultJson } from './storage';

const VALID_PRICE_MODELS = new Set<PriceModel>([
  'free',
  'freemium',
  'paid',
  'donation',
  'open-source',
]);

/**
 * Parse a single CSV line respecting quoted fields and escaped quotes ("").
 */
function parseCsvLine(line: string): string[] {
  const fields: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (inQuotes) {
      if (ch === '"') {
        if (line[i + 1] === '"') {
          current += '"';
          i += 1;
        } else {
          inQuotes = false;
        }
      } else {
        current += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      fields.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  fields.push(current.trim());
  return fields;
}

function normalizePriceModel(raw?: string): PriceModel | undefined {
  if (!raw) return undefined;
  const clean = raw.trim().toLowerCase() as PriceModel;
  return VALID_PRICE_MODELS.has(clean) ? clean : undefined;
}

function parseTagsValue(raw: unknown): string[] | undefined {
  if (Array.isArray(raw)) {
    return raw.map((t) => String(t).trim()).filter(Boolean);
  }
  if (typeof raw === 'string' && raw.trim()) {
    return raw
      .split(/[;|]/)
      .map((t) => t.trim())
      .filter(Boolean);
  }
  return undefined;
}

/**
 * Parse a CSV string into CustomSiteInput[].
 * Supports a header row (name,url,description,category,priceModel,tags,note)
 * or headerless rows in `name,url,category,description` order.
 */
export function parseCsvSites(text: string): {
  inputs: CustomSiteInput[];
  error?: string;
} {
  const lines = text
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);

  if (lines.length === 0) {
    return { inputs: [], error: 'The CSV file is empty.' };
  }

  const firstRow = parseCsvLine(lines[0]).map((h) => h.toLowerCase());
  const hasHeader =
    firstRow.includes('url') ||
    firstRow.includes('name') ||
    firstRow.includes('title');

  const headerMap = new Map<string, number>();
  if (hasHeader) {
    firstRow.forEach((col, idx) => {
      headerMap.set(col, idx);
    });
  }

  const startIndex = hasHeader ? 1 : 0;
  if (startIndex >= lines.length) {
    return { inputs: [], error: 'CSV has a header row but no site rows.' };
  }

  const inputs: CustomSiteInput[] = [];
  for (let i = startIndex; i < lines.length; i += 1) {
    const cols = parseCsvLine(lines[i]);
    if (cols.every((c) => !c)) continue;

    if (hasHeader) {
      const getCol = (...names: string[]): string => {
        for (const n of names) {
          const idx = headerMap.get(n);
          if (idx !== undefined && cols[idx] !== undefined) {
            return cols[idx];
          }
        }
        return '';
      };

      const name = getCol('name', 'title', 'site');
      const url = getCol('url', 'link', 'href');
      const description = getCol('description', 'desc', 'summary');
      const category = getCol('category', 'cat', 'collection');
      const priceModel = normalizePriceModel(getCol('pricemodel', 'price_model', 'price'));
      const tags = parseTagsValue(getCol('tags', 'tag'));
      const note = getCol('note', 'notes');

      inputs.push({
        name: name || url,
        url,
        description: description || undefined,
        category: category || undefined,
        priceModel,
        tags,
        note: note || undefined,
      });
    } else {
      const [name, url, category, description] = cols;
      inputs.push({
        name: name || url || '',
        url: url || '',
        category: category || undefined,
        description: description || undefined,
      });
    }
  }

  return { inputs };
}

/**
 * Parse a JSON string (array of objects or `{ sites: [...] }`) into CustomSiteInput[].
 */
export function parseJsonSites(text: string): {
  inputs: CustomSiteInput[];
  error?: string;
} {
  try {
    const parsed = JSON.parse(text);
    const list = Array.isArray(parsed) ? parsed : parsed?.sites;
    if (!Array.isArray(list)) {
      return {
        inputs: [],
        error: 'JSON must be an array of site objects or an object with a "sites" array.',
      };
    }

    const inputs: CustomSiteInput[] = list
      .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
      .map((item) => ({
        name: String(item.name ?? item.title ?? ''),
        url: String(item.url ?? item.link ?? ''),
        description: item.description ? String(item.description) : undefined,
        category: item.category ? String(item.category) : undefined,
        priceModel: normalizePriceModel(
          item.priceModel ? String(item.priceModel) : undefined,
        ),
        tags: parseTagsValue(item.tags),
        note: item.note ? String(item.note) : undefined,
        screenshot: item.screenshot ? String(item.screenshot) : undefined,
      }));

    return { inputs };
  } catch {
    return { inputs: [], error: 'Could not parse JSON. Check syntax and try again.' };
  }
}

/**
 * Auto-detect CSV vs JSON by filename or content and parse into CustomSiteInput[].
 */
export function parseImportDocument(
  text: string,
  filename?: string,
): { inputs: CustomSiteInput[]; format: 'json' | 'csv'; error?: string } {
  const lowerName = (filename ?? '').toLowerCase();
  const trimmed = text.trim();

  const looksLikeJson =
    lowerName.endsWith('.json') ||
    trimmed.startsWith('{') ||
    trimmed.startsWith('[');

  if (looksLikeJson) {
    const res = parseJsonSites(text);
    return { ...res, format: 'json' };
  }

  const res = parseCsvSites(text);
  return { ...res, format: 'csv' };
}

function escapeCsvCell(value: string): string {
  if (/[",\n\r]/.test(value)) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

export function exportSitesAsCsv(sites: Site[]): string {
  const header = ['name', 'url', 'description', 'category', 'priceModel', 'tags', 'note'];
  const rows = sites.map((s) =>
    [
      s.name,
      s.url,
      s.description,
      s.category,
      s.priceModel,
      s.tags.join(';'),
      s.note ?? '',
    ]
      .map(escapeCsvCell)
      .join(','),
  );
  return [header.join(','), ...rows].join('\n');
}

export function downloadTextFile(filename: string, content: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

export function downloadSitesBackup(sites: Site[], format: 'json' | 'csv' = 'json'): void {
  const date = new Date().toISOString().slice(0, 10);
  if (format === 'csv') {
    downloadTextFile(`curiotab-sites-${date}.csv`, exportSitesAsCsv(sites), 'text/csv;charset=utf-8');
  } else {
    downloadTextFile(
      `curiotab-sites-${date}.json`,
      exportSitesAsDefaultJson(sites),
      'application/json',
    );
  }
}

export const IMPORT_CSV_SAMPLE = `name,url,description,category,priceModel,tags,note
Excalidraw,https://excalidraw.com,Virtual whiteboard for sketching diagrams,dev-design,open-source,whiteboard;diagram,Great for quick wireframes
Ray.so,https://ray.so,Create beautiful images of code snippets,utilities,free,code;snippets,`;

export const IMPORT_JSON_SAMPLE = `[
  {
    "name": "Excalidraw",
    "url": "https://excalidraw.com",
    "description": "Virtual whiteboard for sketching diagrams",
    "category": "dev-design",
    "priceModel": "open-source",
    "tags": ["whiteboard", "diagram"]
  }
]`;
