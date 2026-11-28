# Bangle.js 2 → Jetson → ROS2 teleoperation

## Implementation and boundaries

Target: Bangle.js 2 with updated firmware, direct BLE to the Jetson Nano's adapter,
Ubuntu 24.04, ROS2 Jazzy. No phone is used. The original app remains in `reference/`.

The app retains the joystick geometry, release-to-zero and axis/free movement modes.
Its button menu replaces double-tap switching, avoiding accidental mode changes while
dragging. The names AXIS/FREE describe the actual behaviour: both default to the same
full-scale demand, as in the original code. `slow_scale` can reduce AXIS mode demand.

The Jetson does the recurring work: it requests samples at 10 Hz, generates freshness
challenges, checks packets/sequence numbers, handles timeouts and converts percentages.
Each sample is 20 bytes and requires **no SHA256/HMAC on the watch**. The watch does
one HMAC-SHA256 for authentication per connection, plus a startup crypto capability
check. BLE link encryption/integrity remains handled by the Bluetooth stack. Actual
10 Hz throughput, latency and battery use need measurement on the watch; these are
targets, not measured performance claims.

## Security and protocol

All UUIDs share suffix `-8e40-4f90-a6b1-923b72a62ca0`:

| Prefix | Purpose |
|---|---|
| `7c900001` | Service |
| `7c900002` | Protected challenge write, up to 16 bytes |
| `7c900003` | Protected command read / notifications, 20 bytes |
| `7c900004` | Protected session authentication read, 32 bytes |

Pair using authenticated LE Secure Connections. GATT read/write permissions use
`lesc: true` (security mode 1 level 4). No fallback to unauthenticated pairing is
implemented. The app also checks that the live link is encrypted, MITM-protected and
bonded before responding. New pairing is normally disabled; the watch button opens
a 60-second pairing window, during which motion responses are disabled. The UART/REPL
is disabled while the app runs. Advertisements contain no joystick commands.

Provision a unique random 32-byte key into the watch and Jetson. On each connection,
the Jetson writes a fresh 16-byte random challenge. The watch responds on the auth
characteristic with `HMAC-SHA256(key, ASCII("K9TELEOP1") || challenge)`. The receiver
checks it with a constant-time comparison before accepting samples. Only one auth
calculation is allowed per watch connection; retry requires reconnecting.

After authentication the Jetson writes a fresh 12-byte random challenge for each
sample. The watch responds immediately, echoing it in this little-endian packet:

| Offset | Bytes | Field |
|---|---:|---|
| 0 | 1 | Version = 1 |
| 1 | 1 | Flags: bit 0 finger held; bit 1 free movement; other bits zero |
| 2 | 1 | Signed forward percentage, −100…100 |
| 3 | 1 | Signed right-turn percentage, −100…100 |
| 4 | 4 | Sequence, 1…4294967295; no wrap within a connection |
| 8 | 12 | Echo of this sample's challenge |

The echoed challenge is **not a MAC**. BLE supplies per-packet cryptographic integrity;
the application layer checks freshness and sequence. The connection proof verifies
the per-watch key, not the Bluetooth address alone. Do not use this packet format on
unencrypted advertisements or other unauthenticated transports. This does not prevent
radio jamming, a compromised endpoint, or misuse by an already authorised bonded peer.
Remove old phone/other bonds before commissioning a dedicated Jetson connection.

Only one response is accepted per challenge. Old, duplicate, malformed, out-of-range
and late responses never extend command lifetime. Freshness starts at the Jetson's
challenge issuance, so queueing does not grant a delayed packet another full timeout.
The receiver uses a monotonic 250 ms timeout with a 20 ms stop timer. It publishes each
accepted sample once and zero repeatedly when disconnected/disarmed/stale. It never
refreshes stale nonzero commands. A released zero sample is required before motion
after startup or loss; holding the joystick through a loss cannot resume movement.

## 1. Prepare and install the watch

1. Update firmware and note its exact version. Back up existing watch apps/settings.
2. With the robot inhibited, generate keys **locally**, outside shared folders:

   ```sh
   python3 tools/provision_watch.py secrets/watch1
   ```

   The tool creates files with mode 0600, refuses overwrites and never prints keys.
   `secrets/` and key/upload filenames are ignored by Git.
3. Through the Espruino Web IDE, run the contents of the generated
   `watch-key-upload.js` once. This stores `k9teleop.key.json` on the watch. Transfer
   `watch.key` privately to the Jetson, for example `~/.config/k9/watch.key`, mode 0600.
   Never paste either secret into a chat, issue, command-line argument or repository.
4. Use the IDE Storage/file uploader to store these exact filenames:

   | Repository source | Espruino Storage filename |
   |---|---|
   | `watch/k9teleop.js` | `k9teleop` |
   | `watch/k9teleop.app.js` | `k9teleop.app.js` |
   | `watch/k9teleop.info` | `k9teleop.info` |
   | `watch/k9teleop.img` | `k9teleop.img` |

5. Clear old bonds deliberately using the watch's Bluetooth settings before enrolment.
   Disconnect the IDE, then open **K9 Joystick** from the watch launcher. The IDE cannot
   access its BLE UART while this app is running. Exit via the button menu to return
   to normal apps; a watch restart is a recovery path if needed.

## 2. Pair directly with the Jetson

Install BlueZ and Bleak on Ubuntu 24.04:

```sh
sudo apt update
sudo apt install bluez python3-bleak
bluetoothctl
```

