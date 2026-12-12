import { useLayoutEffect, type RefObject } from "react";
import type { Object3D } from "three";

/** layer 0: both views · layer 1: UV view only · layer 2: normal view only (soft shadows) */
export const UV_LAYER = 1;
export const NORMAL_ONLY = 2;

/** puts every mesh inside the group on one render layer */
export function useLayer(ref: RefObject<Object3D | null>, layer: number) {
  useLayoutEffect(() => {
    ref.current?.traverse((o) => o.layers.set(layer));
  }, [ref, layer]);
}
