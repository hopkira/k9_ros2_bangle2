"""Bounded ROS commissioning run. Publishes only on the teleop test topic."""
import asyncio
import json
import struct
import subprocess
import time

from bleak import BleakClient
from geometry_msgs.msg import TwistStamped
import rclpy
from rclpy.executors import SingleThreadedExecutor
from std_msgs.msg import Bool
from protocol import Sample, velocities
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
        node.create_timer(.02, self.tick)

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


async def main():
    info = subprocess.check_output(['bluetoothctl','info',ADDRESS], text=True)
    if 'Bonded: yes' not in info or 'Paired: yes' not in info:
        raise RuntimeError('Configured watch has no existing bond')
    rclpy.init()
    node = rclpy.create_node('bangle_commission')
    observer = rclpy.create_node('bangle_commission_observer')
    rx = Receiver(node)
    counts = {'zero':0,'forward':0,'reverse':0,'left':0,'right':0}
    last = [None]
    def observe(msg):
        x, z = msg.twist.linear.x, msg.twist.angular.z
        direction = 'forward' if x>0 else 'reverse' if x<0 else 'left' if z>0 else 'right' if z<0 else 'zero'
        counts[direction] += 1
        if last[0] != direction:
            print('ROS velocity', direction, round(x,3), round(z,3), flush=True)
            last[0] = direction
    observer.create_subscription(TwistStamped, TOPIC, observe, 10)
    stop_state = [None]
    def stop(msg):
        if stop_state[0] != msg.data:
            print('ROS stop', msg.data, flush=True)
            stop_state[0] = msg.data
    observer.create_subscription(Bool, STOP, stop, 10)
    executor = SingleThreadedExecutor()
    executor.add_node(node)
    executor.add_node(observer)
    thread = threading.Thread(target=executor.spin)
    thread.start()
    def lost(_):
        with rx.lock:
            rx.reset()
    try:
        async with BleakClient(ADDRESS, disconnected_callback=lost, timeout=10) as client:
            await client.read_gatt_char(CHAR)
            await client.start_notify(CHAR, rx.accept)
            print('LIVE: move and release joystick', flush=True)
            await asyncio.sleep(75)
            await client.stop_notify(CHAR)
            await asyncio.sleep(.4)
            print('Stale test', stop_state[0], last[0], flush=True)
            if stop_state[0] is not True or last[0] != 'zero':
                raise RuntimeError('Stale output did not stop')
        await asyncio.sleep(.4)
        print('Disconnected', stop_state[0], last[0], 'ROS observations', json.dumps(counts), flush=True)
    finally:
        lost(None)
        await asyncio.sleep(.2)
        executor.shutdown()
        thread.join()
        observer.destroy_node()
        node.destroy_node()
        rclpy.shutdown()

asyncio.run(main())
