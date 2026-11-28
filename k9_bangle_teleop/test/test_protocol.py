import hashlib
import hmac
import struct
import unittest

from k9_bangle_teleop.protocol import Guard, Sample, authenticate, encode, velocities

KEY = bytes(range(32))


class ProtocolTests(unittest.TestCase):
    def setUp(self):
        self.guard = Guard(KEY)
        nonce = self.guard.begin_auth()
        self.assertTrue(self.guard.finish_auth(authenticate(KEY, nonce)))

    def send(self, seq, now, forward=0, right=0, held=False, fast=False):
        nonce = self.guard.challenge(now)
        return self.guard.accept(encode(nonce, seq, forward, right, held, fast), now + 0.01)

    def test_requires_authentication(self):
        guard = Guard(KEY)
        with self.assertRaises(RuntimeError):
            guard.challenge(0)
        self.assertFalse(guard.accept(bytes(20), 0))

    def test_stale_characteristic_value_can_be_retried(self):
        stale_nonce = self.guard.begin_auth()
        nonce = self.guard.begin_auth()
        self.assertFalse(self.guard.finish_auth(authenticate(KEY, stale_nonce), wait_for_fresh=True))
        self.assertFalse(self.guard.authenticated)
        self.assertTrue(self.guard.finish_auth(authenticate(KEY, nonce), wait_for_fresh=True))
        self.assertFalse(self.guard.finish_auth(authenticate(KEY, nonce), wait_for_fresh=True))

    def test_wrong_key_and_old_proof(self):
        nonce = self.guard.begin_auth()
        self.assertFalse(self.guard.finish_auth(authenticate(bytes(32), nonce)))
        self.assertFalse(self.guard.finish_auth(authenticate(KEY, nonce)))
        old = nonce
        self.guard.begin_auth()
        self.assertFalse(self.guard.finish_auth(authenticate(KEY, old)))

    def test_held_on_connect_cannot_arm(self):
        self.send(1, 0, 100, held=True)
        self.assertIsNone(self.guard.sample)
        self.assertFalse(self.guard.armed)
        self.send(2, 0.1)
        self.send(3, 0.2, 100, held=True)
        self.assertEqual(self.guard.sample.forward, 100)

    def test_release_zero(self):
        self.send(1, 0)
        self.send(2, 0.1, -100, held=True)
        self.send(3, 0.2)
        self.assertEqual(self.guard.sample.forward, 0)

    def test_timeout_requires_release_even_if_held_samples_resume(self):
        self.send(1, 0)
        self.send(2, 0.1, 100, held=True)
        self.guard.expire(0.35)
        self.assertIsNone(self.guard.sample)
        self.send(3, 0.4, 100, held=True)
        self.assertFalse(self.guard.armed)
        self.send(4, 0.5)
        self.send(5, 0.6, 100, held=True)
        self.assertEqual(self.guard.sample.forward, 100)

    def test_one_response_per_challenge(self):
        nonce = self.guard.challenge(0)
        packet = encode(nonce, 1)
        self.assertTrue(self.guard.accept(packet, 0.01))
        self.assertFalse(self.guard.accept(packet, 0.02))

    def test_old_challenge_and_old_sequence(self):
        old = self.guard.challenge(0)
        self.guard.challenge(0.1)
        self.assertFalse(self.guard.accept(encode(old, 1), 0.11))
        self.send(2, 0.2)
        self.assertFalse(self.send(1, 0.3))
        self.assertFalse(self.send(2, 0.4))

    def test_invalid_packets_do_not_refresh_watchdog(self):
        self.send(1, 0)
        nonce = self.guard.challenge(0.1)
        cases = [b'', bytes(21), encode(nonce, 2, 101, held=True),
                 encode(nonce, 2, 1, held=False),
                 bytes([2]) + encode(nonce, 2)[1:],
                 bytes([1, 4]) + encode(nonce, 2)[2:]]
        for packet in cases:
            self.assertFalse(self.guard.accept(packet, 0.11))
        self.assertEqual(self.guard.last_valid, 0)
        self.guard.expire(0.25)
        self.assertFalse(self.guard.armed)

    def test_delayed_response_has_no_extra_lifetime(self):
        nonce = self.guard.challenge(0)
        self.assertTrue(self.guard.accept(encode(nonce, 1), 0.24))
        self.guard.expire(0.25)
        self.assertIsNone(self.guard.sample)

    def test_expired_response(self):
        nonce = self.guard.challenge(0)
        self.assertFalse(self.guard.accept(encode(nonce, 1), 0.25))

    def test_disconnect_resets_authentication(self):
        self.send(1, 0)
        self.guard.reset()
        self.assertFalse(self.guard.authenticated)
        self.assertFalse(self.guard.armed)
        self.assertIsNone(self.guard.sample)

    def test_counter_exhaustion_never_wraps(self):
        self.send(0xFFFFFFFF, 0)
        self.assertFalse(self.send(0, 0.1))
        self.assertFalse(self.send(1, 0.2))

    def test_mapping(self):
        self.assertEqual(velocities(Sample(100, 100, True, 0), 1.398918, 1.3836973294),
                         (1.398918, -1.3836973294))
        self.assertEqual(velocities(Sample(-100, -100, False, 0), 2, 4, slow_scale=0.5), (-1, 2))
        self.assertEqual(velocities(Sample(5, -5, True, 0), 2, 4), (0, 0))
        self.assertEqual(velocities(None, 2, 4), (0, 0))

    def test_watch_byte_fixture(self):
        self.assertEqual(encode(bytes(range(12)), 0x12345678, -100, 100, True, True).hex(),
                         '01039c6478563412000102030405060708090a0b')

    def test_hmac_known_vector(self):
        # Independent hashlib/hmac reference for the documented session domain.
        nonce = bytes(range(16))
        expected = hmac.new(KEY, b'K9TELEOP1' + nonce, hashlib.sha256).digest()
        self.assertEqual(authenticate(KEY, nonce), expected)

    def test_timeout_validation(self):
        for timeout in (0, 1, float('nan'), float('inf')):
            with self.assertRaises(ValueError):
                Guard(KEY, timeout)


if __name__ == '__main__':
    unittest.main()
