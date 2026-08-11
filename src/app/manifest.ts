import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "담임수첩",
    short_name: "담임수첩",
    description: "학생 기록과 후속업무를 한곳에서 관리합니다.",
    start_url: "/m/record",
    display: "standalone",
    background_color: "#ffffff",
    theme_color: "#101820",
    orientation: "portrait",
    icons: [{ src: "/icon.svg", sizes: "any", type: "image/svg+xml", purpose: "maskable" }],
  };
}
