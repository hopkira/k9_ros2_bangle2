"""Jetson bridge for the bonded K9 Controller watch."""
import asyncio
import logging
import secrets
from pathlib import Path

from bleak import BleakClient, BleakScanner

ADDRESS = "E5:5D:2D:CE:6E:E7"
STATE = "7c900032-8e40-4f90-a6b1-923b72a62ca0"
ACTION = "7c900033-8e40-4f90-a6b1-923b72a62ca0"
HELPER = Path.home() / ".local/share/k9-controller/host.sh"


async def host(role, action):
    command = [str(HELPER), role, action]
    if role == "pi":
        command = ["ssh", "-o", "BatchMode=yes", "-o", "ConnectTimeout=4",
                   "-o", "StrictHostKeyChecking=yes", "hopkira@k9-ros2-ubuntu.local", *command]
    proc = await asyncio.create_subprocess_exec(*command, stdout=asyncio.subprocess.PIPE)
    try:
        output, _ = await asyncio.wait_for(proc.communicate(), 15)
    except asyncio.TimeoutError:
        proc.kill()
        await proc.wait()
        raise
    if proc.returncode:
        raise RuntimeError(f"{role} {action} failed")
    return output.decode().strip()


async def status():
    states = await asyncio.gather(host("pi", "status"), host("jetson", "status"))
    if any(state not in ("up", "down") for state in states):
        raise RuntimeError("Invalid launch status")
    return states


async def session(client):
    previous_mode = None
    while client.is_connected:
        states = await status()
        mode = 2 if states == ["up", "up"] else 1
        if mode != previous_mode:
            token = secrets.token_bytes(4)
            previous_mode = mode
        offer = bytes([mode]) + token
        await client.write_gatt_char(STATE, offer, response=True)
        for _ in range(15):
            await asyncio.sleep(0.7)
            if bytes(await client.read_gatt_char(ACTION)) != offer:
                continue
            await client.write_gatt_char(STATE, bytes([3]) + token, response=True)
            current = await status()
            if mode == 1:
                for role, state in zip(("pi", "jetson"), current):
                    if state == "down":
                        await host(role, "start")
                if await status() != ["up", "up"]:
                    raise RuntimeError("Launch exited")
            elif current == ["up", "up"]:
                await asyncio.gather(host("pi", "check-off"), host("jetson", "check-off"))
                await host("pi", "off")
                await host("jetson", "off")
                await client.write_gatt_char(STATE, bytes([4]) + token, response=True)
                await asyncio.sleep(10)
            previous_mode = None
            break


async def main():
    while True:
        try:
            device = await BleakScanner.find_device_by_filter(
                lambda dev, adv: dev.address.upper() == ADDRESS and adv.local_name == "K9 Controller",
                timeout=8)
            if device:
                async with BleakClient(device) as client:
                    try:
                        await session(client)
                    except Exception:
                        if client.is_connected:
                            await client.write_gatt_char(STATE, bytes(5), response=True)
                            await asyncio.sleep(3)
                        raise
        except Exception:
            logging.exception("Controller connection or operation failed")
        await asyncio.sleep(1)


if __name__ == "__main__":
    asyncio.run(main())
