# Tests

These tests should be able to run on any system, given that hardware requirements are met.
The hardware tests run in CI on an [AVR Test HAT](https://github.com/TomSawyerLabs/mcu-hil) on a Raspberry Pi (see [CI hardware](#ci-hardware)).

### Minimum "Full" Test System Setup

- ATmega8u2 connected to the USB port of the test system.
- Permissions to access usb devices as the current user.
- AVRDUDE setup to program the ATmega8u2
  - `$AVRDUDE` names a program that runs `avrdude` with the correct `-c`, `-B`, `-P`, and `-p` options. Running it without arguments should communicate with and identify the ATmega8u2.
- `avr-gcc` and avr-libc, to build the application the launch test flashes ([`firmware/blink.c`](firmware/blink.c)). It expects the ATmega8u2 at 16 MHz and flashes an LED on PC7 while it runs.

## Goals

1. ✅ Functionality testing
2. 💯% code coverage (This will take **much more** hardware!)

## Tests

The tests use Node's built-in test runner ([`node:test`](https://nodejs.org/api/test.html)) with a thin wrapper around the executable. Node runs the TypeScript directly, so there is no build step.

To run these tests on your system, you need [Node.js](https://nodejs.org) 22.18 or newer.

`npm run test:standalone` runs only the tests that need no hardware.

Then run:

```bash
npm install
npm test
```

### Standalone Tests<!-- Happy to change the name of these or how tests are filtered -->

Some tests expect a compatible `usb` device to be attached.

To run only the standalone tests, use:

```bash
npm test -- standalone
```

### Coverage and CI stats

`test/coverage.sh` is what CI runs in every test job. After `./bootstrap.sh`, it builds dfu-programmer with `--coverage` in `build-cov/` (out of tree), runs `make check` and the Node tests, and writes JUnit results to `test-results/` and an lcov report of `src/` to `coverage.lcov`. It needs [gcovr](https://gcovr.com); set `GCOV` for clang (`llvm-cov gcov`, or `xcrun llvm-cov gcov` on macOS). It runs only the hardware-free tests unless you name others:

```bash
./bootstrap.sh
test/coverage.sh               # make check + test/standalone.ts
test/coverage.sh "test/*.ts"   # everything, with the hardware attached
```

Run it before configuring in-tree: configure refuses an out-of-tree build once the source tree is configured.

The `make check` unit tests write JUnit too when `UNIT_JUNIT_DIR` is set (see `test/unit/unit.h`).

In CI ([`build.yml`](../.github/workflows/build.yml)), every platform's job and the hardware job upload their results, and one job merges them with [standalone-stats](https://github.com/cinderblock/github-action-standalone-stats) into the [stats dashboard](https://dfu-programmer.github.io/dfu-programmer/stats/), the README badges, and a comment on each pull request.

### Software Environment

Available environment variables:

 - `$TARGET` - The correct "target" argument that dfu-programmer should use for the attached device.
 - `$AVRDUDE` - A path to avrdude with needed flags. Just add "-U flash:r:-:h" to read the flash memory as hex bytes

## CI hardware

The `Hardware` job in `.github/workflows/build.yml` runs on a Raspberry Pi 5 with the AVR Test HAT, set up by [TomSawyerLabs/hil-runner](https://github.com/TomSawyerLabs/hil-runner):

- The Pi boots its OS into RAM over the network for every job, and registers a one-job (JIT) runner with the labels `self-hosted`, `linux`, `ARM64`, and `avr-test-hat`. Nothing a job does survives the reboot that follows it.
- Before each job, the runner powers the ATmega8u2 off and on and leaves it in its DFU bootloader on the Pi's USB port.
- `$AVRDUDE` reaches the ATmega8u2 over ISP through the HAT (`linuxspi`), and `$TARGET` is `atmega8u2`.
- The image has the build dependencies (autotools, `libusb-1.0-0-dev`, `avrdude`, `gcovr`, `avr-gcc`); the workflow installs Node.
- The HAT's Test Activity LED flashes for the whole job, and its PC7 LED while the launch test's application runs.
- It runs for pull requests from forks too. Every job starts from a fresh RAM image, so a PR can't leave anything behind.

To set up another machine, see hil-runner's README.
