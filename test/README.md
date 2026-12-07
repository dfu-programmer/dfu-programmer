# Tests

These tests should be able to run on any system, given that hardware requirements are met.
The hardware tests run in CI on an [AVR Test HAT](https://github.com/TomSawyerLabs/mcu-hil) on a Raspberry Pi (see [CI hardware](#ci-hardware)).

### Minimum "Full" Test System Setup

- ATmega8u2 connected to the USB port of the test system.
- Permissions to access usb devices as the current user.
- AVRDUDE setup to program the ATmega8u2
  - `$AVRDUDE` names a program that runs `avrdude` with the correct `-c`, `-B`, `-P`, and `-p` options. Running it without arguments should communicate with and identify the ATmega8u2.

## Goals

1. ✅ Functionality testing
2. 💯% code coverage (This will take **much more** hardware!)

## Tests

The tests use Node's built-in test runner ([`node:test`](https://nodejs.org/api/test.html)) with a thin wrapper around the executable. Node runs the TypeScript directly, so there is no build step.

To run these tests on your system, you need [Node.js](https://nodejs.org) 22.18 or newer.

`npm run test:standalone` runs only the tests that need no hardware (CI runs these on every push and pull request).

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

### Software Environment

Available environment variables:

 - `$TARGET` - The correct "target" argument that dfu-programmer should use for the attached device.
 - `$AVRDUDE` - A path to avrdude with needed flags. Just add "-U flash:r:-:h" to read the flash memory as hex bytes

## CI hardware

`.github/workflows/test.yml` runs on a Raspberry Pi 5 with the AVR Test HAT, set up by [TomSawyerLabs/hil-runner](https://github.com/TomSawyerLabs/hil-runner):

- The Pi boots its OS into RAM over the network for every job, and registers a one-job (JIT) runner with the labels `self-hosted`, `linux`, `ARM64`, and `avr-test-hat`. Nothing a job does survives the reboot that follows it.
- Before each job, the runner powers the ATmega8u2 off and on and leaves it in its DFU bootloader on the Pi's USB port.
- `$AVRDUDE` reaches the ATmega8u2 over ISP through the HAT (`linuxspi`), and `$TARGET` is `atmega8u2`.
- The image has the build dependencies (autotools, `libusb-1.0-0-dev`, `avrdude`); the workflow installs Node.

To set up another machine, see hil-runner's README.
