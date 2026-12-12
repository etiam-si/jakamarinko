// The brand from apps/web/src/styles/theme.css, as hex: emails can't read CSS variables.
export const theme = {
  ink: "#0b1526",
  muted: "#4b566b",
  line: "#d7dde8",
  surface: "#ffffff",
  // Cool paper: the page behind the card, and the box around booking details.
  background: "#f5f7fa",
  tint: "#eef1f6",
  // Cobalt (the primary): the header band and the one button.
  accent: "#1c48c8",
  accentText: "#ffffff",
  signal: "#e8542a",
  // Training zones, cool to hot: the stripe under the header, like on the site.
  zones: ["#9cc3e6", "#2f6fb3", "#f2c14e", "#e8742a", "#b8232f"],
  // Archivo where the reader has it; clients that load no web fonts get the system sans.
  font: "Archivo, -apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif",
};

// From docs/content/jaka-marinko.md.
export const site = {
  url: "https://jakamarinko.com",
  name: "Jaka Marinko",
  tagline: "Endurance Performance",
  phone: "+386 64 146 508",
  email: "jaka.marinko06@gmail.com",
  instagram: "https://www.instagram.com/marinkojaka",
  // apps/web/public/brand/email-logo.png: the light logo for the cobalt header, 2× for sharp screens.
  logo: { src: "https://jakamarinko.com/brand/email-logo.png", width: 152, height: 48 },
};
