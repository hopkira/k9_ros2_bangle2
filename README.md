# K9 Bangle.js 2 joystick

The commissioned joystick sends 10 Hz Bluetooth GATT notifications to the Jetson
using an existing Bluetooth bond. The watch sends sequence, held state and axes.
The Jetson publishes stamped ROS 2 velocity commands on the isolated teleop
topic. All four directions, release, stale input, disconnect, bond removal and
re-pairing were checked with motor power off. Command arbitration and powered
driving remain future work.

## Required firmware for the verified configuration

Use the [K9 Espruino fork and flashing instructions](https://github.com/hopkira/Espruino#k9-banglejs-2-firmware)
and its [tested firmware ZIP](https://github.com/hopkira/Espruino/raw/refs/heads/master/k9-firmware/espruino-2v29-banglejs2-k9-lesc-fef787e.zip).
The watch must report `fef787e37` to reproduce this Espruino 2v29 baseline.
It includes the Bangle.js 2 little-endian micro-ecc fix for Bluetooth pairing
and deferred DH-key computation. The joystick packet encoding is separate.
The firmware file's SHA-256 is
`9609c2ba0f601c938f0669953d75795d50295474f85e42dbee1a84c4d2426346`.

## Watch and Jetson software

Use the [10 Hz joystick app](commissioning/notify/k9joy.app.js) with the
[ROS commissioning receiver](commissioning/ros/commission.py). The original
K9 Joystick launcher provides the 60-second passkey pairing window. After
bonding, the notification app reconnects using the stored bond. The
[commissioning notes](commissioning/README.md) identify the uploader, watch
module, test tools and hardware results.

The [original watch app](watch/k9teleop.app.js) and
[ROS package](k9_bangle_teleop) implement the earlier challenge-response
protocol. Its [bring-up guide](docs/BANGLE_TELEOP.md) covers key provisioning and pairing.

## Launch the notification receiver on the Jetson

With the bonded watch running the notification joystick, use:

```bash
source /opt/ros/jazzy/setup.bash
source ~/k9_ws/install/local_setup.bash
export ROS_DOMAIN_ID=9
ros2 launch k9_bangle_teleop notification.launch.py
```

The persistent receiver publishes `geometry_msgs/msg/TwistStamped` to
`/k9/teleop/cmd_vel` and `std_msgs/msg/Bool` to `/bangle_teleop/stop`.
It retries the configured watch after disconnect and requires neutral to
rearm after a stale link. Override the address with `watch_address:=...`.
Install the package dependencies (including python3-bleak) and build with
`colcon build --packages-select k9_bangle_teleop` on a new Jetson checkout.
