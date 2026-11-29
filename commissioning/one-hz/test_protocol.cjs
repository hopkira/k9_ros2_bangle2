// Runs the production Espruino module with Node's SHA256 as the firmware primitive.
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const fs = require('node:fs');
const vm = require('node:vm');
let hashes = 0;
const context = {exports: {}, Uint8Array, DataView, Math, Error, parseInt,
  require: name => {
    assert.equal(name, 'crypto');
    return {SHA256: input => {
      hashes++;
      return new Uint8Array(crypto.createHash('sha256').update(input).digest()).buffer;
    }};
  }};
vm.runInNewContext(fs.readFileSync(__dirname + '/k9teleop.js', 'utf8'), context);
const p = context.exports;
const key = Uint8Array.from({length: 32}, (_, i) => i);
const keyHex = Buffer.from(key).toString('hex').toUpperCase();
assert.deepEqual(Buffer.from(p.fromHex(keyHex)), Buffer.from(key));
assert.throws(() => p.fromHex(keyHex.slice(1)), /Expected 32-byte key/);
assert.throws(() => p.fromHex('g' + keyHex.slice(1)), /Expected 32-byte key/);
assert.throws(() => p.fromHex(null), /Expected 32-byte key/);
const nonce = Uint8Array.from({length: 16}, (_, i) => i);
const expected = crypto.createHmac('sha256', key).update('K9TELEOP1').update(nonce).digest();
assert.deepEqual(Buffer.from(p.authenticate(key, nonce)), expected);
// RFC 4231 test case 1, padded to the protocol's fixed 32-byte key size.
const rfcKey = new Uint8Array(32); rfcKey.fill(0x0b, 0, 20);
assert.equal(Buffer.from(p.hmac(rfcKey, Buffer.from('Hi There'))).toString('hex'),
  'b0344c61d8db38535ca8afceaf0bf12b881dc200c9833da726e9376c2e32cff7');
const count = hashes;
const challenge = nonce.slice(0, 12);
const packet = p.packet(challenge, 0x12345678, -100, 100, true, true);
assert.equal(Buffer.from(packet).toString('hex'), '01039c6478563412000102030405060708090a0b');
for (let i = 1; i <= 100; i++) p.packet(challenge, i, 100, 0, true, false);
assert.equal(hashes, count, 'joystick sample hot path must not hash');
assert.throws(() => p.packet(challenge, 0, 0, 0, false, false));
assert.throws(() => p.packet(challenge, 1, 101, 0, true, false));
assert.throws(() => p.packet(challenge, 1, 1, 0, false, false));
assert.equal(p.axes(87, 22, false).forward, 100);
assert.equal(p.axes(152, 87, false).right, 100);
assert.equal(p.axes(22, 87, false).right, -100);
assert.equal(p.axes(87, 152, false).forward, -100);
assert.equal(p.axes(152, 120, false).forward, 0);
const diagonal = p.axes(175, 175, true);
assert.equal(diagonal.forward, -71);
assert.equal(diagonal.right, 71);
console.log('Watch protocol: HMAC vector, packet bytes, limits, axes, zero hashes per sample passed');
// Exercise the actual app with a minimal firmware harness.
let now = 1, secure = true, locked = false, updated = [], registered, button, shownMenu, wakes = 0;
const events = {}, bangleEvents = {};
const snapshots = [];
const deferred = [];
let timer;
let joystickColor;
const display = new Proxy({
  setColor: color => { joystickColor = color; return display; },
}, {get: (target, key) => target[key] || (() => display)});
const firmwareModules = {
  k9teleop: p,
  Storage: {
    readJSON: name => name === 'k9teleop.key.json'
      ? {key: Buffer.from(key).toString('hex')}
      : snapshots.at(-1)?.[1],
    writeJSON: (name, value) => { snapshots.push([name, JSON.parse(JSON.stringify(value))]); },
  },
  heatshrink: {decompress: () => new ArrayBuffer(0)}, // Graphics are stubbed.
};
const app = {require: name => {
    assert.ok(Object.hasOwn(firmwareModules, name), 'Unexpected firmware module: ' + name);
    return firmwareModules[name];
  },
  process: {memory: gc => { assert.equal(gc, false); return {free: 1234}; }},
  atob, Uint8Array, Math, getTime: () => now, g: display, BTN: 1,
  NRF: {getSecurityStatus: () => ({connected: secure, encrypted: secure, mitm_protected: secure, bonded: secure}),
    setSecurity: () => {}, setServices: value => {registered = value;},
    updateServices: value => updated.push(value), setAdvertising: () => {}, wake: () => { wakes++; },
    disconnect: () => events.disconnect(), on: (name, fn) => {events[name] = fn;}},
  Bangle: {setUI: value => {button = value.btn; bangleEvents.drag = value.drag;},
    isLocked: () => locked, setLCDTimeout: () => {}, setLocked: () => {},
    on: (name, fn) => {bangleEvents[name] = fn;}},
  E: {showMessage: () => {}, showMenu: value => {shownMenu = value;}, on: () => {}},
  setWatch: fn => {button = fn;}, setInterval: fn => {timer = fn;}, setTimeout: fn => { deferred.push(fn); }, load: () => {}};
