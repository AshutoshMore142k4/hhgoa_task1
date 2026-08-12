import { Imbue, Victor_Mono, Archivo_Black } from "next/font/google";

// Imbue + Victor Mono are the families hhgoa.com itself loads.
export const imbue = Imbue({ variable: "--font-imbue", subsets: ["latin"], weight: ["400", "700", "900"] });
export const victorMono = Victor_Mono({ variable: "--font-victor-mono", subsets: ["latin"], weight: ["400", "700"] });
// The card artwork's name plate is a heavy grotesque, not Imbue.
export const archivoBlack = Archivo_Black({ variable: "--font-archivo-black", subsets: ["latin"], weight: "400" });
