// Pointer events and bounding rectangles use viewport pixels. Styles and grid tracks use layout pixels.
export function layoutScale(element) {
  const document = element.ownerDocument;
  return element.currentCSSZoom || Number.parseFloat(
    document?.defaultView?.getComputedStyle?.(document.body).zoom
  ) || 1;
}

export function layoutRect(element) {
  const { left, top, right, bottom, width, height } = element.getBoundingClientRect();
  const scale = layoutScale(element);
  return { left: left / scale, top: top / scale, right: right / scale, bottom: bottom / scale,
    width: width / scale, height: height / scale };
}
