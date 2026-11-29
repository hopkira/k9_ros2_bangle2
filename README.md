# K9 Bangle.js 2 apps

The watch launcher has two K9 apps. **K9 Controller** starts ROS 2 or powers down the robot computers. **K9 Joystick** drives K9 using the teleop receiver.

## K9 Joystick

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

## K9 Controller

Power on the Jetson and Pi, unlock the watch and open **K9 Controller**.
The Jetson connects to the bonded watch over Bluetooth and checks the local
Jetson launch and the Pi launch over SSH. The bridge runs independently of ROS.

| Watch display | What to do |
| --- | --- |
| Connecting... | Wait for the Jetson bridge to find the watch. |
| Tap to start | Tap once. The controller starts the missing platform launches, Pi first if both are down. |
| Tap for OFF | Both launch processes are present. Tap once to see the confirmation, then tap again to request Linux shutdown on both computers. |
| Check K9 logs | Check the Jetson bridge journal and connectivity to the Pi. |

The launcher uses a power icon. On the controller screen, tap the round power button. Grey means disconnected, busy, or shutdown queued. Red means at least one launch needs starting. Green means both launches are running.

Press the watch button to leave the app. The controller recognizes the normal
`ros2 launch k9_system_pkg k9.launch.py platform:=pi` and `platform:=jetson`
processes under the robot account, including manually started launches. Its
status describes the launch processes. Individual node health requires ROS
diagnostics. Starting ROS requires both computers to be powered and reachable.

### Install on K9

These commands assume the existing K9 setup with the `hopkira` account,
the paired watch, ROS 2 Jazzy and the built K9 workspace. The bridge uses
the commissioned watch address in `controller/controller.py`. If replacing
the watch, update the address there and in the uploader, and pair it first.
The Jetson needs the distribution package `python3-bleak` and working
non-interactive SSH to `hopkira@k9-ros2-ubuntu.local` with its host key trusted.

From this repository on the **Jetson**, run:

```bash
cd controller
dest="$HOME/.local/share/k9-controller"
mkdir -p "$dest" ~/.config/systemd/user
install -m 755 host.sh "$dest/"
install -m 644 controller.py "$dest/"
ssh hopkira@k9-ros2-ubuntu.local 'mkdir -p ~/.local/share/k9-controller'
scp -p host.sh hopkira@k9-ros2-ubuntu.local:.local/share/k9-controller/
install -m 644 k9-controller.service ~/.config/systemd/user/
loginctl enable-linger "$USER"
ssh hopkira@k9-ros2-ubuntu.local 'loginctl enable-linger "$USER"'
systemctl --user daemon-reload
systemctl --user enable --now k9-controller.service
```

Each launch uses the host's interactive Bash environment, including its ROS
workspace, domain 9 and host-specific Cyclone DDS settings. To authorize OFF,
run `sudo visudo -f /etc/sudoers.d/k9-controller` **on each computer** and add:

```sudoers
hopkira ALL=(root) NOPASSWD: /usr/sbin/shutdown now
```

Check that entry with `sudo -n -l /usr/sbin/shutdown now`. This lists the
permission without powering down. The bridge checks both hosts before
scheduling shutdown, then queues the Pi first and the Jetson second.

With the watch in its programming console and the Jetson Bluetooth connection
available, run these from the Jetson's repository `controller` directory:

```bash
python3 upload_watch.py k9ctrl.app.js
python3 upload_watch.py k9ctrl.img
python3 upload_watch.py k9ctrl.info
```

The uploader verifies each installed watch file by checksum. Open **K9
Controller** from the watch launcher. To troubleshoot, run
`journalctl --user -u k9-controller.service -f` on the Jetson. Launch output
is in `journalctl --user -u k9-controller-launch.service` on the corresponding
computer. You can inspect status without starting ROS or shutting down using
`~/.local/share/k9-controller/host.sh jetson status` on the Jetson or the same
command with `pi status` on the Pi.
