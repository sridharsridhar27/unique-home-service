/**
 * @react-three/fiber 9.8 (the latest) still creates a THREE.Clock inside every <Canvas>, and
 * three r0.187 logs a deprecation warning for it. Nothing in our code uses THREE.Clock, so hide
 * just that one message in the browser. Remove this file once fiber switches to THREE.Timer.
 */
const MESSAGE = "THREE.Clock: This module has been deprecated";

if (typeof window !== "undefined") {
  const warn = console.warn.bind(console);
  console.warn = (...args: unknown[]) => {
    if (typeof args[0] === "string" && args[0].startsWith(MESSAGE)) return;
    warn(...args);
  };
}

export {};
