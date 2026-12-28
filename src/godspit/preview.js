// Vite replaces this flag at build time. Production excludes Game 5.
export const godsPitEnabled = typeof __GODS_PIT_PREVIEW__ === 'undefined' || __GODS_PIT_PREVIEW__;
