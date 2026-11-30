import { MoonStar, Sun } from 'lucide-react';
import { useBookTab } from '../../context/BookTabContext';

export function ThemeSlider() {
  const { resolvedTheme, toggleLightDark } = useBookTab();
  const isDark = resolvedTheme === 'dark';

  return (
    <button
      type="button"
      role="switch"
      aria-checked={isDark}
      onClick={toggleLightDark}
      data-mode={resolvedTheme}
      aria-label={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
      title={isDark ? 'Dark mode active — click for Light mode' : 'Light mode active — click for Dark mode'}
      className="theme-pill-track shrink-0"
    >
      {/* Left label shown in Dark mode */}
      <span
        className={`theme-pill-label pl-3 pr-1 text-left transition-opacity ${
          isDark ? 'opacity-90 text-[#b7bec7]' : 'opacity-0'
        }`}
        aria-hidden="true"
      >
        DARK
        <br />
        MODE
      </span>

      {/* Right label shown in Light mode */}
      <span
        className={`theme-pill-label ml-auto pr-2.5 text-right transition-opacity ${
          isDark ? 'opacity-0' : 'opacity-95 text-[#6f747c]'
        }`}
        aria-hidden="true"
      >
        LIGHT
        <br />
        MODE
      </span>

      {/* Sliding knob */}
      <span className="theme-pill-knob" aria-hidden="true">
        {isDark ? (
          <MoonStar className="w-4 h-4 text-[#525b68]" strokeWidth={2} />
        ) : (
          <Sun className="w-4 h-4 text-[#8d949e]" strokeWidth={2} />
        )}
      </span>
    </button>
  );
}
