import React from 'react';

/**
 * Asset #6 — Two-Cloud Clasp Logo (Light: cream + sage on sky; Dark: moon-silver + pine on starry twilight).
 * Gently adjusts opacity/glow of clasp pin when all caught up.
 */
export function TwoCloudLogo({ size = 32, isDark = false, closed = false, className = '' }) {
  const wellFill = isDark ? '#1A242C' : '#BBD2DD';
  const wellStroke = isDark ? 'rgba(230,236,241,0.14)' : 'rgba(42,54,61,0.08)';
  const leftCloud = isDark ? '#E3EBF2' : '#F7F4EA';
  const rightCloud = isDark ? '#46635C' : '#A8C1AC';
  const goldPin = isDark ? '#EBC369' : '#F5C967';

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 120 120"
      fill="none"
      aria-hidden="true"
      className={className}
      style={{
        filter: isDark
          ? 'drop-shadow(0 2px 7px rgba(4,8,12,0.52))'
          : 'drop-shadow(0 2px 6px rgba(42,60,70,0.16))',
      }}
    >
      {/* Circular sky / starry twilight frame */}
      <circle cx="60" cy="60" r="56" fill={wellFill} stroke={wellStroke} strokeWidth="1.6" />

      {isDark && (
        <g fill="rgba(222,233,244,0.48)">
          <path d="M35 32l1.1 3.1 3.1 1.1-3.1 1.1-1.1 3.1-1.1-3.1-3.1-1.1 3.1-1.1z" opacity="0.65" />
          <path d="M51 22l1.4 3.8 3.8 1.4-3.8 1.4-1.4 3.8-1.4-3.8-3.8-1.4 3.8-1.4z" opacity="0.72" />
          <path d="M72 34l0.9 2.4 2.4 0.9-2.4 0.9-0.9 2.4-0.9-2.4-2.4-0.9 2.4-0.9z" opacity="0.58" />
          <path d="M90 28l1.6 4.2 4.2 1.6-4.2 1.6-1.6 4.2-1.6-4.2-4.2-1.6 4.2-1.6z" opacity="0.78" />
          <circle cx="101" cy="44" r="1.2" opacity="0.45" />
        </g>
      )}

      {/* Right cloud (Sage / Pine) with concave C-notch wrapping the left cloud's tongue */}
      <g
        style={{
          transform: closed ? 'translateX(-1.1px)' : 'translateX(0px)',
          transition: 'transform 360ms cubic-bezier(0.23, 1, 0.32, 1)',
        }}
      >
        <path
          d="M 60.5 78.5 L 92.5 78.5 C 99.6 78.5 104.5 73.2 104.5 66.8 C 104.5 61.2 100.6 56.5 95.3 55.3 C 94.3 49.4 89.3 45 83.2 45 C 80.7 45 78.4 45.7 76.5 47 C 74.1 42.6 69.5 39.8 64.2 39.8 C 58.6 39.8 54 42.9 51.8 47.4 C 50.8 49.4 51.4 51.7 53.6 52.3 C 58.8 53.7 64.5 52.4 69.2 54.4 C 74.8 56.7 77.6 61.1 77.6 65.8 C 77.6 71.1 73.8 75.5 68.1 76.1 C 64.6 76.5 61.8 76.4 60.5 78.5 Z"
          fill={rightCloud}
          style={{
            filter: isDark
              ? 'drop-shadow(0 3px 5px rgba(5,9,13,0.48))'
              : 'drop-shadow(0 2.5px 4px rgba(34,50,44,0.18))',
          }}
        />
      </g>

      {/* Left cloud (Cream / Moon-Silver) with interlocking rounded horizontal tongue */}
      <g
        style={{
          transform: closed ? 'translateX(1.1px)' : 'translateX(0px)',
          transition: 'transform 360ms cubic-bezier(0.23, 1, 0.32, 1)',
        }}
      >
        <path
          d="M 27.5 78.5 L 55.2 78.5 C 58.6 78.5 60.6 76.3 61.4 73.9 C 62 72.1 63.4 72.2 65.6 72.2 C 70.6 72.2 74.5 69.4 74.5 65.4 C 74.5 61.4 70.6 58.5 65.6 58.5 C 63.3 58.5 61.2 58.7 59.8 56.9 C 57.5 50.8 51.9 46.5 45.2 46.5 C 38.4 46.5 32.7 50.9 30.5 57.1 C 28.9 56.7 27.5 56.5 25.9 56.5 C 19.6 56.5 14.5 61.4 14.5 67.5 C 14.5 73.6 19.8 78.5 27.5 78.5 Z"
          fill={leftCloud}
          style={{
            filter: isDark
              ? 'drop-shadow(0 3px 5px rgba(5,9,13,0.52))'
              : 'drop-shadow(0 2.5px 4px rgba(34,46,52,0.18))',
          }}
        />
      </g>

      {/* Warm buttercup / starlight-gold circular clasp pin nestled inside the tongue */}
      <circle
        cx="64.5"
        cy="65.4"
        r="5.3"
        fill={goldPin}
        style={{
          filter: isDark
            ? 'drop-shadow(0 1.5px 3px rgba(10,14,18,0.45))'
            : 'drop-shadow(0 1.5px 2.5px rgba(120,88,24,0.28))',
        }}
      />
    </svg>
  );
}

