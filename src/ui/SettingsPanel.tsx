import React from "react";

export function SettingsPanel(props: {
  opacity: number;
  alwaysOnTop: boolean;
  pinToTop: boolean;
  onOpacity: (value: number) => void;
  onAlwaysOnTop: (value: boolean) => void;
  onPinToTop: (value: boolean) => void;
}) {
  return (
    <div className="settingsPanel">
      <div className="settingsTitle">Window</div>
      <div className="fieldRow">
        <label className="muted" style={{ width: 120 }}>
          Transparency
        </label>
        <input
          className="slider"
          type="range"
          min={0.35}
          max={1}
          step={0.01}
          value={props.opacity}
          onChange={(e) => props.onOpacity(Number(e.target.value))}
        />
        <div className="muted" style={{ width: 44, textAlign: "right" }}>
          {Math.round(props.opacity * 100)}%
        </div>
      </div>
      <div className="divider" />
      <div className="fieldRow">
        <label className="muted" style={{ width: 120 }}>
          Always on top
        </label>
        <input
          type="checkbox"
          checked={props.alwaysOnTop}
          onChange={(e) => props.onAlwaysOnTop(e.target.checked)}
        />
        <div className="muted">Pin above other windows</div>
      </div>
      <div className="divider" />
      <div className="fieldRow">
        <label className="muted" style={{ width: 120 }}>
          Pin to top edge
        </label>
        <input
          type="checkbox"
          checked={props.pinToTop}
          onChange={(e) => props.onPinToTop(e.target.checked)}
        />
        <div className="muted">Snap this window to y=0</div>
      </div>
    </div>
  );
}

