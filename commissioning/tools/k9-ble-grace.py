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
        received = asyncio.Event()
        token = None
        def on_sample(_, data):
            if len(data) == 20 and data[8:] == token:
                received.set()
        await client.start_notify(SAMPLE, on_sample)
        for n in range(1, 101):
            received.clear()
            token = os.urandom(12)
            started = time.monotonic()
            stage = "write response"
            async def exchange():
                nonlocal stage
                await client.write_gatt_char(CHALLENGE, token, response=True)
                stage = "notification"
                await received.wait()
            try:
                await asyncio.wait_for(exchange(), .25)
            except TimeoutError:
                print(f"Request {n} timed out at {stage}; token {token.hex()}")
                async def inspect_sample():
                    for delay in (.1, .9, 2, 2):
                        await asyncio.sleep(delay)
                        try:
                            value = await asyncio.wait_for(client.read_gatt_char(SAMPLE), .7)
                            print(f"{time.monotonic()-started:.2f}s: read matches={value[8:] == token}, link={client.is_connected}")
                        except Exception as exc:
                            print(f"Read failed: {type(exc).__name__}, link={client.is_connected}")
                async def observe_notification():
                    try:
                        await asyncio.wait_for(received.wait(), 5.8)
                        print(f"Matching notification after {time.monotonic()-started:.2f}s")
                    except TimeoutError:
                        print("No matching notification during grace period")
                await asyncio.gather(inspect_sample(), observe_notification())
                break
            if n % 10 == 0: print(f"Request {n}: {(time.monotonic() - started)*1000:.0f} ms")
            await asyncio.sleep(max(0, .1 - (time.monotonic() - started)))
    print("Disconnected")

asyncio.run(run())
