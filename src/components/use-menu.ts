"use client";

import { useEffect, useId, useRef, useState } from "react";

/**
 * The behaviour of a menu button: arrow keys, Home and End move between the
 * entries, Escape closes and returns to the button, a click outside closes.
 * Entries are the elements with role="menuitem" inside the menu.
 */
export function useMenu() {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const menuId = useId();

  useEffect(() => {
    if (!open) return;
    const onPointer = (event: PointerEvent) => {
      if (!wrapRef.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", onPointer);
    return () => document.removeEventListener("pointerdown", onPointer);
  }, [open]);

  const close = () => {
    setOpen(false);
    buttonRef.current?.focus();
  };

  const items = () => Array.from(menuRef.current?.querySelectorAll<HTMLElement>('[role="menuitem"]') ?? []);

  const onMenuKey = (event: React.KeyboardEvent) => {
    const list = items();
    const index = list.indexOf(document.activeElement as HTMLElement);
    let next = -1;
    if (event.key === "Escape") {
      event.preventDefault();
      close();
      return;
    }
    if (event.key === "Tab") {
      setOpen(false);
      return;
    }
    if (event.key === "ArrowDown") next = (index + 1) % list.length;
    else if (event.key === "ArrowUp") next = (index - 1 + list.length) % list.length;
    else if (event.key === "Home") next = 0;
    else if (event.key === "End") next = list.length - 1;
    if (next >= 0) {
      event.preventDefault();
      list[next]?.focus();
    }
  };

  const openAt = (last: boolean) => {
    setOpen(true);
    requestAnimationFrame(() => {
      const list = items();
      list[last ? list.length - 1 : 0]?.focus();
    });
  };

  const onButtonKey = (event: React.KeyboardEvent) => {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      openAt(event.key === "ArrowUp");
    } else if (event.key === "Escape" && open) {
      event.preventDefault();
      setOpen(false);
    }
  };

  return {
    open,
    close,
    wrapRef,
    buttonProps: {
      ref: buttonRef,
      type: "button" as const,
      "aria-haspopup": "menu" as const,
      "aria-expanded": open,
      "aria-controls": open ? menuId : undefined,
      // A click made with Enter or Space has detail 0 and moves into the menu.
      onClick: (event: React.MouseEvent) => {
        if (open) setOpen(false);
        else if (event.detail === 0) openAt(false);
        else setOpen(true);
      },
      onKeyDown: onButtonKey,
    },
    menuProps: { id: menuId, role: "menu", ref: menuRef, onKeyDown: onMenuKey },
  };
}
