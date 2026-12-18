export const columns = 12;
const maxRows = 256;

export function overlaps(a, b) {
  return a.positionX < b.positionX + b.width && a.positionX + a.width > b.positionX &&
    a.positionY < b.positionY + b.height && a.positionY + a.height > b.positionY;
}

export function accepts(items, candidate, definition) {
  const { positionX, positionY, width, height } = candidate;
  return !!definition && [positionX, positionY, width, height].every(Number.isInteger) &&
    width >= definition.minimumSize.width && width <= definition.maximumSize.width &&
    height >= definition.minimumSize.height && height <= definition.maximumSize.height &&
    positionX >= 0 && positionX + width <= columns && positionY >= 0 && positionY + height <= maxRows &&
    !items.some(item => item.id !== candidate.id && overlaps(item, candidate));
}

export function firstPosition(items, definition, id = crypto.randomUUID()) {
  const candidate = { id, widgetKey: definition.key, ...definition.defaultSize, configuration: null };
  for (let positionY = 0; positionY + candidate.height <= maxRows; positionY++)
    for (let positionX = 0; positionX + candidate.width <= columns; positionX++) {
      const placement = { ...candidate, positionX, positionY };
      if (accepts(items, placement, definition)) return placement;
    }
  return null;
}

export const instantiate = defaults => defaults.map(item => ({ ...item, id: crypto.randomUUID(), configuration: null }));
