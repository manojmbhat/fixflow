function svgDataUri(svg) {
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg.trim())}`;
}

export const SAMPLE_PHOTOS = {
  pothole: {
    before: svgDataUri(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 360">
        <rect width="640" height="360" fill="#475569"/>
        <rect y="260" width="640" height="100" fill="#334155"/>
        <line x1="0" y1="180" x2="640" y2="180" stroke="#FACC15" stroke-width="8" stroke-dasharray="32 24"/>
        <ellipse cx="320" cy="215" rx="135" ry="52" fill="#1E293B" stroke="#0F172A" stroke-width="6"/>
        <ellipse cx="320" cy="222" rx="95" ry="30" fill="#78350F" opacity="0.65"/>
        <path d="M210 198 L255 182 M405 188 L452 175 M260 258 L290 278" stroke="#0F172A" stroke-width="4" stroke-linecap="round"/>
        <rect x="20" y="20" width="176" height="34" rx="8" fill="#FEF3C7"/>
        <text x="34" y="42" font-family="sans-serif" font-size="14" font-weight="700" fill="#92400E">BEFORE: Open Pothole</text>
      </svg>
    `),
    after: svgDataUri(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 360">
        <rect width="640" height="360" fill="#475569"/>
        <rect y="260" width="640" height="100" fill="#334155"/>
        <line x1="0" y1="180" x2="640" y2="180" stroke="#FACC15" stroke-width="8" stroke-dasharray="32 24"/>
        <ellipse cx="320" cy="215" rx="140" ry="52" fill="#334155" stroke="#1E293B" stroke-width="3"/>
        <rect x="20" y="20" width="196" height="34" rx="8" fill="#DCFCE7"/>
        <text x="34" y="42" font-family="sans-serif" font-size="14" font-weight="700" fill="#166534">AFTER: Resurfaced Patch</text>
      </svg>
    `),
  },
  streetlight: {
    before: svgDataUri(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 360">
        <rect width="640" height="360" fill="#0F172A"/>
        <rect y="270" width="640" height="90" fill="#1E293B"/>
        <rect x="290" y="70" width="14" height="215" fill="#64748B"/>
        <path d="M297 76 L375 76" stroke="#64748B" stroke-width="10" stroke-linecap="round"/>
        <rect x="355" y="74" width="44" height="16" rx="4" fill="#334155"/>
        <circle cx="377" cy="95" r="8" fill="#475569"/>
        <rect x="20" y="20" width="194" height="34" rx="8" fill="#FEF3C7"/>
        <text x="34" y="42" font-family="sans-serif" font-size="14" font-weight="700" fill="#92400E">BEFORE: Dark Fixture</text>
      </svg>
    `),
    after: svgDataUri(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 360">
        <rect width="640" height="360" fill="#0F172A"/>
        <polygon points="377,92 250,275 504,275" fill="#FDE047" opacity="0.22"/>
        <rect y="270" width="640" height="90" fill="#1E293B"/>
        <rect x="290" y="70" width="14" height="215" fill="#64748B"/>
        <path d="M297 76 L375 76" stroke="#64748B" stroke-width="10" stroke-linecap="round"/>
        <rect x="355" y="74" width="44" height="16" rx="4" fill="#CBD5E1"/>
        <circle cx="377" cy="95" r="10" fill="#FEF08A"/>
        <rect x="20" y="20" width="204" height="34" rx="8" fill="#DCFCE7"/>
        <text x="34" y="42" font-family="sans-serif" font-size="14" font-weight="700" fill="#166534">AFTER: LED Restored</text>
      </svg>
    `),
  },
  footpath: {
    before: svgDataUri(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 360">
        <rect width="640" height="360" fill="#CBD5E1"/>
        <rect y="250" width="640" height="110" fill="#475569"/>
        <rect x="60" y="130" width="140" height="90" fill="#94A3B8" stroke="#64748B" stroke-width="3" transform="rotate(-6 130 175)"/>
        <rect x="220" y="150" width="150" height="85" fill="#64748B" stroke="#334155" stroke-width="3" transform="rotate(8 295 190)"/>
        <polygon points="390,145 530,138 510,225 380,225" fill="#94A3B8" stroke="#475569" stroke-width="3"/>
        <rect x="20" y="20" width="212" height="34" rx="8" fill="#FEF3C7"/>
        <text x="34" y="42" font-family="sans-serif" font-size="14" font-weight="700" fill="#92400E">BEFORE: Broken Slabs</text>
      </svg>
    `),
    after: svgDataUri(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 360">
        <rect width="640" height="360" fill="#CBD5E1"/>
        <rect y="250" width="640" height="110" fill="#475569"/>
        <rect x="60" y="140" width="160" height="95" fill="#94A3B8" stroke="#64748B" stroke-width="3"/>
        <rect x="230" y="140" width="160" height="95" fill="#94A3B8" stroke="#64748B" stroke-width="3"/>
        <rect x="400" y="140" width="160" height="95" fill="#94A3B8" stroke="#64748B" stroke-width="3"/>
        <rect x="20" y="20" width="216" height="34" rx="8" fill="#DCFCE7"/>
        <text x="34" y="42" font-family="sans-serif" font-size="14" font-weight="700" fill="#166534">AFTER: Level Pavement</text>
      </svg>
    `),
  },
  water_leak: {
    before: svgDataUri(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 360">
        <rect width="640" height="360" fill="#64748B"/>
        <rect y="220" width="640" height="140" fill="#475569"/>
        <rect x="120" y="145" width="400" height="34" rx="8" fill="#94A3B8" stroke="#334155" stroke-width="3"/>
        <ellipse cx="320" cy="265" rx="190" ry="44" fill="#0284C7" opacity="0.72"/>
        <path d="M312 178 C295 215, 290 235, 320 245 C350 235, 345 215, 328 178 Z" fill="#38BDF8"/>
        <rect x="20" y="20" width="206" height="34" rx="8" fill="#FEF3C7"/>
        <text x="34" y="42" font-family="sans-serif" font-size="14" font-weight="700" fill="#92400E">BEFORE: Active Pipe Leak</text>
      </svg>
    `),
    after: svgDataUri(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 360">
        <rect width="640" height="360" fill="#64748B"/>
        <rect y="220" width="640" height="140" fill="#475569"/>
        <rect x="120" y="145" width="400" height="34" rx="8" fill="#94A3B8" stroke="#334155" stroke-width="3"/>
        <rect x="292" y="138" width="56" height="48" rx="6" fill="#1D4ED8"/>
        <rect x="20" y="20" width="206" height="34" rx="8" fill="#DCFCE7"/>
        <text x="34" y="42" font-family="sans-serif" font-size="14" font-weight="700" fill="#166534">AFTER: Valve Sealed</text>
      </svg>
    `),
  },
};
