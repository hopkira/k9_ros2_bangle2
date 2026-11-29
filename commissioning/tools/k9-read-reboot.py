import asyncio, json
from bleak import BleakClient
from bleak.backends.device import BLEDevice
address = "E5:5D:2D:CE:6E:E7"
device = BLEDevice(address, "Bangle.js 6ee7", {"path": "/org/bluez/hci0/dev_" + address.replace(":", "_")}, 0)
rx = "6e400002-b5a3-f393-e0a9-e50e24dcca9e"
tx = "6e400003-b5a3-f393-e0a9-e50e24dcca9e"

async def main():
    async with BleakClient(device, timeout=8) as client:
        received = bytearray()
        done = asyncio.get_running_loop().create_future()

        def on_data(_, data):
            received.extend(data)
            for line in received.splitlines(keepends=True):
                if not line.startswith(b"K9WRITE:") or not line.endswith(b"\n"):
                    continue
                if not done.done():
                    done.set_result(line[len(b"K9WRITE:"):].strip().decode())
                return

        await client.start_notify(tx, on_data)
        command = b'\x10print("K9WRITE:"+JSON.stringify({snapshot:require("Storage").readJSON("k9writes.diag.json",true),errors:E.getErrorFlags(),board:process.env.BOARD,commit:process.env.GIT_COMMIT}))\n'
        response = "write" in client.services.get_characteristic(rx).properties
        for offset in range(0, len(command), 20):
            await client.write_gatt_char(rx, command[offset:offset + 20], response=response)
            if not response:
                await asyncio.sleep(.012)
        result = await asyncio.wait_for(done, 5)
        print("No snapshot saved" if result == "undefined" else json.dumps(json.loads(result)))

asyncio.run(main())
