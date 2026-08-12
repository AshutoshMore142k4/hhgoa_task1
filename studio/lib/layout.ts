// Measured geometry of assets/id card rename.png (1024x1536), extracted by flood-fill
// and scanline analysis — see tools/prep-assets.mjs for the arch measurement.
export const CARD = { w: 1024, h: 1536 };
export const PFP = { w: 1024, h: 1024 };

// Canvases are sized up by this factor while drawing stays in the coordinates above.
// At 1x the QR box only affords ~3.7 px per QR module, which is marginal once X
// downscales a shared image; 2x clears the floor and sharpens text and the barcode too.
export const EXPORT_SCALE = 2;

export const ARCH = { x: 329, y: 412, w: 361, h: 529 }; // photo window
export const NAMEPLATE = { x: 154, y: 953, w: 710, h: 111 };
export const TITLEBAR = { x: 178, y: 1074, w: 659, h: 73 };

// Labels + dashed rules are pre-printed in the template. These are where the
// user-supplied value goes, below the dashed line, sized to clear the curvy divider ~y1228.
export const STACK_VALUE = { x1: 120, x2: 459, y: 1213 };
export const BUILDERID_VALUE = { x1: 555, x2: 897, y: 1213 };

// Outer border rect of the template's hatched "QR CODE HERE" placeholder; borders run
// x130..319 and y1274..1435, so the drawable interior is inset ~4px on each side.
export const QRBOX = { x: 130, y: 1274, w: 190, h: 162 };
export const QRBOX_INSET = 5; // cream panel painted over the hatching, inside the border

export const BARCODE_BOX = { x: 662, y: 1329, w: 214, h: 55 };

export const CARD_GREEN = "#06571E";
export const CARD_CREAM = "#F9E4C1";
export const CARD_PINK = "#CE0E4D";
export const CARD_GOLD = "#FBB802";

// Replaced with the real Imbue / Victor Mono family names once next/font wires them up.
export const FONT_DISPLAY = "Georgia, 'Times New Roman', serif";
export const FONT_MONO = "'Courier New', Courier, monospace";
