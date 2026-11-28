/* Shared watch protocol module. Save in Espruino Storage as "k9teleop". */
var crypto = require("crypto");
var DOMAIN = "K9TELEOP1";

function bytes(value) {
  if (typeof value === "string") {
    var out = new Uint8Array(value.length);
    for (var i = 0; i < value.length; i++) out[i] = value.charCodeAt(i);
    return out;
  }
  return new Uint8Array(value);
}

function concat(a, b) {
  var result = new Uint8Array(a.length + b.length);
  result.set(a); result.set(b, a.length);
  return result;
}

function fromHex(text) {
  if (typeof text !== "string" || text.length !== 64) throw new Error("Expected 32-byte key");
  var hex = "0123456789abcdefABCDEF";
  for (var i = 0; i < text.length; i++) {
    if (hex.indexOf(text[i]) < 0) throw new Error("Expected 32-byte key");
  }
  var key = new Uint8Array(32);
  for (var i = 0; i < 32; i++) key[i] = parseInt(text.substr(i * 2, 2), 16);
  return key;
}

// RFC 2104 HMAC over the firmware's SHA256 primitive; fixed 32-byte keys.
function hmac(key, message) {
  if (key.length !== 32) throw new Error("Expected 32-byte key");
  var inner = new Uint8Array(64), outer = new Uint8Array(64);
  for (var i = 0; i < 64; i++) {
    var value = i < key.length ? key[i] : 0;
    inner[i] = value ^ 0x36; outer[i] = value ^ 0x5c;
  }
  var hash = bytes(crypto.SHA256(concat(inner, message)));
  if (hash.length !== 32) throw new Error("SHA256 unavailable");
  return bytes(crypto.SHA256(concat(outer, hash)));
}

function authenticate(key, challenge) {
  if (challenge.length !== 16) throw new Error("Invalid session challenge");
  return hmac(key, concat(bytes(DOMAIN), challenge));
}

function packet(challenge, seq, forward, right, held, fast) {
  if (challenge.length !== 12 || seq < 1 || seq > 4294967295 ||
      Math.floor(seq) !== seq || Math.abs(forward) > 100 || Math.abs(right) > 100 ||
      Math.floor(forward) !== forward || Math.floor(right) !== right ||
      (!held && (forward !== 0 || right !== 0))) throw new Error("Invalid command");
  var result = new Uint8Array(20);
  var view = new DataView(result.buffer);
  result[0] = 1; result[1] = (held ? 1 : 0) | (fast ? 2 : 0);
  view.setInt8(2, forward); view.setInt8(3, right); view.setUint32(4, seq, true);
  result.set(challenge, 8);
  return result;
}

function axes(x, y, fast) {
  var dx = x - 87, dy = y - 87;
  if (fast) {
    var distance = Math.sqrt(dx * dx + dy * dy);
    if (distance > 65) { dx *= 65 / distance; dy *= 65 / distance; }
  } else if (Math.abs(dx) > Math.abs(dy)) {
    dx = Math.max(-65, Math.min(65, dx)); dy = 0;
  } else {
    dy = Math.max(-65, Math.min(65, dy)); dx = 0;
  }
  return {forward: Math.round(-dy / 65 * 100) || 0, right: Math.round(dx / 65 * 100) || 0};
}

exports.fromHex = fromHex;
exports.hmac = hmac;
exports.packet = packet;
exports.authenticate = authenticate;
exports.axes = axes;
