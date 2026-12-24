import { DOUBLE_CLICK_WINDOW_MS, SINGLE_CLICK_DELAY_MS } from '@shared/constants';
import {
  type MouseEvent as ReactMouseEvent,
  type PointerEvent as ReactPointerEvent,
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react';

import { bridge } from '../lib/bridge';

export interface UsePetDragOptions {
  onSingleClick: () => void;
  onDoubleClick: () => void;
  clicksEnabled?: boolean;
}

export interface PetDragHandlers {
  onPointerDown: (event: ReactPointerEvent<HTMLElement>) => void;
  onPointerMove: (event: ReactPointerEvent<HTMLElement>) => void;
  onPointerUp: (event: ReactPointerEvent<HTMLElement>) => void;
  onPointerCancel: (event: ReactPointerEvent<HTMLElement>) => void;
  onContextMenu: (event: ReactMouseEvent<HTMLElement>) => void;
}

export interface PetDragState {
  dragging: boolean;
  handlers: PetDragHandlers;
}

const DRAG_THRESHOLD_PX = 4;

export function usePetDrag(options: UsePetDragOptions): PetDragState {
  const [dragging, setDragging] = useState(false);
  const callbacksRef = useRef(options);
  callbacksRef.current = options;
  const pointerIdRef = useRef<number | null>(null);
  const startRef = useRef({ x: 0, y: 0 });
  const draggingRef = useRef(false);
  const singleClickTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastClickAtRef = useRef(0);

  const clearSingleClickTimer = useCallback(() => {
    if (singleClickTimerRef.current !== null) {
      clearTimeout(singleClickTimerRef.current);
      singleClickTimerRef.current = null;
    }
  }, []);

  const resetPointer = useCallback(() => {
    pointerIdRef.current = null;
    draggingRef.current = false;
    setDragging(false);
  }, []);

  const handlePointerDown = useCallback((event: ReactPointerEvent<HTMLElement>) => {
    if (event.button !== 0) {
      return;
    }
    event.preventDefault();
    pointerIdRef.current = event.pointerId;
    startRef.current = { x: event.clientX, y: event.clientY };
    draggingRef.current = false;
    event.currentTarget.setPointerCapture(event.pointerId);
  }, []);

  const handlePointerMove = useCallback(
    (event: ReactPointerEvent<HTMLElement>) => {
      if (pointerIdRef.current !== event.pointerId || draggingRef.current) {
        return;
      }
      const dx = event.clientX - startRef.current.x;
      const dy = event.clientY - startRef.current.y;
      if (dx * dx + dy * dy < DRAG_THRESHOLD_PX * DRAG_THRESHOLD_PX) {
        return;
      }
      draggingRef.current = true;
      setDragging(true);
      clearSingleClickTimer();
      lastClickAtRef.current = 0;
      void bridge.dragStart({ offsetX: startRef.current.x, offsetY: startRef.current.y });
    },
    [clearSingleClickTimer],
  );

  const handlePointerUp = useCallback(
    (event: ReactPointerEvent<HTMLElement>) => {
      if (pointerIdRef.current !== event.pointerId) {
        return;
      }
      if (event.currentTarget.hasPointerCapture(event.pointerId)) {
        event.currentTarget.releasePointerCapture(event.pointerId);
      }
      pointerIdRef.current = null;
      if (draggingRef.current) {
        draggingRef.current = false;
        setDragging(false);
        void bridge.dragEnd();
        return;
      }
      if (callbacksRef.current.clicksEnabled === false) {
        clearSingleClickTimer();
        lastClickAtRef.current = 0;
        return;
      }
      const now = Date.now();
      if (
        singleClickTimerRef.current !== null &&
        now - lastClickAtRef.current <= DOUBLE_CLICK_WINDOW_MS
      ) {
        clearSingleClickTimer();
        lastClickAtRef.current = 0;
        callbacksRef.current.onDoubleClick();
        return;
      }
      lastClickAtRef.current = now;
      clearSingleClickTimer();
      singleClickTimerRef.current = setTimeout(() => {
        singleClickTimerRef.current = null;
        lastClickAtRef.current = 0;
        callbacksRef.current.onSingleClick();
      }, SINGLE_CLICK_DELAY_MS);
    },
    [clearSingleClickTimer],
  );

  const handlePointerCancel = useCallback(
    (event: ReactPointerEvent<HTMLElement>) => {
      if (pointerIdRef.current !== event.pointerId) {
        return;
      }
      const wasDragging = draggingRef.current;
      resetPointer();
      if (wasDragging) {
        void bridge.dragEnd();
      }
    },
    [resetPointer],
  );

  const handleContextMenu = useCallback((event: ReactMouseEvent<HTMLElement>) => {
    event.preventDefault();
    void bridge.showPetContextMenu();
  }, []);

  useEffect(
    () => () => {
      if (singleClickTimerRef.current !== null) {
        clearTimeout(singleClickTimerRef.current);
      }
      if (draggingRef.current) {
        void bridge.dragEnd();
      }
    },
    [],
  );

  return {
    dragging,
    handlers: {
      onPointerDown: handlePointerDown,
      onPointerMove: handlePointerMove,
      onPointerUp: handlePointerUp,
      onPointerCancel: handlePointerCancel,
      onContextMenu: handleContextMenu,
    },
  };
}