vm.runInNewContext(fs.readFileSync(__dirname + '/k9teleop.app.js', 'utf8'), app);
assert.equal(joystickColor, '#666666');
assert.equal(wakes, 1);
const service = Object.keys(registered)[0];
const challengeId = service.replace('0001', '0002');
const commandId = service.replace('0001', '0003');
const authId = service.replace('0001', '0004');
assert.equal(registered[service][challengeId].security.write.lesc, true);
assert.equal(registered[service][commandId].security.read.lesc, true);
const write = (data, timing) => registered[service][challengeId].onWrite({data: data.buffer, ...timing});
events.connect(); secure = false; write(nonce);
assert.equal(updated.length, 0);
secure = true; write(nonce);
assert.deepEqual(Buffer.from(updated.at(-1)[service][authId].value), expected);
const afterAuth = hashes;
write(nonce); // Only one expensive proof per connection.
assert.equal(hashes, afterAuth);
write(challenge); // Released sample arms both ends.
assert.ok(updated.at(-1)[service][commandId]);
assert.equal(joystickColor, '#666666');
deferred.shift()();
assert.equal(joystickColor, '#00ff00');
bangleEvents.drag({b: 1, x: 87, y: 22});
now += 0.1; write(challenge);
assert.equal(updated.at(-1)[service][commandId].value[2], 100);
bangleEvents.drag({b: 0}); now += 0.1; write(challenge);
assert.equal(updated.at(-1)[service][commandId].value[2], 0);
locked = true; bangleEvents.lock(true);
assert.equal(joystickColor, '#666666');
const beforeLock = updated.length; write(challenge);
assert.equal(updated.length, beforeLock);
locked = false; button(); write(challenge);
assert.equal(updated.length, beforeLock, 'menu must suppress motion responses');
assert.deepEqual(Object.keys(shownMenu).slice(4, -1), [
  'Diagnostics', 'BLE writes 7', 'Samples 3', 'Menu 0  Locked 1',
  'Insecure 1  CEMB', 'Timer age 0 ms', 'Max timer gap 0 ms', 'No request error',
]);
assert.deepEqual(Object.keys(shownMenu.Diagnostics), []);
shownMenu['< Back']();
button();
shownMenu['Pair for 60s'](); write(challenge);
assert.equal(wakes, 2);
assert.equal(updated.length, beforeLock, 'pairing mode must suppress motion responses');
assert.equal(hashes, afterAuth, 'app must not hash on sample requests');
events.disconnect(19);
events.disconnect(19);
assert.deepEqual(snapshots, [['k9teleop.diag.json', {
  writes: 9, blocked: 2, locked: 1, insecure: 1, security: 'CEMB',
  samples: 3, readyRedraws: 1, drags: 2, error: '', disconnect: 19, freeBlocks: 1234,
}]]);
vm.runInNewContext(fs.readFileSync(__dirname + '/k9teleop.app.js', 'utf8'), app);
button();
assert.deepEqual(Object.keys(shownMenu).slice(4, 7), [
  'Last disconnect', 'BLE writes 9', 'Samples 3',
]);
events.connect();
shownMenu['< Back']();
write(nonce);
write(challenge);
now += 0.1; timer();
now += 4.9;
secure = false;
write(challenge, {receivedAt: now - 4.8, queuedAt: now - 0.2});
button();
assert.ok(Object.hasOwn(shownMenu, 'Reject after 5000 ms'));
assert.ok(Object.hasOwn(shownMenu, 'BLE queue 4600 ms'));
assert.ok(Object.hasOwn(shownMenu, 'JS dispatch 200 ms'));
assert.ok(Object.hasOwn(shownMenu, 'App checks 0 ms'));
assert.ok(Object.hasOwn(shownMenu, 'Timer age 4900 ms'));
assert.ok(Object.hasOwn(shownMenu, 'Max timer gap 100 ms'));
shownMenu['< Back']();
now += 0.01;
events.disconnect(19);
button();
assert.ok(Object.hasOwn(shownMenu, 'Reject vs drop -10 ms'));
console.log('Watch app: secure GATT, session-only hashing, release, lock, menu, pairing gates passed');
