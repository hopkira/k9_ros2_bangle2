"""Transport-independent, fail-closed command validation. No ROS dependencies."""

import hashlib
import hmac
import math
import secrets
import struct
from dataclasses import dataclass

SERVICE = "7c900001-8e40-4f90-a6b1-923b72a62ca0"
CHALLENGE = "7c900002-8e40-4f90-a6b1-923b72a62ca0"
COMMAND = "7c900003-8e40-4f90-a6b1-923b72a62ca0"
AUTH = "7c900004-8e40-4f90-a6b1-923b72a62ca0"
DOMAIN = b"K9TELEOP1"
PAYLOAD = struct.Struct("<BBbbI")


def authenticate(key, nonce):
    """One HMAC per BLE connection, never in the joystick sample hot path."""
    return hmac.new(key, DOMAIN + nonce, hashlib.sha256).digest()


def encode(challenge, sequence, forward=0, right=0, held=False, fast=False):
    """20-byte sample. Integrity/confidentiality are supplied by encrypted BLE."""
    if len(challenge) != 12:
        raise ValueError("sample challenge must be 12 bytes")
    return PAYLOAD.pack(1, int(held) | (int(fast) << 1), forward, right, sequence) + challenge


@dataclass(frozen=True)
class Sample:
    forward: int
    right: int
    fast: bool
    received: float


class Guard:
    """One fresh challenge per sample, increasing sequence, release before arming.

    Caller serialises access. All times must use the same monotonic clock.
    Invalid input never refreshes the last accepted sample or arms the receiver.
    """

    def __init__(self, key, timeout=0.25):
        if len(key) != 32:
            raise ValueError("key must contain exactly 32 bytes")
        if not math.isfinite(timeout) or not 0.1 <= timeout <= 0.25:
            raise ValueError("timeout must be between 0.1 and 0.25 seconds")
        self.key = key
        self.timeout = timeout
        self.rejected = 0
        self.reset()

    def reset(self):
        self.authenticated = False
        self.auth_nonce = None
        self.pending = None
        self.sequence = 0
        self.armed = False
        self.sample = None
        self.last_valid = None

    def begin_auth(self):
        self.reset()
        self.auth_nonce = secrets.token_bytes(16)
        return self.auth_nonce

    def finish_auth(self, proof, *, wait_for_fresh=False):
        if self.auth_nonce is None:
            return False
        expected = authenticate(self.key, self.auth_nonce)
        self.authenticated = hmac.compare_digest(proof, expected)
        if self.authenticated or not wait_for_fresh:
            self.auth_nonce = None
        return self.authenticated

    def expire(self, now):
        if self.last_valid is not None and now >= self.last_valid + self.timeout:
            self.armed = False
            self.sample = None

    def challenge(self, now):
        self.expire(now)
        if not self.authenticated:
            raise RuntimeError("session is not authenticated")
        nonce = secrets.token_bytes(12)
        self.pending = (nonce, now)
        return nonce

    def accept(self, packet, now):
        self.expire(now)
        if not self.authenticated or self.pending is None or len(packet) != 20:
            return self.reject()
        nonce, issued = self.pending
        if not 0 <= now - issued < self.timeout:
            return self.reject()
        body, echoed_nonce = packet[:8], packet[8:]
        if not hmac.compare_digest(echoed_nonce, nonce):
            return self.reject()
        version, flags, forward, right, seq = PAYLOAD.unpack(body)
        if (version != 1 or flags & ~3 or not self.sequence < seq <= 0xFFFFFFFF
                or abs(forward) > 100 or abs(right) > 100):
            return self.reject()
        held = bool(flags & 1)
        if not held and (forward or right):
            return self.reject()
        self.pending = None  # Each challenge accepts exactly one response.
        self.sequence = seq
        self.last_valid = issued
        if not held:
            self.armed = True
            self.sample = Sample(0, 0, bool(flags & 2), issued)
        elif self.armed:
            self.sample = Sample(forward, right, bool(flags & 2), issued)
        else:
            self.sample = None
        return True

    def reject(self):
        self.rejected += 1
        return False


def velocities(sample, max_linear, max_angular, deadband=5, slow_scale=1.0):
    """Return m/s and rad/s; right on the watch is negative ROS yaw."""
    if sample is None:
        return 0.0, 0.0

    def axis(value):
        magnitude = abs(value)
        if magnitude <= deadband:
            return 0.0
        return math.copysign((magnitude - deadband) / (100 - deadband), value)

    scale = 1.0 if sample.fast else slow_scale
    return axis(sample.forward) * max_linear * scale, -axis(sample.right) * max_angular * scale
