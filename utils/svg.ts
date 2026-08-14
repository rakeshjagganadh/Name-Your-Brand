export function safeSvgToDataUrl(svgString: string): string {
  if (!svgString) return '';
  try {
    const encoded = btoa(unescape(encodeURIComponent(svgString)));
    return `data:image/svg+xml;base64,${encoded}`;
  } catch (e) {
    try {
      return `data:image/svg+xml;utf8,${encodeURIComponent(svgString)}`;
    } catch {
      return '';
    }
  }
}
