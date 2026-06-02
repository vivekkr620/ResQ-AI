import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "ResQ Disaster Command Center",
    short_name: "ResQ",
    description:
      "AI-powered disaster management platform with offline-ready reporting and command-center dashboards.",
    start_url: "/dashboard",
    scope: "/",
    display: "standalone",
    background_color: "#050816",
    theme_color: "#050816",
    orientation: "portrait",
    icons: [
      {
        src: "/icons/resq-icon.svg",
        sizes: "any",
        type: "image/svg+xml",
      },
      {
        src: "/icons/resq-maskable.svg",
        sizes: "any",
        type: "image/svg+xml",
        purpose: "maskable",
      },
    ],
  };
}
