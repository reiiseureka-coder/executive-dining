import { useSyncExternalStore } from "react";

// 保存した候補へのメモ（P9）。このブラウザ内にのみ保存する。
const KEY = "executive-dining:saved-memos:v1";
const EVENT = "executive-dining:saved-memos";
let fallback = "{}";

function snapshot() {
  try {
    return localStorage.getItem(KEY) ?? fallback;
  } catch {
    return fallback;
  }
}
function subscribe(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener(EVENT, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(EVENT, callback);
  };
}
export function parseMemos(raw: string): Record<string, string> {
  try {
    const value: unknown = JSON.parse(raw);
    if (!value || typeof value !== "object" || Array.isArray(value)) return {};
    return Object.fromEntries(
      Object.entries(value).filter(
        (entry): entry is [string, string] => typeof entry[1] === "string",
      ),
    );
  } catch {
    return {};
  }
}
export function useSavedMemos() {
  const raw = useSyncExternalStore(subscribe, snapshot, () => "{}");
  const memos = parseMemos(raw);
  function setMemo(id: string, memo: string) {
    const next = { ...parseMemos(snapshot()) };
    if (memo.trim()) next[id] = memo;
    else delete next[id];
    fallback = JSON.stringify(next);
    try {
      localStorage.setItem(KEY, fallback);
    } catch {
      // 保存できない環境では画面内のみ保持する
    }
    window.dispatchEvent(new Event(EVENT));
  }
  return { memos, setMemo };
}
