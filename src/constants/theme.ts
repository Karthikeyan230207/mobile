export const COLORS = {
  navy: "#172554",
  navyLight: "#243B70",
  blue: "#2563EB",
  background: "#F8FAFC",
  white: "#FFFFFF",
  lightBlue: "#EFF6FF",
  softBlue: "#DBEAFE",
  text: "#1E293B",
  secondaryText: "#64748B",
  muted: "#64748B",
  border: "#E2E8F0",
  success: "#16A34A",
  successBg: "#F0FDF4",
  successBorder: "#BBF7D0",
  danger: "#DC2626",
  dangerBg: "#FEE2E2",
  warning: "#D97706",
  warningBg: "#FFFBEB",
  cyan: "#0891B2",
  cyanBg: "#ECFEFF",
  purple: "#7C3AED",
  purpleBg: "#F5F3FF",
} as const;

export const SPACING = {
  xs: 6,
  sm: 10,
  md: 16,
  lg: 20,
  xl: 24,
} as const;

export const RADIUS = {
  sm: 10,
  md: 14,
  lg: 18,
  xl: 22,
  full: 999,
} as const;

export const SHADOWS = {
  card: {
    shadowColor: "#0F172A",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
} as const;