/**
 * Reusable layered paper-cut clouds & optional starry sky backdrop
 * for the recessed capsule wells (Search Bar, Latch Switch, Segmented Switcher).
 */
export function WellCloudsBackdrop({ isDark = false, variant = 'wide', approved = false }) {
  const backFill = approved
    ? isDark
      ? '#3F5D57'
      : '#D4E4D8'
    : isDark
    ? '#253442'
    : '#DCE8EE';
  const frontFill = approved
    ? isDark
      ? '#567870'
      : '#F5F2E8'
    : isDark
    ? '#314252'
    : '#F5F2E8';

  return (
    <svg
      className="absolute inset-0 w-full h-full pointer-events-none select-none"
      viewBox={variant === 'pill' ? '0 0 180 48' : '0 0 320 48'}
      preserveAspectRatio="xMidYMax slice"
      aria-hidden="true"
    >
      {/* Subtle twinkling stars in dark mode */}
      {isDark && (
        <g fill="#E6EEF6">
          <circle cx={variant === 'pill' ? 42 : 76} cy="12" r="1" opacity="0.7" />
          <circle cx={variant === 'pill' ? 92 : 148} cy="9" r="0.8" opacity="0.55" />
          <circle cx={variant === 'pill' ? 132 : 214} cy="15" r="1.05" opacity="0.72" />
          <path
            d={
              variant === 'pill'
                ? 'M116 11l0.8 2 2 0.8-2 0.8-0.8 2-0.8-2-2-0.8 2-0.8z'
                : 'M242 10l0.9 2.2 2.2 0.9-2.2 0.9-0.9 2.2-0.9-2.2-2.2-0.9 2.2-0.9z'
            }
            opacity="0.58"
          />
          {variant !== 'pill' && <circle cx="112" cy="21" r="0.75" opacity="0.5" />}
          {variant !== 'pill' && <circle cx="182" cy="19" r="0.9" opacity="0.6" />}
          {variant !== 'pill' && <circle cx="280" cy="18" r="0.75" opacity="0.52" />}
        </g>
      )}

      {/* Rear cloud hills */}
      {variant === 'pill' ? (
        <>
          <path
            d="M-8 50 Q10 28 30 35 Q45 20 68 34 Q86 38 98 50 Z"
            fill={backFill}
          />
          <path
            d="M90 50 Q112 24 134 32 Q152 16 178 30 Q190 36 196 50 Z"
            fill={backFill}
          />
          <path
            d="M-6 52 Q16 32 38 41 Q52 34 66 52 Z"
            fill={frontFill}
            style={{ filter: 'drop-shadow(0 -1px 2px rgba(28,42,50,0.08))' }}
          />
          <path
            d="M112 52 Q132 30 152 39 Q168 28 190 52 Z"
            fill={frontFill}
            style={{ filter: 'drop-shadow(0 -1px 2px rgba(28,42,50,0.08))' }}
          />
        </>
      ) : (
        <>
          <path
            d="M-8 50 Q14 26 42 36 Q66 20 96 38 Q112 44 126 50 Z"
            fill={backFill}
          />
          <path
            d="M196 50 Q222 22 252 32 Q278 14 314 30 Q328 36 334 50 Z"
            fill={backFill}
          />
          <path
            d="M-6 52 Q20 30 48 40 Q70 33 88 52 Z"
            fill={frontFill}
            style={{ filter: 'drop-shadow(0 -1px 2px rgba(28,42,50,0.08))' }}
          />
          <path
            d="M218 52 Q248 28 276 38 Q298 25 328 52 Z"
            fill={frontFill}
            style={{ filter: 'drop-shadow(0 -1px 2px rgba(28,42,50,0.08))' }}
          />
        </>
      )}
    </svg>
  );
}

