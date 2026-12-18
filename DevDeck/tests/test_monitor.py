"""Run from the project directory with python3 -m unittest discover -s tests."""
import unittest
from unittest.mock import Mock, patch

import monitor


class MonitorTest(unittest.TestCase):
    def test_rates(self):
        self.assertEqual(monitor.kibps(5120, 1024, 2), 2)
        self.assertEqual(monitor.kibps(0, 2048, 1), 0)
        self.assertEqual(monitor.kibps(10**15, 0, 1), 9999999)

    def test_panels(self):
        for second in ('00', '3C', '3D'):
            port = Mock()
            port.read_until.side_effect = [b'booting', f'DEVDECK/1 P1=0x3C P2=0x{second}\n'.encode()]
            monitor.identify(port)
            port.write.assert_not_called()

    def test_no_primary(self):
        port = Mock()
        port.read_until.return_value = b'DEVDECK/1 P1=0x00 P2=0x3C\n'
        with self.assertRaisesRegex(RuntimeError, 'OLED 1 is missing'):
            monitor.identify(port)

    def test_firmware_message(self):
        port = Mock(in_waiting=0)
        with patch.object(monitor, 'sample_stream', return_value=[(26, 64, 14, 32, 3891, 184)]):
            monitor.stream(port, once=True)
        port.write.assert_called_once_with(b'DD1,26,64,14,32,3891,184\n')
