# K9 Bangle.js 2 teleoperation

- [Feature backlog](https://github.com/hopkira/k9_ros2_planning/blob/master/BACKLOG.md)
- [Secure Bangle teleoperation: installation and commissioning](docs/BANGLE_TELEOP.md)
- `k9_bangle_teleop/`: ROS2 Jazzy Python package for Ubuntu 24.04 on the Jetson.
- `watch/`: Bangle.js 2 app and protocol module.
- `reference/`: original supplied watch application, unchanged.

The teleoperation implementation has local protocol and mocked watch tests. It has
not yet been built with ROS2 Jazzy or commissioned on the actual watch/Jetson.
Its default command topic is isolated from the motors until explicitly configured.

## Origin

Moved from `hopkira/k9_ros2_planning` commit `06f906a` into this dedicated
implementation repository. Planning and feature decisions remain in the planning
repository. The ROS2 package name remains `k9_bangle_teleop`.
