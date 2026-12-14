export interface DesktopPreferences {
  theme?: string;
  palette?: string;
  sidebarOpen?: boolean;
  viewMode?: string;
  sort?: string;
}

interface TauriInternals {
  invoke: <T = unknown>(cmd: string, args?: Record<string, unknown>) => Promise<T>;
}

function getTauriInternals(): TauriInternals | null {
  if (typeof window === 'undefined') return null;
  const internals = (window as unknown as { __TAURI_INTERNALS__?: TauriInternals })
    .__TAURI_INTERNALS__;
  return internals && typeof internals.invoke === 'function' ? internals : null;
}

export function isTauriDesktop(): boolean {
  return getTauriInternals() !== null;
}

export async function openExternalUrl(url: string): Promise<void> {
  const internals = getTauriInternals();
  if (internals) {
    try {
      await internals.invoke('open_external_url', { url });
      return;
    } catch {
      // Fall back to window.open if command fails
    }
  }
  window.open(url, '_blank', 'noopener,noreferrer');
}

export async function minimizeWindow(): Promise<void> {
  const internals = getTauriInternals();
  if (internals) {
    await internals.invoke('plugin:window|minimize', { label: 'main' }).catch(() => {});
  }
}

export async function toggleMaximizeWindow(): Promise<void> {
  const internals = getTauriInternals();
  if (internals) {
    await internals.invoke('plugin:window|toggle_maximize', { label: 'main' }).catch(() => {});
  }
}

export async function closeWindow(): Promise<void> {
  const internals = getTauriInternals();
  if (internals) {
    await internals.invoke('plugin:window|close', { label: 'main' }).catch(() => {});
  }
}

export async function startWindowDragging(): Promise<void> {
  const internals = getTauriInternals();
  if (internals) {
    await internals.invoke('plugin:window|start_dragging', { label: 'main' }).catch(() => {});
  }
}

export async function loadDesktopPreferences(): Promise<DesktopPreferences | null> {
  const internals = getTauriInternals();
  if (!internals) return null;
  try {
    return await internals.invoke<DesktopPreferences>('load_preferences');
  } catch {
    return null;
  }
}

export async function saveDesktopPreferences(prefs: DesktopPreferences): Promise<void> {
  const internals = getTauriInternals();
  if (!internals) return;
  await internals.invoke('save_preferences', { prefs }).catch(() => {});
}

export async function trimDesktopMemory(): Promise<void> {
  const internals = getTauriInternals();
  if (!internals) return;
  await internals.invoke('trim_memory').catch(() => {});
}

export async function clearDesktopTempCache(): Promise<void> {
  const internals = getTauriInternals();
  if (!internals) return;
  await internals.invoke('clear_temp_cache').catch(() => {});
}
