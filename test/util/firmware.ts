import { execFile } from "node:child_process";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { promisify } from "node:util";

const exec = promisify(execFile);

/**
 * Build test/firmware/blink.c for the ATmega8u2 with avr-gcc, with `marker` as its MARKER.
 *
 * Resolves with the ihex file's path and a cleanup that removes it.
 */
export async function buildBlink(marker: number) {
  const dir = await mkdtemp(join(tmpdir(), "dfu-blink-"));
  const elf = join(dir, "blink.elf");
  const hex = join(dir, "blink.hex");
  await exec("avr-gcc", [
    "-mmcu=atmega8u2",
    "-Os",
    "-Wall",
    "-Wextra",
    "-Werror",
    "-DF_CPU=16000000UL",
    `-DMARKER=0x${marker.toString(16)}UL`,
    "-o",
    elf,
    join(import.meta.dirname, "../firmware/blink.c"),
  ]);
  await exec("avr-objcopy", ["-O", "ihex", "-R", ".eeprom", elf, hex]);
  return { hex, cleanup: () => rm(dir, { recursive: true, force: true }) };
}

/**
 * The bytes of an ihex image's data records, as one buffer starting at address 0. Gaps are 0xFF.
 */
export function parseIhex(text: string) {
  const bytes: number[] = [];
  for (const line of text.split(/\r?\n/)) {
    if (!line.startsWith(":")) continue;
    const record = Buffer.from(line.slice(1), "hex");
    const [length, addressHigh, addressLow, type] = record;
    if (type !== 0x00) continue; // only data; the 8u2's EEPROM needs no extended addresses
    const address = (addressHigh << 8) | addressLow;
    for (let i = 0; i < length; i++) bytes[address + i] = record[4 + i];
  }
  return Buffer.from(Array.from(bytes, (b) => b ?? 0xff));
}
