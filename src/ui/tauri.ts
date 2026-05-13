import { listen } from "@tauri-apps/api/event";
import { invoke } from "@tauri-apps/api/core";
import type { ProcessSnapshot } from "./types";
import { useDashboardStore } from "./store";

type ProcessLogEvent = { outletId: string; chunk: string };

export async function bootTauriEventBridge() {
  await listen<ProcessSnapshot>("dashcam://process/snapshot", (event) => {
    useDashboardStore.getState().upsertProcess(event.payload);
  });
  await listen<ProcessLogEvent>("dashcam://process/log", (event) => {
    useDashboardStore.getState().appendLog(event.payload.outletId, event.payload.chunk);
  });
}

export async function startProcess(args: {
  outletId: string;
  argv: string[];
  cwd?: string;
  env?: Record<string, string>;
  projectRoot?: string;
}) {
  return invoke<void>("start_process", args);
}

export async function stopProcess(args: { outletId: string; force?: boolean }) {
  return invoke<void>("stop_process", args);
}

export async function restartProcess(args: {
  outletId: string;
  argv: string[];
  cwd?: string;
  env?: Record<string, string>;
  projectRoot?: string;
}) {
  return invoke<void>("restart_process", args);
}

export async function applyWindowSettings(args: {
  opacity: number;
  alwaysOnTop: boolean;
  pinToTop: boolean;
}) {
  // Opacity is handled in the frontend via background alpha; backend sets OS-level always-on-top.
  return invoke<void>("apply_window_settings", {
    alwaysOnTop: args.alwaysOnTop,
    pinToTop: args.pinToTop
  });
}

export async function openOutletWindow(args: { outletId: string; title?: string }) {
  return invoke<void>("open_outlet_window", args);
}

