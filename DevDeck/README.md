# DevDeck

I wanted to check what my Mac was doing without leaving my editor. I built a USB dashboard with a classic ESP32 and two 0.96-inch OLEDs. The left screen shows CPU and memory usage. The right shows incoming and outgoing network traffic. Both show local time.

![DevDeck displaying CPU, memory and network traffic on two OLED screens beside my MacBook](../assets/devdeck/devdeck-displays.webp)

*Both screens running at 03:52. The left shows 1% CPU and 59% memory usage. The right shows 5 KiB/s coming in and 2 KiB/s going out.*

## What runs where

A [Python monitor](monitor.py) samples the computer once a second using psutil. It waits for the board to identify itself, then sends a short line over USB serial at 115200 baud. The [C++ sketch](DevDeckSolo/DevDeckSolo.ino) validates each field, draws the pixels and drives the displays using Arduino Wire. If five seconds pass without a valid sample, the displays return to a waiting screen.

Both OLEDs can have the same address. A separate I2C bus for each screen lets the ESP32 update them independently. The firmware checks 0x3C and 0x3D on both buses.

## Get the project

To check out just this folder with a recent version of Git, run the following in Terminal.

```sh
git clone --filter=blob:none --sparse https://github.com/wahwaeknoor-2008/wahwaeknoor-2008.git devdeck-source
cd devdeck-source
git sparse-checkout set DevDeck
cd DevDeck
```

## Wire the displays

Use a classic ESP32 development board, a USB data cable, jumper wires and one or two 3.3 V-compatible 128 × 64 I2C OLED modules with onboard pull-ups. Disconnect USB before changing any wiring. Match labels, since pin order varies. The two OLEDs share the board’s 3V3 and GND through the breadboard rails. Keep the ESP32 beside the breadboard if it is too wide to fit.

| Module pin | First display | Second display (optional) |
| --- | --- | --- |
| GND | GND | GND |
| VDD or VCC | 3V3 | 3V3 |
| SCK or SCL | GPIO22 | GPIO26 |
| SDA | GPIO21 | GPIO25 |

Power the ESP32 through its USB port only. An optional normally open button between GPIO27 and GND swaps the views or switches pages with one screen.

| USB connection | Shared power rails |
| --- | --- |
| ![Side view of the USB cable, ESP32 and OLED modules](../assets/devdeck/devdeck-prototype.webp) | ![Overhead view showing the shared breadboard rails and jumper wires](../assets/devdeck/devdeck-wiring.webp) |
| The ESP32 sits beside the breadboard, leaving the rows free. | The OLEDs share power and ground. Each has its own clock and data wires. |

## Upload and run

1. Install [ESP32 support for Arduino IDE](https://docs.espressif.com/projects/arduino-esp32/en/latest/installing.html). Open **DevDeckSolo/DevDeckSolo.ino**. For a generic classic board select **ESP32 Dev Module**, the matching USB port and upload speed **115200**. The sketch uses the built-in Wire library. It defaults to SSD1306. Set the corresponding SH1106 flag for an SH1106 module.
2. Upload the sketch. Look for **OLED 1 OK**. If the display stays blank, check Serial Monitor at 115200. P1=0x00 means the first screen did not initialize. Unplug USB and check power, SDA and SCK. P2=0x00 is expected with one display.
3. Close Serial Monitor and run `bash start.sh` from this folder on your Mac with Python 3 installed. The first run creates a local virtual environment and installs [two packages](requirements.txt). Select the same port if prompted. Keep the process running. Press Control-C to stop it.

Try `bash start.sh --preview` without hardware. Network rates are totals across interfaces, including local and virtual traffic. K means KiB/s and M means MiB/s. RAM is the percentage reported by psutil.

## Test without live data

With the monitor stopped, open Arduino Serial Monitor, select Newline and send `DD1,26,64,14,32,3891,184`. The screens should briefly show 26% CPU, 64% RAM, 14:32, 3.7 MiB/s in and 184 KiB/s out. The last two fields use KiB/s on the wire.

After the first launcher run, use `.venv/bin/python -m unittest discover -s tests` to test the Python monitor’s handshake, rate calculation, error handling and message format.

## Print the optional stand

![CAD render of the proposed stand with sample readings on both screens](stand.webp)

*The render shows a printable stand design. I tested the electronics on a breadboard with a MacBook. The stand has not been physically fit-tested.*

Start with the [window gauge](print/DevDeck-test.stl). Hold its 23.6 × 13.6 mm opening over a lit display without pressing on the glass. Check that the full startup border is visible. Adjust the [OpenSCAD dimensions](print/DevDeck.scad) if needed. Print the [face](print/DevDeck-face.stl) and [base](print/DevDeck-base.stl) separately in millimetres, flat at 100% scale. The longer foot goes behind the face. Allow space for the headers and mount the boards by their edges.

## License

The [MIT license](LICENSE) applies to the contents of this DevDeck folder only.
