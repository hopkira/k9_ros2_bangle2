# K9 Bangle Watch 2 Joystick App

This app is an upgrade of the previous joystick Bangle watch app that was used to control K9. The previous version was fundamentally insecure (very easy to monitor and reverse engineer commands) and interfaced with the old motor driver.  This new version interfaces directly with the supplied ROS2 node that issues TwistStamped velocity commands.

The new app sends commands over an encrypted, authenticated Bluetooth connection rather than broadcasting them openly. Pairing is enabled only during a 60-second window selected on the Bangle watch, with movement disabled during pairing. The watch and Pi also share a private key: each connection starts with the watch proving possession of that key using HMAC-SHA256. The Pi then requests each joystick reading with a fresh challenge, and checks the returned challenge and sequence number to reject stale or duplicate commands. If valid responses stop for 250 milliseconds, the receiver sends zero velocity.  After a connection loss, you must release the joystick before movement can resume.

The old 'fast' and 'slow' modes are now switched using a button press rather than a double tap.  The modes are now publish the same effective speeds as 'fast', but are subject to the acceleration and velocity limits imposed by the ROS2 RoboClaw controller.  The key difference now is between free movement (any arc) and constrained movement (forwards, backwards and spin left or right).

In addition to the safety measures above, the TwistStamped instructions are processed by a command multiplexer and collision monitor before being passed to the motor controller; basically applying the same safeguards to watch commands as when K9 is under autonomous control.
