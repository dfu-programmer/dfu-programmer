import { run } from "./run.ts";
import { join } from "node:path";


const bin = process.env.DFU ?? join(import.meta.dirname, "../../", "src/dfu-programmer");
const target = process.env.TARGET ?? "atmega8u2";


/**
 * Run the dfu-programmer binary with custom arguments.
 */
export function runDfu(args: string[] = []) {
  return run(bin, args);
}

/**
 * Run the dfu-programmer binary with custom arguments and the local target pre-pended.
 */
export function runDfuTargeted(args: string[] = []) {
  return runDfu([target, ...args]);
}

/**
 * Wait until the target answers in DFU mode, e.g. after a reset or launch, while it re-enumerates on USB.
 * Rejects with the last attempt's output if it isn't back within the timeout.
 */
export async function waitForDevice({ timeout = 5000, interval = 100 } = {}) {
  const deadline = Date.now() + timeout;
  for (;;) {
    const run = runDfuTargeted(["get", "bootloader-version"]);
    const exitCode = await run.exitCode;
    if (exitCode === 0) return;
    if (Date.now() >= deadline) {
      throw new Error(`Device not back in DFU mode after ${timeout} ms (exit ${exitCode}): ${run.stderr.trim()}`);
    }
    await new Promise((resolve) => setTimeout(resolve, interval));
  }
}
