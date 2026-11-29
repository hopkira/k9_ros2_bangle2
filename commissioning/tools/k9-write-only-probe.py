import asyncio
import hmac
import os
import time
from pathlib import Path

from bleak import BleakClient
from bleak.backends.device import BLEDevice

ADDRESS = "E5:5D:2D:CE:6E:E7"
CHALLENGE, SAMPLE, AUTH = [
    f"7c90000{i}-8e40-4f90-a6b1-923b72a62ca0" for i in (2, 3, 4)
]

async def run():
    device = BLEDevice(ADDRESS, "K9 Teleop", {"path": "/org/bluez/hci0/dev_" + ADDRESS.replace(":", "_")}, 0)
    if device is None:
        print("Watch not discovered")
        return
    async with BleakClient(device, timeout=7) as client:
        nonce = os.urandom(16)
        key = bytes.fromhex((Path.home() / ".config/k9/watch.key").read_text().strip())
        proof = hmac.digest(key, b"K9TELEOP1" + nonce, "sha256")
        async def authenticate():
            await client.write_gatt_char(CHALLENGE, nonce, response=True)
            while bytes(await client.read_gatt_char(AUTH)) != proof:
                await asyncio.sleep(.1)
        await asyncio.wait_for(authenticate(), 3)
        print("Authenticated")
        worst = 0
        for count in range(1, 101):
            started = time.monotonic()
            await asyncio.wait_for(client.write_gatt_char(CHALLENGE, os.urandom(12), response=True), 1)
            elapsed = time.monotonic() - started
            worst = max(worst, elapsed)
            if count % 25 == 0:
                print(f"{count} GATT acknowledgements, slowest {1000*worst:.0f} ms")
            await asyncio.sleep(max(0, .1 - elapsed))
        await asyncio.sleep(1)
    print("Disconnected")

asyncio.run(run())
