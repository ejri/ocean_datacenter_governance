/* eslint-disable @typescript-eslint/no-require-imports */
const ds = require("./design/design-system.json");

const c = ds.colors;

module.exports = {
  content: ["./index.html", "./src/**/*.{js,jsx}", "./pages/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        canvas: c.canvas.base,
        "canvas-subtle": c.canvas.subtle,
        "canvas-muted": c.canvas.muted,
        surface: c.surface.default,
        border: c.border.default,
        "border-strong": c.border.strong,
        fg: c.text.primary,
        "fg-secondary": c.text.secondary,
        "fg-tertiary": c.text.tertiary,
        accent: c.accent.primary,
        "accent-hover": c.accent.primaryHover,
        "accent-muted": c.accent.primaryMuted,
        success: c.semantic.success,
        warning: c.semantic.warning,
        danger: c.semantic.danger,
        info: c.semantic.info,
      },
      fontFamily: {
        sans: ["Inter", "ui-sans-serif", "system-ui", "sans-serif"],
        display: ["Inter", "ui-sans-serif", "system-ui", "sans-serif"],
        mono: ["JetBrains Mono", "ui-monospace", "monospace"],
      },
      fontSize: {
        xs: [ds.typography.sizes.xs, { lineHeight: "1.5" }],
        sm: [ds.typography.sizes.sm, { lineHeight: "1.35" }],
        base: [ds.typography.sizes.base, { lineHeight: "1.6" }],
        md: [ds.typography.sizes.md, { lineHeight: "1.5" }],
        lg: [ds.typography.sizes.lg, { lineHeight: "1.35" }],
        xl: [ds.typography.sizes.xl, { lineHeight: "1.25" }],
        "2xl": [ds.typography.sizes["2xl"], { lineHeight: "1.2" }],
        hero: [ds.typography.sizes.hero, { lineHeight: "1.2" }],
      },
      boxShadow: {
        xs: ds.shadow.xs,
        card: ds.shadow.sm,
        "card-hover": ds.shadow.md,
        modal: ds.shadow.lg,
        focus: ds.shadow.focusRing,
      },
      borderRadius: {
        ds: ds.radius.lg,
        "ds-xl": ds.radius.xl,
        "ds-2xl": ds.radius["2xl"],
      },
      transitionDuration: {
        fast: "120ms",
        base: "200ms",
        slow: "280ms",
      },
      maxWidth: {
        content: ds.layout.maxContentWidth,
        narrow: ds.layout.narrowWidth,
      },
    },
  },
  plugins: [],
};
