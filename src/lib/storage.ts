import type { CustomSiteInput, PriceModel, Site, UserProfile } from '../types/site';
import { CATEGORIES } from './sites';
import { isValidHttpsUrl, normalizeHttpsUrl, slugify } from './url';

const SAVED_SLUGS_KEY = 'booktab_saved_slugs';
export const CUSTOM_SITES_KEY = 'booktab_custom_sites';
const NOTES_KEY = 'booktab_site_notes';

const PROFILES_KEY = 'curiotab_profiles';
const ACTIVE_PROFILE_KEY = 'curiotab_active_profile';

export function getSavedSlugsKey(profileId: string | null): string {
  return profileId ? `curiotab_saved_${profileId}` : SAVED_SLUGS_KEY;
}

export function getNotesKey(profileId: string | null): string {
  return profileId ? `curiotab_notes_${profileId}` : NOTES_KEY;
}

export function loadSavedSlugs(profileId: string | null = null): string[] {
  try {
    const raw = localStorage.getItem(getSavedSlugsKey(profileId));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x) => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

export function persistSavedSlugs(slugs: string[], profileId: string | null = null): void {
  try {
    localStorage.setItem(
      getSavedSlugsKey(profileId),
      JSON.stringify(Array.from(new Set(slugs))),
    );
  } catch {
    // Ignore storage quota errors
  }
}

export function loadSiteNotes(profileId: string | null = null): Record<string, string> {
  try {
    const raw = localStorage.getItem(getNotesKey(profileId));
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export function persistSiteNotes(
  notes: Record<string, string>,
  profileId: string | null = null,
): void {
  try {
    localStorage.setItem(getNotesKey(profileId), JSON.stringify(notes));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadCustomSites(): Site[] {
  try {
    const raw = localStorage.getItem(CUSTOM_SITES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is Site =>
        Boolean(item && typeof item.slug === 'string' && typeof item.url === 'string'),
    );
  } catch {
    return [];
  }
}

export function persistCustomSites(sites: Site[]): void {
  try {
    localStorage.setItem(CUSTOM_SITES_KEY, JSON.stringify(sites));
  } catch {
    // Ignore storage quota errors
  }
}

function hashPasscode(raw: string): string {
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b9;
  for (let i = 0; i < raw.length; i += 1) {
    const code = raw.charCodeAt(i);
    h1 ^= code;
    h1 = Math.imul(h1, 0x01000193);
    h2 ^= code + i;
    h2 = Math.imul(h2, 0x85ebca6b);
  }
  return `${(h1 >>> 0).toString(16)}-${(h2 >>> 0).toString(16)}`;
}

export function loadProfiles(): UserProfile[] {
  try {
    const raw = localStorage.getItem(PROFILES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter(
          (p): p is UserProfile =>
            Boolean(p && typeof p.id === 'string' && typeof p.username === 'string'),
        )
      : [];
  } catch {
    return [];
  }
}

function persistProfiles(profiles: UserProfile[]): void {
  try {
    localStorage.setItem(PROFILES_KEY, JSON.stringify(profiles));
  } catch {
    // Ignore storage quota errors
  }
}

export function getActiveProfileId(): string | null {
  try {
    const val = localStorage.getItem(ACTIVE_PROFILE_KEY);
    return val || null;
  } catch {
    return null;
  }
}

export function persistActiveProfileId(profileId: string | null): void {
  try {
    if (profileId) {
      localStorage.setItem(ACTIVE_PROFILE_KEY, profileId);
    } else {
      localStorage.removeItem(ACTIVE_PROFILE_KEY);
    }
  } catch {
    // Ignore storage quota errors
  }
}

export function registerLocalProfile(input: {
  username: string;
  displayName?: string;
  passcode: string;
}): { profile?: UserProfile; error?: string } {
  const username = input.username.trim().toLowerCase().replace(/[^a-z0-9_.-]/g, '');
  if (username.length < 2 || username.length > 32) {
    return { error: 'Username must be 2 to 32 letters, numbers, dots, or underscores.' };
  }
  if (input.passcode.length < 4) {
    return { error: 'Passcode must be at least 4 characters.' };
  }

  const profiles = loadProfiles();
  if (profiles.some((p) => p.username === username)) {
    return { error: 'That username already exists. Try logging in instead.' };
  }

  const profile: UserProfile = {
    id: `u-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    username,
    displayName: (input.displayName ?? '').trim().slice(0, 40) || username,
    passcodeHash: hashPasscode(input.passcode),
    createdAt: new Date().toISOString().slice(0, 10),
  };

  persistProfiles([profile, ...profiles]);
  // Ensure brand-new profile starts with a completely clean empty shelf
  persistSavedSlugs([], profile.id);
  persistSiteNotes({}, profile.id);
  persistActiveProfileId(profile.id);

  return { profile };
}

export function authenticateLocalProfile(input: {
  username: string;
  passcode: string;
}): { profile?: UserProfile; error?: string } {
  const username = input.username.trim().toLowerCase();
  const profiles = loadProfiles();
  const found = profiles.find((p) => p.username === username);
  if (!found) {
    return { error: 'No profile found with that username.' };
  }
  if (found.passcodeHash !== hashPasscode(input.passcode)) {
    return { error: 'Incorrect passcode. Please try again.' };
  }
  persistActiveProfileId(found.id);
  return { profile: found };
}

const VALID_CATEGORIES = new Set(CATEGORIES.map((c) => c.id));
const VALID_PRICE_MODELS = new Set<PriceModel>([
  'free',
  'freemium',
  'paid',
  'donation',
  'open-source',
]);

export function createCustomSite(
  input: CustomSiteInput,
  existingSlugs: Set<string>,
): { site?: Site; error?: string } {
  const name = input.name.trim();
  if (!name) {
    return { error: 'Add a title so you can find this site later.' };
  }
  if (name.length > 80) {
    return { error: 'Title must be 80 characters or fewer.' };
  }

  const normalizedUrl = normalizeHttpsUrl(input.url);
  if (!isValidHttpsUrl(normalizedUrl)) {
    return { error: 'Enter a valid web address starting with https://.' };
  }

  const baseSlug = slugify(name) || 'custom-site';
  let slug = baseSlug;
  let counter = 2;
  while (existingSlugs.has(slug)) {
    slug = `${baseSlug.slice(0, 52)}-${counter}`;
    counter += 1;
  }

  const category =
    input.category && VALID_CATEGORIES.has(input.category) ? input.category : 'utilities';
  const priceModel: PriceModel =
    input.priceModel && VALID_PRICE_MODELS.has(input.priceModel) ? input.priceModel : 'free';

  const rawDescription = (input.description ?? '').trim();
  const description = rawDescription
    ? rawDescription.slice(0, 160)
    : 'Saved custom resource added to CurioTab.';

  const tags = (input.tags ?? [])
    .map((t) => t.trim().toLowerCase().slice(0, 24))
    .filter(Boolean)
    .slice(0, 3);

  const note = (input.note ?? '').trim().slice(0, 280);
  const screenshot = (input.screenshot ?? '').trim();
  const today = new Date().toISOString().slice(0, 10);

  return {
    site: {
      slug,
      name,
      url: normalizedUrl,
      description,
      category,
      priceModel,
      tags,
      collections: [],
      screenshot: screenshot && isValidHttpsUrl(screenshot) ? screenshot : undefined,
      addedAt: today,
      isCustom: true,
      note: note || undefined,
    },
  };
}

export function exportSitesAsDefaultJson(sites: Site[]): string {
  const cleanSites = sites.map((s) => ({
    slug: s.slug,
    name: s.name,
    url: s.url,
    description: s.description.slice(0, 160),
    category: s.category,
    priceModel: s.priceModel,
    tags: s.tags.slice(0, 3),
    collections: s.collections ?? [],
    ...(s.screenshot ? { screenshot: s.screenshot } : {}),
    addedAt: s.addedAt,
  }));

  return JSON.stringify(
    {
      version: 1,
      generatedAt: new Date().toISOString().slice(0, 10),
      source: 'CurioTab Export',
      sites: cleanSites,
    },
    null,
    2,
  );
}
