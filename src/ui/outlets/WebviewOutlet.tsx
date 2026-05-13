import React from "react";
import type { WebviewOutletDefinition } from "../types";
import { invoke } from "@tauri-apps/api/core";
import { useDashboardStore } from "../store";

export function WebviewOutlet(props: { outlet: WebviewOutletDefinition }) {
  const updateOutlet = useDashboardStore((s) => s.updateOutlet);
  const [url, setUrl] = React.useState(props.outlet.url);

  React.useEffect(() => {
    setUrl(props.outlet.url);
  }, [props.outlet.url]);

  async function openDevWindow() {
    await invoke("open_webview_window", { outletId: props.outlet.id, url });
  }

  function persistUrl() {
    updateOutlet(props.outlet.id, { url } as Partial<WebviewOutletDefinition>);
  }

  return (
    <>
      <div className="tileHeader">
        <div>
          <div className="tileTitle">{props.outlet.title}</div>
          <div className="tileDesc">{props.outlet.description ?? url}</div>
        </div>
        <div className="statusPill">webview</div>
      </div>
      <div className="tileBody">
        <div className="fieldRow">
          <input
            className="input"
            style={{ flex: 1, minWidth: 220 }}
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="https://example.com or http://localhost:5173"
          />
          <button className="button" onClick={persistUrl}>
            Save
          </button>
        </div>
        <div className="buttonRow">
          <button className="button buttonPrimary" onClick={openDevWindow}>
            Open dev window
          </button>
          <a className="button" href={url} target="_blank" rel="noreferrer">
            Open in browser
          </a>
        </div>
        <div className="logBox">
          <div className="muted">
            Embedded previews vary by site/CSP. Use “Open dev window” for a full Tauri Webview with
            devtools.
          </div>
          <div style={{ height: 10 }} />
          <iframe
            title={props.outlet.title}
            src={url}
            style={{
              width: "100%",
              height: "420px",
              border: "1px solid rgba(255,255,255,0.12)",
              borderRadius: 12,
              background: "rgba(0,0,0,0.18)"
            }}
          />
        </div>
      </div>
    </>
  );
}