/**
 * Asset #1 — Tactile Day / Night Sun & Clouds <-> Moon & Constellations Toggle.
 * Passes the click origin (clientX, clientY) for the circular waterwave theme reveal.
 */
export function DayNightToggle({ isDark, onToggle }) {
  return (
    <button
      type="button"
      onClick={(e) => {
        const rect = e.currentTarget.getBoundingClientRect();
        onToggle(rect.left + rect.width / 2, rect.top + rect.height / 2);
      }}
      role="switch"
      aria-checked={isDark}
      aria-label={isDark ? 'Switch to light Paper Sky theme' : 'Switch to dark Quiet Twilight theme'}
      title={isDark ? 'Switch to Paper Sky (Day)' : 'Switch to Quiet Twilight (Night)'}
      className="relative w-[78px] h-[34px] rounded-full shrink-0 overflow-hidden press-feedback"
      style={{
        background: isDark
          ? 'linear-gradient(135deg, #16212C 0%, #243342 100%)'
          : 'linear-gradient(135deg, #A8C8DA 0%, #CDE1EB 100%)',
        boxShadow: isDark
          ? 'inset 0 2px 6px rgba(6,10,16,0.72), 0 1px 0 rgba(255,255,255,0.08)'
          : 'inset 0 2px 5px rgba(42,68,84,0.22), 0 1px 0 rgba(255,255,255,0.8)',
        border: isDark ? '1px solid rgba(230,236,241,0.14)' : '1px solid rgba(42,54,61,0.1)',
        transition: 'background 360ms ease, box-shadow 360ms ease',
      }}
    >
      {/* Daytime layered paper clouds */}
      <svg
        viewBox="0 0 78 34"
        className="absolute inset-0 w-full h-full pointer-events-none"
        aria-hidden="true"
        style={{
          opacity: isDark ? 0 : 1,
          transform: isDark ? 'translateY(8px)' : 'translateY(0)',
          transition: 'opacity 260ms ease, transform 340ms cubic-bezier(0.23,1,0.32,1)',
        }}
      >
        <path
          d="M20 35 Q28 20 40 25 Q47 11 60 19 Q68 15 78 24 L78 35 Z"
          fill="#DCEAF0"
        />
        <path
          d="M2 35 Q12 22 25 27 Q38 19 51 28 Q62 21 78 29 L78 35 Z"
          fill="#F9F7F0"
          style={{ filter: 'drop-shadow(0 -1px 2px rgba(42,60,72,0.08))' }}
        />
        <ellipse cx="52" cy="10" rx="7" ry="3.2" fill="#FFFFFF" opacity="0.88" />
        <circle cx="48" cy="9" r="3" fill="#FFFFFF" opacity="0.88" />
        <circle cx="54" cy="8.2" r="3.4" fill="#FFFFFF" opacity="0.88" />
      </svg>

      {/* Nighttime constellations & dust stars */}
      <svg
        viewBox="0 0 78 34"
        className="absolute inset-0 w-full h-full pointer-events-none"
        aria-hidden="true"
        style={{
          opacity: isDark ? 1 : 0,
          transform: isDark ? 'translateY(0)' : 'translateY(-6px)',
          transition: 'opacity 260ms ease, transform 340ms cubic-bezier(0.23,1,0.32,1)',
        }}
      >
        {/* Subtle constellation lines */}
        <polyline points="14,22 22,17 29,24 19,27 14,22" fill="none" stroke="rgba(220,232,244,0.3)" strokeWidth="0.7" />
        <polyline points="35,10 42,7 45,14 35,10" fill="none" stroke="rgba(220,232,244,0.28)" strokeWidth="0.6" />
        <circle cx="14" cy="22" r="1" fill="#F0F5FA" />
        <circle cx="22" cy="17" r="1.2" fill="#F0F5FA" />
        <circle cx="29" cy="24" r="0.9" fill="#F0F5FA" />
        <circle cx="19" cy="27" r="0.85" fill="#F0F5FA" />
        <circle cx="35" cy="10" r="1.05" fill="#F0F5FA" />
        <circle cx="42" cy="7" r="0.8" fill="#F0F5FA" />
        <circle cx="45" cy="14" r="0.95" fill="#F0F5FA" />
        <circle cx="11" cy="10" r="0.7" fill="#DCE6F0" opacity="0.7" />
        <circle cx="31" cy="16" r="0.55" fill="#DCE6F0" opacity="0.6" />
        <circle cx="40" cy="26" r="0.6" fill="#DCE6F0" opacity="0.6" />
        <path d="M18 8l0.6 1.7 1.7 0.6-1.7 0.6-0.6 1.7-0.6-1.7-1.7-0.6 1.7-0.6z" fill="#FFFFFF" opacity="0.9" />
      </svg>

      {/* Sliding Sun / Moon orb */}
      <span
        className="absolute top-[3px] left-[3px] w-[26px] h-[26px] rounded-full block"
        style={{
          transform: isDark ? 'translateX(44px)' : 'translateX(0px)',
          transition: 'transform 380ms cubic-bezier(0.23, 1, 0.32, 1), background 320ms ease, box-shadow 320ms ease',
          background: isDark
            ? 'radial-gradient(circle at 35% 32%, #F1F4F7 0%, #CFD6DD 58%, #AEB8C2 100%)'
            : 'radial-gradient(circle at 35% 30%, #FFE7A6 0%, #F9CD6D 62%, #EBB14F 100%)',
          boxShadow: isDark
            ? '0 0 12px rgba(215,226,238,0.35), inset -2px -2px 5px rgba(80,94,110,0.45)'
            : '0 2px 10px rgba(247,196,86,0.65), inset -2px -2px 4px rgba(214,142,40,0.32)',
        }}
      >
        {/* Subtle moon craters in dark mode */}
        {isDark && (
          <svg viewBox="0 0 26 26" className="w-full h-full" aria-hidden="true">
            <circle cx="9.5" cy="11" r="2.6" fill="rgba(125,138,152,0.32)" />
            <circle cx="17" cy="16.5" r="2" fill="rgba(125,138,152,0.28)" />
            <circle cx="15" cy="7.5" r="1.4" fill="rgba(125,138,152,0.25)" />
            <circle cx="10.5" cy="18.5" r="1.1" fill="rgba(125,138,152,0.24)" />
          </svg>
        )}
      </span>
    </button>
  );
}

