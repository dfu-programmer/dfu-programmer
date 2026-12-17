import { run } from "./run.ts";
import { join } from "node:path";
import { setTimeout as sleep } from "node:timers/promises";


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
 * Wait until the target answers in its DFU bootloader, such as after it re-enumerates from a
 * reset or launch. Polls with a read-only command; throws if it isn't back within `timeoutMs`.
 */
export async function waitForDevice(timeoutMs = 10_000) {
  const deadline = Date.now() + timeoutMs;
  for (;;) {
    const run = runDfuTargeted(["get", "bootloader-version"]);
    if ((await run.exitCode) === 0) return;
    if (Date.now() >= deadline) {
      throw new Error(`${target} not in its DFU bootloader after ${timeoutMs} ms: ${run.stderr.trim()}`);
    }
    await sleep(50);
  }
}
