/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      // md 768, lg 1024, xl 1280 stay default.
      screens: { wide: "1680px", ultra: "2200px" },
      fontFamily: {
        sans: ['"IBM Plex Sans"', "ui-sans-serif", "system-ui", "sans-serif"],
        mono: ['"IBM Plex Mono"', "ui-monospace", "SFMono-Regular", "monospace"],
      },
      colors: {
        canvas: "#F6F7F9",
        sunken: "#F1F3F6",
        control: "#8A929E",
        line: { DEFAULT: "#E3E6EB", strong: "#CDD2DA" },
        ink: { 900: "#0E1116", 700: "#3A414C", 500: "#5F6875", placeholder: "#6B7380" },
        petrol: { 50: "#EEF7F8", 100: "#D3ECEF", 600: "#0B6E7C", 700: "#095863" },
        critical: { fg: "#B42318", bg: "#FEF3F2", line: "#FECDCA" },
        major: { fg: "#B93815", bg: "#FFF4ED", line: "#F9DBAF" },
        minor: { fg: "#8A5A00", bg: "#FEF7E0", line: "#F5DE9C" },
        ok: { fg: "#067647", bg: "#ECFDF3", line: "#ABEFC6" },
      },
      fontSize: {
        over: ["11px", { lineHeight: "16px", letterSpacing: ".06em", fontWeight: "600" }],
        meta: ["12px", { lineHeight: "16px" }],
        label: ["12px", { lineHeight: "16px", fontWeight: "500" }],
        ui: ["13px", { lineHeight: "20px" }],
        section: ["13px", { lineHeight: "20px", fontWeight: "600" }],
        field: ["14px", { lineHeight: "20px" }],
        title: ["18px", { lineHeight: "24px", fontWeight: "600" }],
        stat: ["22px", { lineHeight: "28px", fontWeight: "600" }],
      },
      borderRadius: { DEFAULT: "6px", card: "8px", chip: "4px" },
      boxShadow: { pop: "0 8px 24px -8px rgba(14,17,22,.18)" },
      transitionTimingFunction: { enter: "cubic-bezier(.2,.8,.2,1)" },
      keyframes: {
        rise: { from: { opacity: "0", transform: "translateY(4px)" }, to: { opacity: "1", transform: "none" } },
        slide: { "0%": { transform: "translateX(-100%)" }, "100%": { transform: "translateX(333%)" } },
        fadein: { from: { opacity: "0" }, to: { opacity: "1" } },
      },
      animation: {
        rise: "rise 160ms cubic-bezier(.2,.8,.2,1) both",
        slide: "slide 1.2s linear infinite",
        fadein: "fadein 120ms ease-out both",
      },
    },
  },
  plugins: [],
};
