# Bangle.js 2 joystick commissioning

The hardware-tested notification joystick is `notify/k9joy.app.js`, CRC32
`a06ff238`, on the hopkira/Espruino firmware revision `fef787e37`.
It uses the installed k9teleop axes module and an existing Bluetooth bond.
The 10 Hz bench receiver is `notify/receive_joystick.py`. The separate
`ros/commission.py` publishes TwistStamped on /k9/teleop/cmd_vel during a
bounded ROS 2 Jazzy test. Run with the motors unpowered. It uses the
configured watch address and checks the Jetson's saved bond record.
The regular ROS package still implements the earlier challenge protocol.

With the watch at its clock, run notify/upload_joystick.py with the watch
app path on the Bluetooth host. The uploader verifies the installed CRC.
The bench receiver can launch the installed app over the programming console.
The ROS commissioning script expects the notification app already running.
The Python receiver tools require Bleak. The ROS run also requires the
sourced Jazzy environment and the robot's ROS domain (9 in the test).

The Jetson received 325 consecutive notifications across 2, 5 and 10 Hz.
With the joystick graphics restored, four physical directions and releases
were observed on the isolated ROS topic. Stale samples and disconnect
produced zero output. Removing the real bond prevented receiver startup;
re-pairing restored command reception. Authentication against impersonation
with a bond record still present and powered motion were not tested.
Command arbitration is outside this commissioning setup.

The one-hz, tools and watch folders preserve earlier diagnostic experiments.
The notify folder also includes the earlier fixed-rate and rate-sweep variants.
