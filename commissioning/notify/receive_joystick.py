"""Receive bench telemetry only. No ROS or drive output."""
import asyncio
import struct
import time
from bleak import BleakClient

ADDRESS = "E5:5D:2D:CE:6E:E7"
SAMPLE = "7c900012-8e40-4f90-a6b1-923b72a62ca0"

async def launch_if_needed():
    async with BleakClient(ADDRESS, timeout=10) as client:
        if client.services.get_characteristic(SAMPLE):
            return
        uart = client.services.get_characteristic("6e400002-b5a3-f393-e0a9-e50e24dcca9e")
        if uart is None:
            raise RuntimeError("Neither joystick nor programming service available")
        command = b'\x10setTimeout(function(){load("k9joy.app.js")},2000)\n'
        for i in range(0, len(command), 20):
            await client.write_gatt_char(uart, command[i:i+20], response="write" in uart.properties)
            await asyncio.sleep(.03)
        print("Requested joystick launch")
    await asyncio.sleep(4)

async def main():
    await launch_if_needed()
    samples = asyncio.Queue()
    async with BleakClient(ADDRESS, timeout=10) as client:
        await client.read_gatt_char(SAMPLE)
        await client.start_notify(SAMPLE, lambda _, data: samples.put_nowait((time.monotonic(), bytes(data))))
        previous = None
        while previous is None or previous[0] < 325:
            stamp, data = await asyncio.wait_for(samples.get(), 6)
            sequence, held, forward, right = struct.unpack("<IBbb", data)
            if previous is not None:
                print(f"Sequence {sequence}, step {sequence - previous[0]}, gap {stamp - previous[1]:.3f} s, held {held}, forward {forward}, right {right}")
            previous = sequence, stamp

asyncio.run(main())
