import asyncio
import hmac
import os
import time
from pathlib import Path

from bleak import BleakClient, BleakScanner

ADDRESS = "E5:5D:2D:CE:6E:E7"
CHALLENGE, SAMPLE, AUTH = [
    f"7c90000{i}-8e40-4f90-a6b1-923b72a62ca0" for i in (2, 3, 4)
]

async def run():
    device = await BleakScanner.find_device_by_address(ADDRESS, timeout=8)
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
                if not received.is_set():
                    print(f"Matched request {n} at {time.monotonic() - started:.3f} s")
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
                await asyncio.sleep(5)
                print(f"After five seconds: connected={client.is_connected}, matched={received.is_set()}")
                try:
                    value = await asyncio.wait_for(client.read_gatt_char(SAMPLE), 1)
                    print(f"Stored sample matched: {value[8:] == token}")
                except Exception as exc:
                    print(f"Follow-up read: {type(exc).__name__}")
                break
            print(f"Request {n}: {(time.monotonic() - started)*1000:.0f} ms")
            await asyncio.sleep(max(0, 1.0 - (time.monotonic() - started)))
    print("Disconnected")

async def launch_if_needed():
    async with BleakClient(ADDRESS, timeout=10) as client:
        if client.services.get_characteristic(CHALLENGE):
            return
        uart = client.services.get_characteristic("6e400002-b5a3-f393-e0a9-e50e24dcca9e")
        if uart is None:
            raise RuntimeError("Neither joystick nor programming service available")
        command = b'\x10setTimeout(function(){load("k9teleop.app.js")},2000)\n'
        for i in range(0, len(command), 20):
            await client.write_gatt_char(uart, command[i:i+20], response="write" in uart.properties)
            await asyncio.sleep(.03)
        print("Requested joystick launch")
    await asyncio.sleep(4)

async def main():
    await launch_if_needed()
    await run()

asyncio.run(main())
