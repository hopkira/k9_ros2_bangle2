import argparse, asyncio, base64, re, zlib
from pathlib import Path
from bleak import BleakClient
from bleak.backends.device import BLEDevice
address = "E5:5D:2D:CE:6E:E7"
device = BLEDevice(address, "Bangle.js 6ee7", {"path": "/org/bluez/hci0/dev_" + address.replace(":", "_")}, 0)
rx = "6e400002-b5a3-f393-e0a9-e50e24dcca9e"
tx = "6e400003-b5a3-f393-e0a9-e50e24dcca9e"
parser = argparse.ArgumentParser(description="Upload and verify a K9 watch app through Nordic UART")
parser.add_argument("app", type=Path)
args = parser.parse_args()
source = args.app.read_bytes()
target = args.app.name
if target not in ("k9ctrl.app.js", "k9ctrl.img", "k9ctrl.info"):
    parser.error("Expected a K9 Controller watch file")
crc = zlib.crc32(source)

async def main():
    async with BleakClient(device, timeout=10) as client:
        characteristic = client.services.get_characteristic(rx)
        if not characteristic:
            raise RuntimeError("Watch programming console unavailable")
        data = bytearray()
        signal = asyncio.Event()

        def receive(_, chunk):
            data.extend(chunk)
            signal.set()

        await client.start_notify(tx, receive)
        response = "write" in characteristic.properties

        async def command(js):
            data.clear()
            signal.clear()
            packet = ("\x10" + js + "\n").encode()
            for offset in range(0, len(packet), 20):
                await client.write_gatt_char(rx, packet[offset:offset + 20], response=response)
                if not response:
                    await asyncio.sleep(.012)
            async with asyncio.timeout(8):
                while True:
                    match = re.search(rb"K9DEP:([0-9]+)\r?\n", data)
                    if match:
                        return int(match.group(1))
                    signal.clear()
                    await signal.wait()

        installed = await command(f'var ks=require("Storage");print("K9DEP:"+(E.CRC32((ks.read("{target}")||""))>>>0))')
        for offset in range(0, len(source), 192):
            chunk = base64.b64encode(source[offset:offset+192]).decode()
            status = await command(f'print("K9DEP:"+ (+ks.write("k9ctrl.tmp",atob("{chunk}"),{offset},{len(source)})))')
            if status != 1:
                raise RuntimeError(f"Staging write failed at {offset}")
        staged = await command('print("K9DEP:"+(E.CRC32(ks.read("k9ctrl.tmp"))>>>0))')
        if staged != crc:
            raise RuntimeError(f"Staged checksum mismatch: {staged} != {crc}")
        print(f"Staged {len(source)} bytes, CRC32 {crc:08x}")
        if installed == crc:
            print("Installed app already matches")
        else:
            confirmed = await command(f'ks.write("{target}",ks.read("k9ctrl.tmp"));print("K9DEP:"+(E.CRC32((ks.read("{target}")||""))>>>0))')
            if confirmed != crc:
                raise RuntimeError("Installed file checksum mismatch")
            print("Updated installed app and verified its checksum")
        assert await command('ks.erase("k9ctrl.tmp"); print("K9DEP:"+(ks.read("k9ctrl.tmp")===undefined?1:0))') == 1
        print("Removed temporary watch file")

asyncio.run(main())
