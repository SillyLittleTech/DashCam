import React from "react";
import type { Layout } from "react-grid-layout";
import GridLayout, { WidthProvider } from "react-grid-layout";
import { clsx } from "clsx";
import { bootTauriEventBridge, applyWindowSettings } from "./tauri";
import { useDashboardStore } from "./store";
import type { OutletDefinition } from "./types";
import { TerminalOutlet } from "./outlets/TerminalOutlet";
import { WebviewOutlet } from "./outlets/WebviewOutlet";
import { ButtonsOutlet } from "./outlets/ButtonsOutlet";
import { SettingsPanel } from "./SettingsPanel";
import { getRoute } from "./router";

const ResponsiveGridLayout = WidthProvider(GridLayout);

function defaultLayout(outlets: OutletDefinition[]): Layout[] {
  const baseW = 6;
  return outlets.map((o, idx) => ({
    i: o.id,
    x: (idx % 2) * baseW,
    y: Math.floor(idx / 2) * 8,
    w: baseW,
    h: 8,
    minW: 4,
    minH: 4
  }));
}

export function App() {
  const outlets = useDashboardStore((s) => s.outlets);
  const projectRoot = useDashboardStore((s) => s.projectRoot);
  const setProjectRoot = useDashboardStore((s) => s.setProjectRoot);
  const settings = useDashboardStore((s) => s.settings);
  const toggleSettings = useDashboardStore((s) => s.toggleSettings);
  const setOpacity = useDashboardStore((s) => s.setOpacity);
  const setAlwaysOnTop = useDashboardStore((s) => s.setAlwaysOnTop);
  const setPinToTop = useDashboardStore((s) => s.setPinToTop);

  const route = React.useMemo(() => getRoute(), []);

  const [layout, setLayout] = React.useState<Layout[]>(() => {
    try {
      const raw = localStorage.getItem("dashcam.layout");
      if (raw) return JSON.parse(raw) as Layout[];
    } catch {
      // ignore
    }
    return defaultLayout(outlets);
  });

  React.useEffect(() => {
    bootTauriEventBridge().catch(() => {});
  }, []);

  React.useEffect(() => {
    applyWindowSettings({
      opacity: settings.opacity,
      alwaysOnTop: settings.alwaysOnTop,
      pinToTop: settings.pinToTop
    }).catch(() => {});
  }, [settings.opacity, settings.alwaysOnTop, settings.pinToTop]);

  if (route.kind === "outlet") {
    const outlet = outlets.find((o) => o.id === route.outletId);
    if (!outlet) {
      return (
        <div className="appRoot">
          <div className="topBar" data-tauri-drag-region>
            <div className="brand" data-tauri-drag-region>
              <div className="brandTitle" data-tauri-drag-region>
                Outlet not found
              </div>
              <div className="brandSubtitle" data-tauri-drag-region>
                This window references a missing outlet id.
              </div>
            </div>
          </div>
        </div>
      );
    }
    return (
      <div
        className="appRoot"
        style={{
          ["--bg" as never]: `rgba(16, 18, 22, ${settings.opacity.toFixed(2)})`
        }}
      >
        <div className="gridWrap" style={{ height: "100vh", paddingTop: 18 }}>
          <div className="tile" style={{ height: "100%" }}>
            <OutletTile outlet={outlet} projectRoot={projectRoot} />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      className="appRoot"
      style={{
        // Perceived transparency via background alpha.
        ["--bg" as never]: `rgba(16, 18, 22, ${settings.opacity.toFixed(2)})`
      }}
    >
      <div className="topBar" data-tauri-drag-region>
        <div className="brand" data-tauri-drag-region>
          <div className="brandTitle" data-tauri-drag-region>
            DashCam
          </div>
          <div className="brandSubtitle" data-tauri-drag-region>
            Multi-process dashboard for your project
          </div>
        </div>
        <div className="barActions">
          <input
            className="input"
            style={{ width: 320 }}
            placeholder="Project root (e.g. /path/to/repo)"
            value={projectRoot}
            onChange={(e) => setProjectRoot(e.target.value)}
          />
          <button className={clsx("button", "buttonPrimary")} onClick={toggleSettings}>
            Settings
          </button>
        </div>
      </div>

      {settings.showSettings ? (
        <SettingsPanel
          opacity={settings.opacity}
          alwaysOnTop={settings.alwaysOnTop}
          pinToTop={settings.pinToTop}
          onOpacity={setOpacity}
          onAlwaysOnTop={setAlwaysOnTop}
          onPinToTop={setPinToTop}
        />
      ) : null}

      <div className="gridWrap">
        <ResponsiveGridLayout
          className="layout"
          layout={layout}
          cols={12}
          rowHeight={34}
          margin={[14, 14]}
          containerPadding={[0, 0]}
          draggableHandle=".tileHeader"
          onLayoutChange={(next: Layout[]) => {
            setLayout(next);
            try {
              localStorage.setItem("dashcam.layout", JSON.stringify(next));
            } catch {
              // ignore
            }
          }}
        >
          {outlets.map((outlet) => (
            <div key={outlet.id}>
              <OutletTile outlet={outlet} projectRoot={projectRoot} />
            </div>
          ))}
        </ResponsiveGridLayout>
      </div>
    </div>
  );
}

function OutletTile(props: { outlet: OutletDefinition; projectRoot: string }) {
  const { outlet, projectRoot } = props;
  return (
    <div className="tile">
      {outlet.type === "terminal_process" ? (
        <TerminalOutlet outlet={outlet} projectRoot={projectRoot} />
      ) : outlet.type === "webview" ? (
        <WebviewOutlet outlet={outlet} />
      ) : outlet.type === "buttons" ? (
        <ButtonsOutlet outlet={outlet} projectRoot={projectRoot} />
      ) : (
        <div className="tileBody">
          <div className="muted">Unknown outlet type.</div>
        </div>
      )}
    </div>
  );
}

