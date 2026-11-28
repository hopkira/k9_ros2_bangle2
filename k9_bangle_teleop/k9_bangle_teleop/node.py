"""ROS2 adapter. BLE runs separately so a stalled BLE call cannot stall the stop timer."""

import asyncio
import json
import math
from pathlib import Path
import threading
import time

from bleak import BleakClient
import rclpy
from rclpy.clock import Clock, ClockType
from rclpy.node import Node
from rclpy.qos import QoSProfile, DurabilityPolicy
from geometry_msgs.msg import TwistStamped
from std_msgs.msg import Bool, String

from .protocol import AUTH, CHALLENGE, COMMAND, Guard, velocities


class BangleTeleop(Node):
    def __init__(self):
        super().__init__("bangle_teleop")
        defaults = {
            "watch_address": "", "key_file": "",
            "output_topic": "/k9/teleop/cmd_vel", "frame_id": "base_link",
            "max_linear": 1.398918, "max_angular": 1.3836973294,
            "deadband_percent": 5, "slow_scale": 1.0, "timeout": 0.25,
        }
        for name, value in defaults.items():
            self.declare_parameter(name, value)
        self.cfg = {name: self.get_parameter(name).value for name in defaults}
        if not self.cfg["watch_address"] or not self.cfg["key_file"]:
            raise ValueError("watch_address and key_file must be configured")
        for name in ("max_linear", "max_angular"):
            if not math.isfinite(self.cfg[name]) or self.cfg[name] <= 0:
                raise ValueError(name + " must be finite and positive")
        if not 0 <= self.cfg["deadband_percent"] < 100:
            raise ValueError("deadband_percent must be 0..99")
        if not 0 < self.cfg["slow_scale"] <= 1:
            raise ValueError("slow_scale must be in (0, 1]")
        key_path = Path(self.cfg["key_file"]).expanduser()
        if key_path.stat().st_mode & 0o077:
            raise ValueError("key_file must not be accessible to group/others (chmod 600)")
        key = bytes.fromhex(key_path.read_text().strip())
        self.guard = Guard(key, self.cfg["timeout"])
        self.lock = threading.Lock()
        self.connected = False
        self.stopping = threading.Event()
        self.loop = None
        self.ble_task = None
        self.last_published = None
        self.pub = self.create_publisher(TwistStamped, self.cfg["output_topic"], 1)
        qos = QoSProfile(depth=1, durability=DurabilityPolicy.TRANSIENT_LOCAL)
        self.stop_pub = self.create_publisher(Bool, "~/stop", qos)
        self.status_pub = self.create_publisher(String, "~/status", 1)
        # A steady clock continues to stop commands even when ROS /clock is paused.
        steady = Clock(clock_type=ClockType.STEADY_TIME)
        self.timer = self.create_timer(0.02, self.tick, clock=steady)
        self.status_timer = self.create_timer(1.0, self.status, clock=steady)
        self.worker = threading.Thread(target=self.run_ble, daemon=True)
        self.worker.start()

    def disconnected(self, _client=None):
        with self.lock:
            self.connected = False
            self.guard.reset()

    def notification(self, _characteristic, data):
        with self.lock:
            return self.connected and self.guard.accept(bytes(data), time.monotonic())

    async def request_sample(self, client, challenge, received):
        await client.write_gatt_char(CHALLENGE, challenge, response=True)
        await received.wait()

    async def wait_for_auth(self, client):
        # A GATT write can be acknowledged before the watch processes its callback.
        while True:
            proof = bytes(await client.read_gatt_char(AUTH))
            with self.lock:
                if self.guard.finish_auth(proof, wait_for_fresh=True):
                    return
            await asyncio.sleep(0.1)

    async def receive(self):
        while not self.stopping.is_set():
            try:
                # Pair explicitly with bluetoothctl during commissioning. Never
                # auto-enrol a newly discovered device during normal operation.
                async with BleakClient(
                    self.cfg["watch_address"], disconnected_callback=self.disconnected,
                    timeout=10.0,
                ) as client:
                    with self.lock:
                        self.guard.reset()
                        self.connected = True
                    with self.lock:
                        nonce = self.guard.begin_auth()
                    await asyncio.wait_for(
                        client.write_gatt_char(CHALLENGE, nonce, response=True), 3.0)
                    await asyncio.wait_for(self.wait_for_auth(client), 3.0)
                    received = asyncio.Event()

                    def on_sample(characteristic, data):
                        if self.notification(characteristic, data):
                            received.set()

                    await client.start_notify(COMMAND, on_sample)
                    while client.is_connected and not self.stopping.is_set():
                        received.clear()
                        started = time.monotonic()
                        with self.lock:
                            challenge = self.guard.challenge(started)
                        remaining = self.cfg["timeout"] - (time.monotonic() - started)
                        await asyncio.wait_for(self.request_sample(client, challenge, received), remaining)
                        await asyncio.sleep(max(0, 0.1 - (time.monotonic() - started)))
            except asyncio.CancelledError:
                raise
            except TimeoutError:
                self.get_logger().warning("BLE operation timed out")
            except Exception as error:
                self.get_logger().warning("BLE unavailable: " + str(error))
            finally:
                self.disconnected()
            await asyncio.sleep(2.0)

    def run_ble(self):
        self.loop = asyncio.new_event_loop()
        asyncio.set_event_loop(self.loop)
        self.ble_task = self.loop.create_task(self.receive())
        try:
            self.loop.run_until_complete(self.ble_task)
        except asyncio.CancelledError:
            pass
        finally:
            self.disconnected()
            self.loop.close()

    def publish(self, sample=None):
        msg = TwistStamped()
        msg.header.stamp = self.get_clock().now().to_msg()
        msg.header.frame_id = self.cfg["frame_id"]
        msg.twist.linear.x, msg.twist.angular.z = velocities(
            sample, self.cfg["max_linear"], self.cfg["max_angular"],
            self.cfg["deadband_percent"], self.cfg["slow_scale"])
        self.pub.publish(msg)

    def tick(self):
        with self.lock:
            self.guard.expire(time.monotonic())
            sample = self.guard.sample
            stop = not self.connected or not self.guard.armed or sample is None
            # Publish under the lock: disconnect cannot interleave a stale publish.
            self.stop_pub.publish(Bool(data=stop))
            if stop:
                self.publish()
                self.last_published = None
            elif sample != self.last_published:
                self.publish(sample)
                self.last_published = sample

    def status(self):
        with self.lock:
            payload = {"connected": self.connected, "armed": self.guard.armed,
                       "rejected_packets": self.guard.rejected}
        self.status_pub.publish(String(data=json.dumps(payload)))

    def close(self):
        self.stopping.set()
        self.disconnected()
        self.publish()
        self.stop_pub.publish(Bool(data=True))
        if self.loop and self.ble_task and not self.loop.is_closed():
            self.loop.call_soon_threadsafe(self.ble_task.cancel)
        self.worker.join(timeout=3.0)


def main(args=None):
    rclpy.init(args=args)
    node = None
    try:
        node = BangleTeleop()
        rclpy.spin(node)
    except KeyboardInterrupt:
        pass
    finally:
        if node is not None:
            if rclpy.ok():
                node.close()
            else:
                node.stopping.set()
            node.destroy_node()
        if rclpy.ok():
            rclpy.shutdown()
