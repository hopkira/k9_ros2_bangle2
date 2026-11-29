"""Bonded Bangle notification receiver for the isolated ROS teleop topic."""
import asyncio
import os
import struct
import subprocess
import time

from bleak import BleakClient
from geometry_msgs.msg import TwistStamped
import rclpy
from rclpy.clock import Clock, ClockType
from rclpy.signals import SignalHandlerOptions
import signal
from std_msgs.msg import Bool
from .protocol import Sample, velocities
import threading

ADDRESS = 'E5:5D:2D:CE:6E:E7'
CHAR = '7c900012-8e40-4f90-a6b1-923b72a62ca0'
TOPIC = '/k9/teleop/cmd_vel'
STOP = '/bangle_teleop/stop'


class Receiver:
    def __init__(self, node):
        self.node = node
        self.lock = threading.Lock()
        self.reset()
        self.commands = node.create_publisher(TwistStamped, TOPIC, 1)
        self.stops = node.create_publisher(Bool, STOP, 1)
        node.create_timer(.02, self.tick, clock=Clock(clock_type=ClockType.STEADY_TIME))

    def reset(self):
        self.last = 0
        self.seq = 0
        self.sample = None
        self.armed = False

    def accept(self, _, data):
        now = time.monotonic()
        with self.lock:
            if len(data) != 7:
                self.armed = False
                self.sample = None
                return
            seq, held, fwd, right = struct.unpack('<IBbb', data)
            if seq <= self.seq or held > 1 or max(abs(fwd), abs(right)) > 100 or (not held and (fwd or right)):
                self.armed = False
                self.sample = None
                return
            if now - self.last >= .25:
                self.armed = False
            self.seq, self.last = seq, now
            if not held:
                self.armed = True
            self.sample = Sample(fwd, right, False, now) if self.armed else None

    def tick(self):
        with self.lock:
            if time.monotonic() - self.last >= .25:
                self.armed = False
                self.sample = None
            msg = TwistStamped()
            msg.header.frame_id = 'base_link'
            msg.header.stamp = self.node.get_clock().now().to_msg()
            msg.twist.linear.x, msg.twist.angular.z = velocities(self.sample, 1.398918, 1.3836973294)
            self.commands.publish(msg)
            self.stops.publish(Bool(data=not self.armed))



async def listen(node, receiver, address):
    while True:
        try:
            info = await asyncio.to_thread(
                subprocess.check_output, ['bluetoothctl', 'info', address],
                text=True, timeout=5, env=dict(os.environ, LC_ALL='C'))
            fields = {line.strip() for line in info.splitlines()}
            if not {'Bonded: yes', 'Paired: yes'} <= fields:
                raise RuntimeError('Configured watch has no existing bond')
            disconnected = asyncio.Event()
            def lost(_):
                with receiver.lock:
                    receiver.reset()
                disconnected.set()
            async with BleakClient(address, disconnected_callback=lost, timeout=10) as client:
                await client.read_gatt_char(CHAR)
                def notification(char, data):
                    if not disconnected.is_set() and client.is_connected:
                        receiver.accept(char, data)
                await client.start_notify(CHAR, notification)
                node.get_logger().info('Receiving joystick notifications')
                await disconnected.wait()
        except Exception as error:
            node.get_logger().warning(str(error))
        finally:
            with receiver.lock:
                receiver.reset()
        await asyncio.sleep(2)


async def run(args):
    rclpy.init(args=args, signal_handler_options=SignalHandlerOptions.NO)
    node = rclpy.create_node('bangle_teleop')
    address = node.declare_parameter('watch_address', ADDRESS).value
    receiver = Receiver(node)
    loop = asyncio.get_running_loop()
    done = asyncio.Event()
    for sig in (signal.SIGTERM, signal.SIGINT):
        loop.add_signal_handler(sig, done.set)
    worker = threading.Thread(target=rclpy.spin, args=(node,))
    worker.start()
    task = asyncio.create_task(listen(node, receiver, address))
    try:
        await done.wait()
    finally:
        task.cancel()
        await asyncio.gather(task, return_exceptions=True)
        with receiver.lock:
            receiver.reset()
        receiver.tick()
        rclpy.shutdown()
        worker.join()
        node.destroy_node()


def main(args=None):
    asyncio.run(run(args))