/**
 * Asset #5 — Circular paper-cut rolling hills window for "All caught up!" empty state.
 */
export function AllCaughtUpDiorama({ isDark = false, size = 128 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 140 140"
      fill="none"
      aria-hidden="true"
      style={{
        filter: isDark
          ? 'drop-shadow(0 8px 18px rgba(4,8,12,0.42))'
          : 'drop-shadow(0 6px 16px rgba(42,60,64,0.12))',
      }}
    >
      <defs>
        <clipPath id="dioramaClip">
          <circle cx="70" cy="70" r="64" />
        </clipPath>
      </defs>

      <circle
        cx="70"
        cy="70"
        r="65"
        fill={isDark ? '#15202B' : '#B9D1DD'}
        stroke={isDark ? 'rgba(230,236,241,0.14)' : 'rgba(42,54,61,0.08)'}
        strokeWidth="1.5"
      />

      <g clipPath="url(#dioramaClip)">
        {/* Sky gradient */}
        <rect
          x="0"
          y="0"
          width="140"
          height="140"
          fill={isDark ? '#182430' : '#BDD5E1'}
        />

        {/* Sun (Light) or Crescent Moon + Stars (Dark) */}
        {isDark ? (
          <>
            <g fill="#E9EFF5">
              <circle cx="34" cy="34" r="1.3" opacity="0.8" />
              <circle cx="52" cy="24" r="1" opacity="0.65" />
              <circle cx="106" cy="36" r="1.1" opacity="0.72" />
              <circle cx="94" cy="60" r="0.9" opacity="0.55" />
              <path d="M40 50l1 2.8 2.8 1-2.8 1-1 2.8-1-2.8-2.8-1 2.8-1z" opacity="0.8" />
              <path d="M62 39l0.7 2 2 0.7-2 0.7-0.7 2-0.7-2-2-0.7 2-0.7z" opacity="0.65" />
            </g>
            {/* Crescent Moon */}
            <path
              d="M90 25c-7 0-12.5 5.6-12.5 12.5S83 50 90 50c2.2 0 4.3-0.6 6.1-1.6-6-0.7-10.6-5.8-10.6-11.9 0-5.4 3.6-10 8.5-11.4-1.3-0.1-2.6-0.1-4-0.1z"
              fill="#F1EBD9"
              style={{ filter: 'drop-shadow(0 0 8px rgba(241,235,217,0.45))' }}
            />
          </>
        ) : (
          <circle
            cx="94"
            cy="37"
            r="14"
            fill="#F9D98C"
            style={{ filter: 'drop-shadow(0 0 10px rgba(249,217,140,0.6))' }}
          />
        )}

        {/* Back clouds */}
        <path
          d="M-6 86 Q12 66 36 74 Q54 58 76 74 Q94 64 114 74 Q130 62 148 76 L148 110 L-6 110 Z"
          fill={isDark ? '#2A3A49' : '#DFECF1'}
        />
        {/* Floating puff cloud */}
        <path
          d="M16 56c0-4 3.2-7.2 7.2-7.2 0.8 0 1.6 0.1 2.3 0.4 1.3-3.4 4.6-5.8 8.4-5.8 4.7 0 8.6 3.6 9 8.2 2.8 0.6 4.9 3.1 4.9 6.1 0 3.4-2.8 6.2-6.2 6.2H22.2c-3.4 0-6.2-2.7-6.2-6.2z"
          fill={isDark ? '#344657' : '#F8F6EE'}
          style={{ filter: 'drop-shadow(0 2px 4px rgba(28,42,50,0.12))' }}
        />

        {/* Front cream cloud ridge (Light) / slate ridge (Dark) */}
        <path
          d="M-4 96 Q20 76 48 86 Q76 72 104 86 Q124 76 146 90 L146 116 L-4 116 Z"
          fill={isDark ? '#3B4D5D' : '#F6F3E8'}
          style={{ filter: 'drop-shadow(0 -1px 3px rgba(28,42,50,0.08))' }}
        />

        {/* Rolling sage hills */}
        <path
          d="M-6 106 Q36 78 82 99 Q114 82 148 98 L148 144 L-6 144 Z"
          fill={isDark ? '#4F6F67' : '#B7CEB8'}
          style={{ filter: 'drop-shadow(0 -1.5px 4px rgba(24,38,34,0.14))' }}
        />
        <path
          d="M-6 118 Q48 128 96 104 Q124 92 148 106 L148 144 L-6 144 Z"
          fill={isDark ? '#3B5751' : '#96B59A'}
          style={{ filter: 'drop-shadow(0 -1.5px 4px rgba(24,38,34,0.16))' }}
        />
      </g>

      {/* Soft inner rim shadow */}
      <circle
        cx="70"
        cy="70"
        r="64"
        fill="none"
        stroke={isDark ? 'rgba(0,0,0,0.35)' : 'rgba(42,60,72,0.14)'}
        strokeWidth="3"
        opacity="0.45"
      />
    </svg>
  );
}
