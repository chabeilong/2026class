import { computeDraggedPosition } from '../shared/drag';
import type { DragStartPayload, WindowPosition } from '../shared/types';

export interface PetDragDependencies {
  getCursorPosition: () => WindowPosition;
  movePetWindow: (position: WindowPosition) => void;
  savePosition: (position: WindowPosition) => void;
  onDragStateChange?: (dragging: boolean) => void;
  frameIntervalMs?: number;
}

export class PetDragController {
  private readonly dependencies: PetDragDependencies;
  private readonly frameIntervalMs: number;
  private dragOffset: DragStartPayload | null = null;
  private timer: ReturnType<typeof setInterval> | null = null;
  private latestPosition: WindowPosition | null = null;

  constructor(dependencies: PetDragDependencies) {
    this.dependencies = dependencies;
    this.frameIntervalMs = dependencies.frameIntervalMs ?? 16;
  }

  isDragging(): boolean {
    return this.dragOffset !== null;
  }

  getLatestPosition(): WindowPosition | null {
    return this.latestPosition;
  }

  start(offset: DragStartPayload): void {
    this.stopTimer();
    this.dragOffset = {
      offsetX: offset.offsetX,
      offsetY: offset.offsetY,
    };
    this.updatePosition();
    this.dependencies.onDragStateChange?.(true);
    this.timer = setInterval(() => {
      this.updatePosition();
    }, this.frameIntervalMs);
  }

  end(): WindowPosition | null {
    if (this.dragOffset === null) {
      return null;
    }
    this.updatePosition();
    this.stopTimer();
    const finalPosition = this.latestPosition;
    this.dragOffset = null;
    this.dependencies.onDragStateChange?.(false);
    if (finalPosition) {
      this.dependencies.savePosition(finalPosition);
    }
    return finalPosition;
  }

  private updatePosition(): void {
    if (this.dragOffset === null) {
      return;
    }
    const cursor = this.dependencies.getCursorPosition();
    const position = computeDraggedPosition(cursor, this.dragOffset);
    this.latestPosition = position;
    this.dependencies.movePetWindow(position);
  }

  private stopTimer(): void {
    if (this.timer !== null) {
      clearInterval(this.timer);
      this.timer = null;
    }
  }
}
