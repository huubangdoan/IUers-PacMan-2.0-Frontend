export function cyclePreviewIndex(index, offset, itemCount) {
  if (itemCount <= 0) return 0;
  return ((index + offset) % itemCount + itemCount) % itemCount;
}
