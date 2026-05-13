export type OutletType = "terminal_process" | "webview" | "buttons";

export type CommandButton = {
  id: string;
  label: string;
  argv: string[];
  cwd?: string;
  env?: Record<string, string>;
  showTerminal?: boolean;
};

export type OutletDefinitionBase = {
  id: string;
  title: string;
  description?: string;
  type: OutletType;
};

export type TerminalOutletDefinition = OutletDefinitionBase & {
  type: "terminal_process";
  buttons: {
    start: CommandButton;
    stop?: CommandButton;
    restart?: CommandButton;
    extra?: CommandButton[];
  };
};

export type WebviewOutletDefinition = OutletDefinitionBase & {
  type: "webview";
  url: string;
};

export type ButtonsOutletDefinition = OutletDefinitionBase & {
  type: "buttons";
  buttons: CommandButton[];
};

export type OutletDefinition =
  | TerminalOutletDefinition
  | WebviewOutletDefinition
  | ButtonsOutletDefinition;

export type ProcessStatus =
  | { state: "idle" }
  | { state: "starting" }
  | { state: "running"; pid: number }
  | { state: "stopping" }
  | { state: "restarting" }
  | { state: "failed"; message: string };

export type ProcessSnapshot = {
  outletId: string;
  status: ProcessStatus;
  lastExitCode?: number;
  log: string;
};

