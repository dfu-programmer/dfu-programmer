# dfu-programmer

dfu-programmer is an implementation of the Device Firmware Upgrade class USB driver that enables firmware upgrades for various USB enabled (with the correct bootloader) Atmel chips.
This program was created because the Atmel "FLIP" program for flashing devices does not support flashing via USB on Linux, and because standard DFU loaders do not work for Atmel's chips.

Check out the Atmel website for more information.
They are kind enough to provide generally correct specifications this implementation is based on.

The project website is http://dfu-programmer.github.io and you can use that to check for updates.

All official [builds](https://github.com/dfu-programmer/dfu-programmer/actions) and [releases](https://github.com/dfu-programmer/dfu-programmer/releases) are on [GitHub](https://github.com/dfu-programmer/dfu-programmer).

[![Build dfu-programmer](https://github.com/dfu-programmer/dfu-programmer/actions/workflows/build.yml/badge.svg)](https://github.com/dfu-programmer/dfu-programmer/actions/workflows/build.yml)
[![tests](https://dfu-programmer.github.io/dfu-programmer/stats/badges/tests.svg)](https://dfu-programmer.github.io/dfu-programmer/stats/)
[![coverage](https://dfu-programmer.github.io/dfu-programmer/stats/badges/coverage.svg)](https://dfu-programmer.github.io/dfu-programmer/stats/)

[![tests trend](https://dfu-programmer.github.io/dfu-programmer/stats/badges/tests-trend.svg)](https://dfu-programmer.github.io/dfu-programmer/stats/) [![coverage trend](https://dfu-programmer.github.io/dfu-programmer/stats/badges/coverage-trend.svg)](https://dfu-programmer.github.io/dfu-programmer/stats/)

## Simple install procedure for Unix/Linux/MAC

```bash
tar -xzf dfu-programmer-<version>.tar.gz # unpack the sources
```

_or_

```bash
git clone https://github.com/dfu-programmer/dfu-programmer.git
```

```bash
cd dfu-programmer # change to the top-level directory
```

> If the source was checked-out from GitHub, run the following command.
> You may also need to do this if your libusb is in a non-standard location, or if the build fails to find it for some reason.
> This command requires that `autoconf` is installed (`sudo apt-get install autoconf`).
> 
> ```bash
> ./bootstrap.sh # regenerate base config files
> ```

```bash
./configure # regenerate configure and run it
```

> Optionally you can specify where dfu-programmer gets installed using the `--prefix=` option to the `./configure` command.
> See `./configure --help` for more details.

> If usb library is not available try getting `sudo apt-get install libusb-1.0-0-dev`.

```bash
make # build dfu-programmer
sudo make install # install dfu-programmer
```

> Instructions for installing autocompletion will also be displayed during `make` (or `make bash-completion`).

### Running without root on Linux

`make install` also installs `70-dfu-programmer.rules` into udev's rules directory (found with `pkg-config udev`; choose another with `./configure --with-udevrulesdir=DIR`, or skip it with `--without-udevrulesdir`).
The rules give the logged-in user access to every supported bootloader.
Load them with `sudo udevadm control --reload-rules`, then replug the device.

If you didn't install from source, `dfu-programmer --targets-udev` prints the same rules:

```bash
dfu-programmer --targets-udev | sudo tee /etc/udev/rules.d/70-dfu-programmer.rules
sudo udevadm control --reload-rules
```

## Build procedure for Windows

Building Windows apps from source is never quite as simple...
Firstly you need [MSYS2](https://www.msys2.org) with its developer tools.
See `.github/workflows/build.yml` for examples of building on Windows and the needed tools.

If you install the correct packages with `pacman` from an MSYS2 **UCRT64** shell, header and lib files will be installed in the correct locations:

```sh
pacman -S automake-wrapper autoconf-wrapper make mingw-w64-ucrt-x86_64-gcc mingw-w64-ucrt-x86_64-libusb
```

MSYS2 no longer ships 32-bit (i686) packages, so only 64-bit Windows builds are published.

Follow the same install instructions as above.

## Windows Driver Files

Windows's built-in WinUSB driver should work out of the box.

### Atmel FLIP

Atmel's [FLIP programmer](https://www.microchip.com/en-us/development-tool/flip) also uses libusb-win32, so we can take advantage of Atmel's official certified drivers.

### Zadig

[Zadig](https://zadig.akeo.ie) is another popular tool for managing the current USB driver for devices on your system.
It can be used to install the libusb-win32, libusbK, WinUSB, or "USB Serial (CDC)" drivers.
All but "USB Serial (CDC)" will work with dfu-programmer.

## Testing & Coverage

Since most testing depends on hardware, we've set up a custom GitHub Action Runner on a dedicated Raspberry Pi.
Every push and pull request also runs the hardware-free tests on Linux, macOS, and Windows. Test results and coverage from all of them are merged on the [stats dashboard](https://dfu-programmer.github.io/dfu-programmer/stats/).
Read more about the tests [here](test/README.md).

## Currently Supported Chips

<details><summary>8051 based controllers</summary>

- at89c51snd1c
- at89c51snd2c
- at89c5130
- at89c5131
- at89c5132

</details>

<details><summary>AVR based controllers</summary>

- at90usb1287
- at90usb1286
- at90usb1287-4k
- at90usb1286-4k
- at90usb647
- at90usb646
- at90usb162
- at90usb82
- atmega32u6
- atmega32u4
- atmega32u2
- atmega16u4
- atmega16u2
- atmega8u2

</details>

<details><summary>AVR32 based controllers</summary>

- at32uc3a0128
- at32uc3a1128
- at32uc3a0256
- at32uc3a1256
- at32uc3a0512
- at32uc3a1512
- at32uc3a0512es
- at32uc3a1512es
- at32uc3a364
- at32uc3a364s
- at32uc3a3128
- at32uc3a3128s
- at32uc3a3256
- at32uc3a3256s
- at32uc3a4256s
- at32uc3b064
- at32uc3b164
- at32uc3b0128
- at32uc3b1128
- at32uc3b0256
- at32uc3b1256
- at32uc3b0256es
- at32uc3b1256es
- at32uc3b0512
- at32uc3b1512
- at32uc3c064
- at32uc3c0128
- at32uc3c0256
- at32uc3c0512
- at32uc3c164
- at32uc3c1128
- at32uc3c1256
- at32uc3c1512
- at32uc3c264
- at32uc3c2128
- at32uc3c2256
- at32uc3c2512

</details>

<details><summary>XMEGA based controllers</summary>

- atxmega64a1u
- atxmega128a1u
- atxmega64a3u
- atxmega128a3u
- atxmega192a3u
- atxmega256a3u
- atxmega16a4u
- atxmega32a4u
- atxmega64a4u
- atxmega128a4u
- atxmega256a3bu
- atxmega64b1
- atxmega128b1
- atxmega64b3
- atxmega128b3
- atxmega64c3
- atxmega128c3
- atxmega256c3
- atxmega384c3
- atxmega16c4
- atxmega32c4

</details>

<details><summary>Experimental support for ST cortex M4</summary>

- stm32f4_B
- stm32f4_C
- stm32f4_E
- stm32f4_G

</details>