/** Calls to the backoffice API. Errors carry the server's message (and its list of problems). */
export class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
    public problems: string[] = [],
  ) {
    super(message);
  }
}

async function call<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`/api/admin/${path}`, {
    ...init,
    credentials: "same-origin",
    headers: init?.body ? { "content-type": "application/json" } : undefined,
  });
  const body = await response.json().catch(() => ({}));
  if (!response.ok) throw new ApiError(body.error ?? `Erreur ${response.status}`, response.status, body.problems);
  return body as T;
}

export interface Me {
  login: string;
  repo: string;
  branch: string;
  local: boolean;
}
export interface Snapshot {
  head: string;
  files: Record<string, string>;
  assets: string[];
}
export interface HistoryItem {
  sha: string;
  message: string;
  date: string;
  url: string;
}
export type Change = { path: string; content: string } | { path: string; blob: string } | { path: string; delete: true };

export const api = {
  me: () => call<Me>("me"),
  content: () => call<Snapshot>("content"),
  blob: (data: string) => call<{ id: string }>("blob", { method: "POST", body: JSON.stringify({ data }) }),
  publish: (base: string, message: string, changes: Change[]) =>
    call<{ sha: string }>("publish", { method: "POST", body: JSON.stringify({ base, message, changes }) }),
  history: () => call<HistoryItem[]>("history"),
  revert: (sha: string) => call<{ sha: string }>("revert", { method: "POST", body: JSON.stringify({ sha }) }),
  logout: () => call("logout", { method: "POST", body: "{}" }),
};

/** Shrinks an image to 2000 px on its long side and encodes it as WebP; returns base64 and a small preview. */
export async function prepareImage(file: File): Promise<{ data: string; preview: string; width: number; height: number }> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, 2000 / Math.max(bitmap.width, bitmap.height));
  const draw = (w: number, h: number) => {
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    canvas.getContext("2d")!.drawImage(bitmap, 0, 0, w, h);
    return canvas;
  };
  const width = Math.round(bitmap.width * scale);
  const height = Math.round(bitmap.height * scale);
  const full = draw(width, height).toDataURL("image/webp", 0.86);
  const thumbScale = Math.min(1, 480 / Math.max(width, height));
  const preview = draw(Math.round(width * thumbScale), Math.round(height * thumbScale)).toDataURL("image/webp", 0.7);
  return { data: full.split(",")[1], preview, width, height };
}
