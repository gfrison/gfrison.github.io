import { defineAstroPaperConfig } from "./src/types/config";

export default defineAstroPaperConfig({
  site: {
    url: "https://gfrison.com",
    title: "Accidental Pitch ♮",
    description:
      "Notes, patents and projects on software architecture, natural language processing and machine learning by Giancarlo Frison.",
    author: "Giancarlo Frison",
    profile: undefined,
    ogImage: "default-og.jpg",
    lang: "en",
    timezone: "Europe/Berlin",
    dir: "ltr",
  },
  posts: {
    perPage: 15,
    perIndex: 15,
  },
  folders: {
    defaultIcon: "file",
    icons: {
      post: "pen",
      patent: "bulb",
      project: "folder",
      pdf: "pdf",
      rnd: "flask",
    },
  },
  features: {
    lightAndDarkMode: true,
    dynamicOgImage: true,
    showArchives: true,
    // Resource pages carry the folder breadcrumb instead of a back button.
    showBackButton: false,
    editPost: {
      enabled: true,
      url: "https://github.com/gfrison/gfrison.github.io/edit/main/",
    },
    search: "pagefind",
    toc: true,
  },
  analytics: {
    // GA4 web data stream for gfrison.com.
    googleAnalytics: "G-3VTVTX5PBG",
  },
  socials: [
    { name: "github",   url: "https://github.com/gfrison/gfrison.github.io" },
    // { name: "x",        url: "https://x.com/username" },
    // { name: "linkedin", url: "https://www.linkedin.com/in/username/" },
    { name: "mail",     url: "mailto:giancarlo@gfrison.com" },
  ],
  shareLinks: [
    { name: "whatsapp", url: "https://wa.me/?text=" },
    { name: "facebook", url: "https://www.facebook.com/sharer.php?u=" },
    { name: "x",        url: "https://x.com/intent/post?url=" },
    { name: "telegram", url: "https://t.me/share/url?url=" },
    { name: "pinterest", url: "https://pinterest.com/pin/create/button/?url=" },
    { name: "mail",     url: "mailto:?subject=See%20this%20post&body=" },
  ],
});