import { create } from "zustand";
import type { OutletDefinition, ProcessSnapshot } from "./types";

type SettingsState = {
  showSettings: boolean;
  opacity: number; // 0.35..1 (UI background alpha, not OS window opacity)
  alwaysOnTop: boolean;
  pinToTop: boolean;
};

type DashboardState = {
  projectRoot: string;
  outlets: OutletDefinition[];
  processes: Record<string, ProcessSnapshot>;
  settings: SettingsState;
  setProjectRoot: (path: string) => void;
  updateOutlet: (id: string, patch: Partial<OutletDefinition>) => void;
  toggleSettings: () => void;
  setOpacity: (opacity: number) => void;
  setAlwaysOnTop: (value: boolean) => void;
  setPinToTop: (value: boolean) => void;
  upsertProcess: (snap: ProcessSnapshot) => void;
  appendLog: (outletId: string, chunk: string) => void;
};

const defaultOutlets: OutletDefinition[] = [
  {
    id: "dev_server",
    type: "terminal_process",
    title: "Dev Server",
    description: "Start/stop your dev server and watch logs in one place.",
    buttons: {
      start: { id: "start", label: "Start", argv: ["npm", "run", "dev"] },
      restart: { id: "restart", label: "Restart", argv: ["npm", "run", "dev"] }
    }
  },
  {
    id: "playwright_codegen",
    type: "terminal_process",
    title: "Playwright Codegen",
    description: "Launch codegen against a local URL.",
    buttons: {
      start: {
        id: "start",
        label: "Start",
        argv: ["npx", "playwright", "codegen", "http://localhost:5173"]
      }
    }
  },
  {
    id: "preview_web",
    type: "webview",
    title: "Web Preview",
    description: "Preview a URL inside DashCam.",
    url: "http://localhost:5173"
  },
  {
    id: "quick_actions",
    type: "buttons",
    title: "Quick Actions",
    description: "Reusable project commands (customize later).",
    buttons: [
      { id: "install", label: "Install", argv: ["npm", "install"] },
      { id: "test", label: "Test", argv: ["npm", "test"] }
    ]
  }
];

function loadJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function saveJson(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore
  }
}

export const useDashboardStore = create<DashboardState>((set, get) => ({
  projectRoot: loadJson<string>("dashcam.projectRoot", ""),
  outlets: loadJson<OutletDefinition[]>("dashcam.outlets", defaultOutlets),
  processes: {},
  settings: loadJson<SettingsState>("dashcam.settings", {
    showSettings: false,
    opacity: 0.92,
    alwaysOnTop: false,
    pinToTop: false
  }),
  setProjectRoot: (path) => {
    set({ projectRoot: path });
    saveJson("dashcam.projectRoot", path);
  },
  updateOutlet: (id, patch) => {
    const next = get().outlets.map((o) => (o.id === id ? ({ ...o, ...patch } as OutletDefinition) : o));
    set({ outlets: next });
    saveJson("dashcam.outlets", next);
  },
  toggleSettings: () => {
    const next = !get().settings.showSettings;
    set({ settings: { ...get().settings, showSettings: next } });
    saveJson("dashcam.settings", get().settings);
  },
  setOpacity: (opacity) => {
    const clamped = Math.max(0.35, Math.min(1, opacity));
    set({ settings: { ...get().settings, opacity: clamped } });
    saveJson("dashcam.settings", get().settings);
  },
  setAlwaysOnTop: (value) => {
    set({ settings: { ...get().settings, alwaysOnTop: value } });
    saveJson("dashcam.settings", get().settings);
  },
  setPinToTop: (value) => {
    set({ settings: { ...get().settings, pinToTop: value } });
    saveJson("dashcam.settings", get().settings);
  },
  upsertProcess: (snap) =>
    set((state) => ({
      processes: { ...state.processes, [snap.outletId]: snap }
    })),
  appendLog: (outletId, chunk) =>
    set((state) => {
      const existing =
        state.processes[outletId] ??
        ({ outletId, status: { state: "idle" }, log: "" } as ProcessSnapshot);
      const nextLog = (chunk + existing.log).slice(0, 40000);
      return {
        processes: {
          ...state.processes,
          [outletId]: { ...existing, log: nextLog }
        }
      };
    })
}));

