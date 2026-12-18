"""DevDeck v0.1. Local USB telemetry. No web server, sign-in or network credentials."""
import argparse
import re
import sys
import time
from datetime import datetime

import psutil
import serial
from serial.tools import list_ports


def find_port():
    candidates = sorted({p.device for p in list_ports.comports()
                         if p.vid is not None or
                         p.device.startswith(('/dev/cu.usb', '/dev/cu.SLAB', '/dev/cu.wchusb'))})
    if not candidates:
        raise RuntimeError("No USB serial port found. Try a data cable and check Tools > Port in Arduino IDE.")
    if len(candidates) == 1:
        return candidates[0]
    print("Choose the same USB port you used in Arduino IDE.")
    for i, port in enumerate(candidates, 1):
        print(f"  {i}. {port}")
    n = input("Port number > ").strip()
    if n.isdigit() and 1 <= int(n) <= len(candidates):
        return candidates[int(n)-1]
    raise RuntimeError("No port selected. Run again with the ESP32 plugged in.")


def identify(device):
    # Listen for an announcement before sending any metrics.
    end = time.monotonic() + 9
    while time.monotonic() < end:
        line = device.read_until(b'\n', 180)
        match = re.search(rb'DEVDECK/1 P1=0x([0-9A-F]{2}) P2=0x([0-9A-F]{2})', line)
        if match:
            a, b = (int(x, 16) for x in match.groups())
            if not a:
                raise RuntimeError("DevDeck answered but OLED 1 is missing. Unplug USB. Check VDD to 3V3, "
                                   "GND to GND, SCK to 22 and SDA to 21, then reconnect.")
            print(f"OLED 1 at 0x{a:02X}. " + (f"OLED 2 at 0x{b:02X}." if b else "One-screen mode."))
            return
    raise RuntimeError("No DevDeck greeting. Check the selected port, upload the sketch and close Serial Monitor.")


def kibps(current, previous, seconds):
    return min(9999999, max(0, round((current-previous)/1024/max(seconds, 0.001))))


def sample_stream():
    psutil.cpu_percent(interval=None)  # Prime psutil's non-blocking measurement.
    last = psutil.net_io_counters()
    start = time.monotonic()
    while True:
        time.sleep(1.0)
        net = psutil.net_io_counters()
        tick = time.monotonic()
        cpu = min(100, max(0, round(psutil.cpu_percent(interval=None))))
        ram = min(100, max(0, round(psutil.virtual_memory().percent)))
        clock = datetime.now()
        rx = kibps(net.bytes_recv, last.bytes_recv, tick-start) if net and last else 0
        tx = kibps(net.bytes_sent, last.bytes_sent, tick-start) if net and last else 0
        last, start = net, tick
        yield cpu, ram, clock.hour, clock.minute, rx, tx


def stream(device, once):
    print("Live stats. Press Control-C to stop.")
    for cpu, ram, hour, minute, rx, tx in sample_stream():
        frame = f"DD1,{cpu},{ram},{hour},{minute},{rx},{tx}\n".encode('ascii')
        if device is not None:
            if device.in_waiting:
                device.read(device.in_waiting)
            device.write(frame)
        print(f"\r{hour:02d}:{minute:02d}  CPU {cpu:3}%   RAM {ram:3}%   IN {rx:7}   OUT {tx:7} KiB/s", end="", flush=True)
        if once:
            print()
            return


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    mode = parser.add_mutually_exclusive_group()
    mode.add_argument("--preview", action="store_true", help="Show local stats in Terminal without any hardware")
    mode.add_argument("--port", help="Use a named serial device, e.g. /dev/cu.usbserial-0001")
    parser.add_argument("--once", action="store_true", help="Send one update and exit")
    args = parser.parse_args()
    if args.preview:
        stream(None, args.once)
    else:
        port = args.port or find_port()
        print(f"Listening on {port}. Close Arduino Serial Monitor if it is open.")
        with serial.Serial(port, 115200, timeout=0.35, write_timeout=2) as device:
            identify(device)
            stream(device, args.once)


if __name__ == "__main__":
    try:
        main()
    except KeyboardInterrupt:
        print("\nStopped.")
    except (RuntimeError, OSError, serial.SerialException, EOFError) as exc:
        print(f"\n{exc}", file=sys.stderr)
        sys.exit(1)
