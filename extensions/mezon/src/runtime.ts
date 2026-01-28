import type { MoltbotRuntime } from "clawdbot/plugin-sdk";

let mezonRuntime: MoltbotRuntime | undefined;

export function setMezonRuntime(runtime: MoltbotRuntime): void {
  mezonRuntime = runtime;
}

export function getMezonRuntime(): MoltbotRuntime {
  if (!mezonRuntime) {
    throw new Error("Mezon runtime not initialized");
  }
  return mezonRuntime;
}
