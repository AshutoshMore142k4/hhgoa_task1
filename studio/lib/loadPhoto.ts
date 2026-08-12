const HEIC_RE = /\.(heic|heif)$/i;

function isHeic(file: File): boolean {
  return file.type === "image/heic" || file.type === "image/heif" || HEIC_RE.test(file.name);
}

// Browsers other than Safari can't decode HEIC, so the converter is pulled in only
// when an iPhone photo actually shows up — it never touches the main bundle.
export async function loadPhoto(file: File): Promise<ImageBitmap> {
  let source: Blob = file;

  if (isHeic(file)) {
    try {
      source = await createImageBitmap(file).then(
        () => file,
        async () => {
          const { heicTo } = await import("heic-to");
          return heicTo({ blob: file, type: "image/jpeg", quality: 0.92 });
        }
      );
    } catch {
      const { heicTo } = await import("heic-to");
      source = await heicTo({ blob: file, type: "image/jpeg", quality: 0.92 });
    }
  }

  // imageOrientation honours EXIF rotation so portrait phone shots aren't sideways.
  return createImageBitmap(source, { imageOrientation: "from-image" });
}
