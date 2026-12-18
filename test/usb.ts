import { describe, test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { runDfuTargeted, waitForDevice } from "./util/dfu.ts";
import { buildBlink, parseIhex } from "./util/firmware.ts";

// We currently use a consistent line ending for all platforms
const EOL = "\n";

/**
 * Basic tests that should work with a sample device connected via USB.
 *
 * No side channel verification with avrdude.
 */

describe("Basic Communication with Hardware", () => {
  // reset and launch drop the target off USB; start each test once it is back (#120).
  beforeEach(() => waitForDevice());

  test("Command: reset", async () => {
    const run = runDfuTargeted(["reset"]);
    const exitCode = await run.exitCode;
    const { stdout, stderr } = run;

    assert.equal(exitCode, 0);
    assert.equal(stdout, "");
    assert.equal(stderr, "");
  });

  test("Command: launch", async () => {
    const run = runDfuTargeted(["launch"]);
    const exitCode = await run.exitCode;
    const { stdout, stderr } = run;

    assert.equal(exitCode, 0);
    assert.equal(stdout, "");
    assert.equal(stderr, "");
  });

  test("Device missing", async () => {
    {
      // MAYBE: Use reset.sh script instead of this block
      const run = runDfuTargeted(["reset"]);
      const exitCode = await run.exitCode;
      const { stdout, stderr } = run;

      assert.equal(exitCode, 0);
      assert.equal(stdout, "");
      assert.equal(stderr, "");
    }

    // Run immediately after reset command.
    // TODO: Hold the device in reset for a while to ensure it's not detected.
    {
      const run = runDfuTargeted(["launch"]);
      const exitCode = await run.exitCode;
      const { stdout, stderr } = run;

      assert.equal(exitCode, 3);
      assert.equal(stdout, "");
      assert.equal(stderr, `dfu-programmer: no device present.${EOL}`);
    }
  });

  test("Read flash to stdout after erase", async () => {
    {
      const run = runDfuTargeted(["erase", "--force"]);
      const exitCode = await run.exitCode;
      const { stdout, stderr } = run;

      assert.equal(exitCode, 0);
      assert.equal(stdout, "");
      assert.equal(stderr, `Erasing flash...  Success${EOL}Checking memory from 0x0 to 0xFFF...  Empty.${EOL}`);
    }
    {
      const run = runDfuTargeted(["read"]);
      const exitCode = await run.exitCode;
      const { stdout, stderr } = run;

      assert.equal(exitCode, 0);
      assert.equal(stdout, `:00000001FF${EOL}`);
      assert.equal(
        stderr,
        `Reading 0x1000 bytes...${EOL}Success${EOL}Memory is blank, returning a single blank page.${EOL}Use --force to return the entire memory regardless.${EOL}Dumping 0x80 bytes from address offset 0x0.${EOL}`,
      );
    }
  });

  /**
   * Flash test/firmware/blink.c, which writes a marker to EEPROM, flashes the HAT's PC7 LED for
   * two seconds, and jumps back into the bootloader. Needs avr-gcc and avr-libc.
   */
  test("Command: launch runs the application", async () => {
    // New for every run, so a marker an earlier run left in EEPROM can't pass.
    const marker = randomBytes(4).readUInt32LE();
    const { hex, cleanup } = await buildBlink(marker);
    try {
      for (const args of [["erase", "--force"], ["flash", hex], ["launch"]]) {
        const run = runDfuTargeted(args);
        assert.equal(await run.exitCode, 0, `${args[0]}: ${run.stderr}`);
      }

      await waitForDevice({ timeout: 10000 });

      // The bootloader refuses reads until a chip erase, which also leaves the flash blank again.
      const erase = runDfuTargeted(["erase", "--force"]);
      assert.equal(await erase.exitCode, 0, `erase: ${erase.stderr}`);

      const read = runDfuTargeted(["read", "--eeprom", "--force"]);
      assert.equal(await read.exitCode, 0, `read --eeprom: ${read.stderr}`);
      assert.equal(parseIhex(read.stdout).readUInt32LE(0), marker, "the application didn't write its marker");
    } finally {
      await cleanup();
    }
  });
});
