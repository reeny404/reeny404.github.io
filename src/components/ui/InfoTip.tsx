"use client";

import { useId, type ReactNode } from "react";
import s from "./ui.module.css";

/** 아이콘과 이름만 보이고 본문은 hover나 포커스 때 펼쳐지는 보충 설명. 터치에서는 눌러서 포커스되면 열리고, Esc로 닫힘 */
export function InfoTip({ label, children }: { label: string; children: ReactNode }) {
  const id = useId();
  return (
    <span className={s.tip}>
      <button
        type="button"
        className={s.tipButton}
        aria-describedby={id}
        onKeyDown={(e) => {
          if (e.key === "Escape") e.currentTarget.blur();
        }}
      >
        <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
          <circle cx="8" cy="8" r="6.5" fill="none" stroke="currentColor" strokeWidth="1.3" />
          <path d="M8 7.2v4" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
          <circle cx="8" cy="4.9" r="0.85" fill="currentColor" />
        </svg>
        {label}
      </button>
      <span role="tooltip" id={id} className={s.tipBody}>
        <span className={s.tipCard}>{children}</span>
      </span>
    </span>
  );
}
