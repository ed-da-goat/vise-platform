```
# Apple Design System Specification

Build ALL 18 components in /frontend/src/components/ui/ BEFORE any pages.

## Typography
- Font: -apple-system, BlinkMacSystemFont, 'SF Pro Display', 'SF Pro Text', 'Helvetica Neue', sans-serif
- Weights: 400 body, 500 label, 600 heading, 700 hero
- Sizes: 13px caption, 15px body, 17px large-body, 22px title3, 28px title2, 34px title1, 48px hero
- Line height: 1.47 body, 1.19 headings
- Letter spacing: -0.01em body, -0.02em headings, -0.03em hero
- Colors: #1d1d1f primary, #6e6e73 secondary, #86868b tertiary

## Colors
- Backgrounds: #ffffff primary, #f5f5f7 secondary, #fbfbfd tertiary
- Accent: #0071e3 default, #0077ED hover, rgba(0,113,227,0.1) subtle
- Success: #34C759 | Warning: #FF9500 | Destructive: #FF3B30
- Border: rgba(0,0,0,0.08) | Divider: #f0f0f0
- Frosted glass: rgba(255,255,255,0.72), backdrop-filter: blur(20px) saturate(180%)
- Financial positive: #34C759 (gains) | Financial negative: #FF3B30 (losses)
- Score gradient: Critical(0-19)=#FF3B30, Poor(20-39)=#FF6B35, Fair(40-59)=#FF9500, Good(60-79)=#30D158, Excellent(80-100)=#34C759
- Asset class palette: Equity=#0071e3, Fixed Income=#5856D6, Cash=#34C759, Alternatives=#FF9500, Real Estate=#AF52DE, Commodity=#FF6B35, Crypto=#5AC8FA, Other=#86868b
- Dark backgrounds: #000000, #1c1c1e, #2c2c2e
- Dark text: #f5f5f7 primary, #a1a1a6 secondary
- Dark cards: rgba(28,28,30,0.72) with same backdrop-filter

## Spacing
- Base: 4px | Padding: 12/16/20/24px | Sections: 32/48/64px | Margins: 24/48/80px

## Components (build all 18)
1. Button — primary (#0071e3), secondary (gray), ghost, destructive. radius 980px. Heights 36/44/50px. Scale 0.97 mousedown, 200ms.
2. Card — white, 0.5px border rgba(0,0,0,0.08), radius 16px, shadow 0 2px 12px rgba(0,0,0,0.04). Hover: 0 4px 24px rgba(0,0,0,0.08). Framer Motion 200ms.
3. Input — 44px, radius 12px, 1px #d2d2d7. Focus: 0 0 0 4px rgba(0,113,227,0.3). Label 13px semibold #6e6e73.
4. Modal — centered, backdrop blur(40px). radius 20px. Framer Motion fade+scale 0.95→1.0, 250ms.
5. Sidebar — 260px, #f5f5f7, sticky. Items 36px, radius 8px, hover rgba(0,0,0,0.04). Active: rgba(0,113,227,0.1), text #0071e3.
6. TopBar — 52px, white, 0.5px bottom border. Frosted glass when scrolled.
7. Table — 1px bottom #f0f0f0, 52px rows, hover #f5f5f7. Sticky header. Sortable.
8. Badge — rounded-full, 24px, 12px h-pad. Pastel backgrounds 10% opacity.
9. Avatar — circular 28/36/48/64px. Initials fallback gradient.
10. Toast — top-right slide-in, spring, 4s dismiss.
11. Dropdown/Select — custom, no native.
12. SearchBar — full-width, 44px, mag glass, rounded-full, #f5f5f7.
13. Tabs — underline, 2px active #0071e3, Framer sliding indicator.
14. Toggle — 31×18px, smooth knob, green #34C759.
15. EmptyState — centered icon + title + desc + action.
16. SkeletonLoader — shimmer matching shapes.
17. PageTransition — AnimatePresence, opacity 0→1, y:8→0, 300ms.
18. ProgressBar — rounded-full, 6px, animated fill. For uploads and scores.

## Dark Mode
- ThemeProvider with React Context. Toggle in sidebar footer.
- All components must support dark via CSS variables.
- Preference stored in React state (not localStorage).
```

---
