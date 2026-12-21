import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Maatram Foundation Portal",
    short_name: "Maatram",
    description:
      "Official Maatram Foundation Portal for students, alumni, volunteers, and administrators.",
    start_url: "/",
    display: "standalone",
    background_color: "#ffffff",
    theme_color: "#000000",
    icons: [
      {
        src: "/title.png",
        sizes: "512x512",
        type: "image/png",
      },
    ],
  };
}
