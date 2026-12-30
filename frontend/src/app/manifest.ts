import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Infierno Dome — Arena Deportiva",
    short_name: "Infierno Dome",
    description: "Clases funcionales, Academia de Fútbol Infantil y Torneos Nocturnos.",
    start_url: "/",
    display: "standalone",
    background_color: "#050506",
    theme_color: "#050506",
    icons: [
      {
        src: "/logo-infierno-dome.jpg",
        sizes: "512x512",
        type: "image/jpeg",
      },
    ],
  };
}
