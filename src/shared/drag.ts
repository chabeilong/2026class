import type { DragStartPayload, Rectangle, WindowPosition, WindowSize } from './types';

export function computeDraggedPosition(
  cursor: WindowPosition,
  offset: DragStartPayload,
): WindowPosition {
  return {
    x: Math.round(cursor.x - offset.offsetX),
    y: Math.round(cursor.y - offset.offsetY),
  };
}

export function getDefaultPetPosition(
  workArea: Rectangle,
  windowSize: WindowSize,
  margin = 24,
): WindowPosition {
  return {
    x: Math.round(workArea.x + workArea.width - windowSize.width - margin),
    y: Math.round(workArea.y + workArea.height - windowSize.height - margin),
  };
}
