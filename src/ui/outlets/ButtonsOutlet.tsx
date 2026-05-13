import React from "react";
import type { ButtonsOutletDefinition, CommandButton } from "../types";
import { openOutletWindow, startProcess } from "../tauri";
import { useDashboardStore } from "../store";

export function ButtonsOutlet(props: { outlet: ButtonsOutletDefinition; projectRoot: string }) {
  const snap = useDashboardStore((s) => s.processes[props.outlet.id]);

  async function run(btn: CommandButton) {
    await startProcess({
      outletId: props.outlet.id,
      argv: btn.argv,
      cwd: btn.cwd,
      env: btn.env,
      projectRoot: props.projectRoot
    });
  }

  async function onPopOut() {
    await openOutletWindow({ outletId: props.outlet.id, title: props.outlet.title });
  }

  return (
    <>
      <div className="tileHeader">
        <div>
          <div className="tileTitle">{props.outlet.title}</div>
          <div className="tileDesc">{props.outlet.description ?? "One-click commands."}</div>
        </div>
        <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
          <button className="button" onClick={onPopOut}>
            Pop out
          </button>
          <div className="statusPill">{snap?.status?.state ?? "idle"}</div>
        </div>
      </div>
      <div className="tileBody">
        <div className="buttonRow">
          {props.outlet.buttons.map((b) => (
            <button key={b.id} className="button buttonPrimary" onClick={() => run(b)}>
              {b.label}
            </button>
          ))}
        </div>
        <div className="logBox">{snap?.log?.trim() ? snap.log : "Output will appear here."}</div>
      </div>
    </>
  );
}

