/*
 * The application the hardware tests (test/usb.ts) flash to show that `launch` starts it.
 *
 * It writes MARKER to the start of EEPROM, flashes the AVR Test HAT's PC7 LED for two
 * seconds, then jumps back into the DFU bootloader, where the test reads the marker back.
 *
 * For the ATmega8u2 on the HAT, clocked at 16 MHz (lfuse 0xFF: the HAT's crystal, no CKDIV8):
 *
 *   avr-gcc -mmcu=atmega8u2 -Os -DF_CPU=16000000UL -DMARKER=0x12345678UL -o blink.elf blink.c
 */
#include <avr/eeprom.h>
#include <avr/io.h>
#include <avr/wdt.h>
#include <stdint.h>
#include <util/delay.h>

#ifndef MARKER
#error "Build with -DMARKER=<32-bit value>"
#endif

/* The Atmel DFU bootloader's entry: the 4 KiB boot section at the top of the 8 KiB flash. */
#define BOOTLOADER_BYTE_ADDRESS 0x1000

int main(void) {
  /* `launch` starts the application through a watchdog reset, which leaves the watchdog on. */
  MCUSR &= ~_BV(WDRF);
  wdt_disable();

  eeprom_update_dword((uint32_t *)0, MARKER);

  DDRC |= _BV(PC7);
  for (uint8_t i = 0; i < 20; i++) {
    PINC = _BV(PC7); /* writing PINx toggles the pin */
    _delay_ms(100);
  }

  /* Hand over in the reset state, as if the bootloader had just started. */
  DDRC = 0;
  PORTC = 0;
  eeprom_busy_wait();
  ((void (*)(void))(BOOTLOADER_BYTE_ADDRESS / 2))();
  __builtin_unreachable();
}
