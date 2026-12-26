"use client";

import { useEffect, useState } from "react";

const TEXT_INPUT = /^(text|search|email|tel|url|number|password|date|datetime-local|month|time|week)$/;

function isEditable(el: Element | null) {
  if (!(el instanceof HTMLElement)) return false;
  if (el.isContentEditable || el instanceof HTMLTextAreaElement || el instanceof HTMLSelectElement) return true;
  return el instanceof HTMLInputElement && TEXT_INPUT.test(el.type);
}

/**
 * true while the visitor is typing in a form field — on phones that is when the on-screen keyboard is up,
 * so fixed bottom bars should step aside instead of covering the field.
 */
export function useEditingField() {
  const [editing, setEditing] = useState(false);
  useEffect(() => {
    const update = () => setEditing(isEditable(document.activeElement));
    // focusout fires before focus lands on the next element, so read activeElement a tick later
    const onOut = () => setTimeout(update, 0);
    document.addEventListener("focusin", update);
    document.addEventListener("focusout", onOut);
    return () => {
      document.removeEventListener("focusin", update);
      document.removeEventListener("focusout", onOut);
    };
  }, []);
  return editing;
}
