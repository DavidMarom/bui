import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "Bubble UI",
    short_name: "Bubble UI",
    description: "React components with playful, physical motion. Try them, then take the code.",
    start_url: "/",
    display: "standalone",
    // Android builds its splash screen from this color and the icon.
    background_color: "#ffffff",
    theme_color: "#eeeeee",
    icons: [
      ...[48, 72, 96, 128, 144, 192, 256, 384, 512, 1024].map((size) => ({
        src: `/icons/icon-${size}.png`,
        sizes: `${size}x${size}`,
        type: "image/png",
      })),
      ...(["maskable", "monochrome"] as const).flatMap((purpose) =>
        [192, 512].map((size) => ({
          src: `/icons/${purpose}-${size}.png`,
          sizes: `${size}x${size}`,
          type: "image/png",
          purpose,
        })),
      ),
    ],
  };
}