Inside `bluetoothctl`:

```text
power on
agent KeyboardOnly
default-agent
scan on
```

On the watch: press the button, select **Pair for 60s**. Identify its address from
`K9 Teleop`, then in `bluetoothctl`:

```text
pair WATCH_ADDRESS
```

Enter the passkey displayed on the watch into the Jetson terminal. Then:

```text
trust WATCH_ADDRESS
info WATCH_ADDRESS
scan off
disconnect WATCH_ADDRESS
quit
```

Wait for the watch's pairing window to close. Record the bonded identity address
from BlueZ and use that address in the receiver configuration. If secure pairing or
protected characteristic access fails, investigate firmware/BlueZ/adapter support;
do not weaken the characteristic security. Ordinary bridge operation does not call
pair or automatically enrol new devices.

To revoke access, stop the bridge, remove the bond on both devices and remove the
shared key. To replace a watch or rotate a key, generate a new provisioning directory,
install the new key on both ends and repeat controlled pairing. Never reuse the
test fixture key for a real watch.

## 3. Build the ROS2 package

Clone this repository under the Jetson's ROS workspace `src`, or copy just
`k9_bangle_teleop/` there. There should be only one copy of this package in the workspace.

```sh
cd ~/k9_ws
source /opt/ros/jazzy/setup.bash
rosdep install --from-paths src --ignore-src -r -y
colcon build --packages-select k9_bangle_teleop --symlink-install
source install/setup.bash
```

Copy `k9_bangle_teleop/config/teleop.yaml` to a local configuration file. Fill in
`watch_address` and the absolute `key_file` path. Check `max_linear` and `max_angular`
against the **deployed** controller, including any overrides. Defaults match the
inspected driver: 1.398918 m/s and 1.3836973294 rad/s. They are mapping parameters,
not replacements for the controller/hardware limits. Percentages never go directly
into a Twist. Positive right steering becomes negative ROS yaw.

```sh
ros2 launch k9_bangle_teleop teleop.launch.py config:=/absolute/path/teleop.yaml
ros2 topic echo /k9/teleop/cmd_vel
ros2 topic echo /bangle_teleop/status
ros2 topic echo /bangle_teleop/stop
```

Default output is an **isolated test topic**, `/k9/teleop/cmd_vel`, using
`geometry_msgs/msg/TwistStamped`. It does not drive the motors yet.

## 4. Drive routing and commissioning

For an exclusive wheels-raised bench test, stop other velocity publishers and set
`output_topic: /diff_drive_controller/cmd_vel` in the local config. Keep the drive
inhibited until signs, packet rate and zero-on-release are verified. The bridge never
clears the drive inhibit or E-stop latch. Use the driver's own commissioning procedure.

For shared operation, route through the robot's velocity arbitration and final safety
processing. The planning architecture mentions `/cmd_vel_joy`, but a deployed mux
configuration was not supplied/verified for this implementation. Do not run multiple
direct publishers to the controller. `/bangle_teleop/stop` is a latched Boolean that
is true when disconnected, stale or unarmed. Wire its loss state to the arbitration
stop policy, with a supervisor timeout for bridge failure, so loss of teleoperation
does not silently release navigation. A released joystick in an otherwise healthy
session sends zero; handing control back to navigation must be explicit. This package
does not configure or claim to complete that robot-wide arbitration policy.

Keep the controller's 250 ms stale-command timeout and independent RoboClaw watchdogs.
A process kill cannot publish a final zero; those downstream watchdogs must still stop
the robot. The 250 ms bridge freshness limit plus timer scheduling is a stop-command
bound, **not** a guaranteed physical stopping time; braking and scheduling add latency.

Commissioning checks, first with wheels raised:

- Verify firmware version, BlueZ version, adapter and ROS2 build. Pair with passkey;
  confirm an unpaired device cannot write a challenge or read protected data.
- Verify the wrong shared key cannot authenticate. Capture BLE security negotiation
  with `btmon` if necessary; confirm authenticated LE Secure Connections, no fallback.
- Measure at least several minutes of delivered sample rate and gaps while dragging,
  switching modes and at the intended operating range. Target 10 Hz without spurious
  watchdog trips. Check CPU responsiveness and watch battery use.
- Verify forward/reverse and left/right, deadband, bounds, AXIS/FREE, finger release,
  menu entry, screen lock, pairing mode and exit all behave as described.
- Turn off Bluetooth, interrupt the watch, restart the bridge, kill the bridge and
  hold the joystick through reconnection. Measure time to zero and physical stop;
  require release before renewed motion. Check watchdogs and E-stop separately.
- Verify navigation cannot resume unexpectedly after watch/bridge loss before enabling
  shared operation. Only then perform low-speed floor trials.

## Local verification (no hardware required)

```sh
PYTHONPATH=k9_bangle_teleop python3 -m unittest discover -s k9_bangle_teleop/test -v
node watch/test_protocol.cjs
```

Python tests exercise receiver authentication, replay/freshness, timeout/rearm and
mapping. JavaScript tests execute the production watch module and app against mocked
firmware APIs, check an RFC HMAC vector and byte encoding, and assert zero hashes in
the sample hot path. These do not replace a ROS2 build or hardware commissioning.

## API references

- [Espruino BLE security](https://www.espruino.com/BLE%20Security)
- [Espruino API: security, GATT and SHA256](https://www.espruino.com/Reference)
- [Bleak client API](https://bleak.readthedocs.io/en/latest/api/client.html)
