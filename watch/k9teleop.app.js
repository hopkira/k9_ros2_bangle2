/* Bangle.js 2 K9 teleoperation. Install module + private key before this app.
 * No unencrypted advertisements carry commands; UART is disabled while running.
 */
(function () {
  var SERVICE = "7c900001-8e40-4f90-a6b1-923b72a62ca0";
  var CHALLENGE = "7c900002-8e40-4f90-a6b1-923b72a62ca0";
  var COMMAND = "7c900003-8e40-4f90-a6b1-923b72a62ca0";
  var AUTH = "7c900004-8e40-4f90-a6b1-923b72a62ca0";
var fast_joy_img = {
  width : 176, height : 176, bpp : 3,
  buffer : require("heatshrink").decompress(atob("jlx44C+geOnHjATWAMgQgcAQJfc4CoGQeztNhyDxIBsAgKDvH5wADVq5ZVuBBSQy5ZUH6YADQdHAIK6DnwBAXAASDlIDUAg6DjIDYABF6JTQ4BBdgCDgwC2P8AQOhyDffCH8CB0BQbxxPgP//6VPgCDdFp5BC+ATPQbgsPgF/IIP+CZ62OKBlwIKf/4AUPQbTyQj5AC//4K6CDZFJ8HIAYABIKEHQa/gIK38ISCDXE58BIApBSQawnQII//+AZPXJZNK4AnPv5BYgCDUwAmQIJH/LiEOQadwEp8fIBH//DgQQaXgQSBAJAAIcQQaYkQCgQ+GBAIcQg6DREaCGJTyIACQaIlTg7CWUIyDNEqiDbXhBKH4CDvgCD/AAMOQZtwKxiDWg/8WBcBQZuAEQl/GIq2JQZweG/wNFQZoTFIIxiEQaUAj5CGQaRlGIJ6DPgZBLQbXwIBCDPMRsHQZYgMIJKDPgEPUhiDLIKyDdgCDRcxqDTIJo7FI4gyHEBplIBxEfMRqDKEAyDHWxQANIJyDZIK8HMI4vHQbP8IM0OQY9wEQ6DHIKsBIA6DRwCDP//wIMsAQY4jIQY5BVDpBBIgKDG8AiHQZP+IMqD/AAUHQbBBUh5BRgCDQ4EfEIn8ICb1BH4wjBQbXAQwpBVgE/Dgn4EwSDOERNwdgxAVOILCGVQKDOEJEDfwTsEIK0ADYf+EYSDcdgYgJAB0fDgRlCgIgJQZzsHILEDIIWACJqDDF5zsBMoQAXv///gQNQYjsQILUP//gSpyDSKwJAZgEB/4RPQaYAcnAPOQagAtQeAAQhyDBuBB9QYWAQf6D/Qf6D/AAcBQf4ABQf6D/QYoKIRlgsIQZUD+BBrhyDSj5Bsh/AQZATI/5Bt/CDQg5Bu/6DQn5Bv8CDOgP/IN/8Xg6MHIIP+nHjx04C45Bh/+AQZt/CIIAEIMJrCAAqzGQY5BpgE/FQ3+QZkfLA6Dq//AQZZBqQZH//APFQYkHK5CDr/6DKINaDJ//gQZBWKQdgsEQYhBsQZX/wCD///wQY5WKQexHBQeosEQYsAQevgB4iDEgEfQegPEQY0DQef4Bwk4QYsAv6Dy4CDLgEPCw+AQdH+BwqDHLIXx48cuICBYsMHEwazC+AOGLJIRGAEqzCVoyDHJQJBv/i8G44TIIN/gBIyDIgEfINwIGQZUDINv4BI6DJgFwINnAQZEDwAUHhxBrFhKDKAGqDLAGyDBf1iD/ACcOQf6D/Qf4AEuKDBxyD/Qf6D/QYlx4ATOjiD/gH/wAwanAPOHwKDRg//+BAZgP/WB6DDKx0///+ILMP//gQcBlBAAKVOABV///8QbkDwBlDAAP4IC8DDgQjCQZ/HBxPwMoYACIK8fDYQjCgKkJQZ/+MogABdhwAIDYYjBMoJBJ8aDNDQRlDAALsOAA8HDgg+BIJMHQYpxIQAP4EYjsPAA8/DYn4MoKDPjiDJIAzsDACMBDgxBKQaIAHdgQARh4eIIJE4QbCnKABIdRgI7BQYnjeo6DeL6SDHuAjQ+BBTgKDrCI5BVUJEOQbH8ICYABg6DPHYSDFxyDP8BBdQaNxKY6DHICoABj6Dn/BBeQY47EQYvHQZpiHWw5CJEBo7FI4qDM+AxJCAvgB5EPQZg4CQapBJQaBBFQY0HQZZlFQYxiHQaRiFQacccyaDSEBiDZ//4Qa8fUhg4DQZNwMRZ0IQZ5BGQYsBHAiDH8eAKxR0KQZpQF/AjBBokOQaYAPQZ0HDhg4FQZBWFACCDNABg4HQY9xbQiDeABg4HQZE4Qf4CBQd0HQaJoUQbQ1FQZccEaEfH4qGUgI1HQZXjwBBa/BeQGo6DLuAlQv5BI4AaPGpCDLxxBQh5AH/waQhyDTuJoQgJBH+AZPGpSDLnBpQn5BGwAYPGpZNLIKEHIAv8C6CDX8BCQIIoWQGRKDOjlwFR8fIKkBGRSDN8bvRIAfACp8OQbNxFiF/IKYyMQZoCBFh8PIAPwTCAyNQZvHeSBBRg4yOKB3gIR8//gRPF5iDRjlwOJ5TPF5yDQAQJyPABwvQQaACBILovRKaK2PABosOQakcuA/ZgIsQQaYCBIDAsTQaYCBIC0HFihWU8eAIKgpTQawCB4A/RFKyDWAQPgIKAmUQbKGPEzKDYQxojYQbgCnQbQCmA="))};

var slow_joy_img = {
  width : 176, height : 176, bpp : 3,
  buffer : require("heatshrink").decompress(atob("jlx44C+gUChEgwQCb8AgfQf4CBgeOnHjATbnBhwgdnBieuBBBgKD88BABAASD7IAkAQfRAFgCndL7nAIQyD4wBAGAAKD3IBEAg6D1IBIABEzRcZ4BBLgCDywA6G8AGFhyDxuA5Fg/8A4sBQfE//4IFQfEB///+CD9h5BB/yD9v5BB//AQfcDIAX//CD7j5BD/6D7IAn/8CD5g5BF/iD5n5BF/4LCQesBIA3/+CD3h5BH/yD3v5BH//AQesfIBAABQeoFCHwv8BAKD1AARBF8AJCQegACZApBDQf6D/Qf6D/Qf6D/Qf6D/Qf6D/Qf6D/QZoLFBIaD3ABKD3ABKD/Qf6D/Qf6D/Qf6D/Qf6D/Qf6D/Qf6D/Qf6D/Qf6D/Qf6D/Qf6D/Qf6D/Qb2OQf6DuFhoApTAhuSAFKYEQYeAIO8AQY46yWwqDH8AUFvxBrhyDTKwoAmv/AAwkHQZcf/xBrh/4A4qDFBYsf+CDs/4HFQYoLF/6Dt/65FHwSDHg//QdhBB/iDPn6DBnDUC8eAIM//FIiDE4AJDgIRBAAhZFADhrBAAqzFQYZTHAAqDhII/+BokOQY9/QeP/HAiDHgYVHQdX//CDGuAHDj4VHQdf/BocBQYJ0EChCDr//gBwaDFg4UIQdgsDQYwUJQdgsEQYJHDCZKDs//wX4aDEYpKDsNwiDBuBBMQdgsDgPHQYkAj6D08CDJIJKDsBoaDCxwHDgaDz/ANDhyDBuPABAd/QeQ4EuKDGgEPQeP+XgmOQY8BCQXHBYICBQcMHEwazC+AMDBYRECLIxTEAE6zCVoiDE45ZFKYoAnQYP8A4iDF8ALEQd41F8aDEfYsfQdy5FQZcDQdv4A4qDLgF+QdnAQZfjwANEhxBrFgw7BQYtwHdYALgI7BQZYAzQf6DJxxB3hyDHASiYONwgCUQYgCTwBuSASiD/Qf6D/Qf6D/Qf6D/Qf6D/Qf6D/Qf6D/Qf6D/Qf6D/Qf6D/Qf6D/Qf6D/Qf6DL8CD/g//AAiD7IIqJDQf6D/Qf6D/Qf6D/Qf6D/Qf6D/Qf6D/QZcOQY6ABQesfH4qGFQekDIBP4QesAv5BI4CD1gEPIA/+BYKD1gJBH+ALCQekAn5BGBYSD1gEHIAv8BQSD2gBBFBIaD2gEfIJCD3gZAD4CD7gF/II6D3gEPIAPwBAiD4gJBHQfEAn/8A4qD4gEH8AHFQeWOHIoAHQeQCBIBYmaQbM4IJYjXQbscIBMHQevjwBBIEbKDduPAIAwjbQbgCBIAojdQbgCBIAcHEbpfd8eAIIQgcQcFx4EAEDyDfAQIggQb4ChgOGjFhAXoA="))};



  var session = false;
  var protocol = require("k9teleop");
  var stored = require("Storage").readJSON("k9teleop.key.json", true);
  if (!stored || !stored.key) { E.showMessage("Install private key first", "K9 teleop"); return; }
  var key = protocol.fromHex(stored.key);
  // Fail before advertising if the firmware lacks working SHA256.
  protocol.hmac(key, new Uint8Array(0));
  var held = false, ready = false, fast = false, forward = 0, right = 0;
  var sequence = 0, lastChallenge = 0, pairingUntil = 0, pin = "", menu = false;

  var lastSampleAt, lastRejectedAt, lastDisconnectAt, lastRejectionDelay;
  var rejectedQueueMs, rejectedDispatchMs, rejectedGuardMs;
  var lastTimerAt, maxTimerGapMs = 0, rejectTimerAgeMs, rejectTimerGapMs;
  var diagnostics = {writes: 0, blocked: 0, locked: 0, insecure: 0, security: "", samples: 0, readyRedraws: 0, drags: 0, error: ""};
  function neutral() { held = false; forward = 0; right = 0; }
  function secure(recordFailure) {
    var s = NRF.getSecurityStatus();
    var ok = s.connected && s.encrypted && s.mitm_protected && s.bonded;
    if (!ok && recordFailure) {
      diagnostics.security = (s.connected ? "" : "C") +
        (s.encrypted ? "" : "E") + (s.mitm_protected ? "" : "M") +
        (s.bonded ? "" : "B");
    }
    return ok;
  }
  function security(pair) {
    NRF.setSecurity({display: true, keyboard: false, mitm: true, lesc: true,
      bond: true, pair: pair, encryptUart: true});
  }
  function draw() {
    if (menu) return;
    g.reset().clear();
    if (pairingUntil) {
      g.setFont("6x8", 2).setFontAlign(0, 0);
      g.drawString("PAIR WITH JETSON", 88, 35);
      g.drawString(pin || "Waiting...", 88, 85);
      g.setFont("6x8", 1).drawString("Motion disabled", 88, 130);
      return;
    }
    // Original artwork and joystick travel, using the authenticated protocol axes.
    g.drawImage(fast ? fast_joy_img : slow_joy_img, 0, 0);
    var joystickColor = "#666666";
    if (ready) joystickColor = fast ? "#ff0000" : "#00ff00";
    g.setColor(joystickColor);
    g.fillCircle(87 + right * 0.65, 87 - forward * 0.65, fast ? 20 : 10);
  }
  function respond(event) {
    var enteredAt = getTime();
    diagnostics.writes++;
    try {
      handleRequest(event, enteredAt);
    } catch (error) {
      diagnostics.error = String(error);
      throw error;
    }
  }
  function handleRequest(event, enteredAt) {
    var challenge = new Uint8Array(event.data);
    if (pairingUntil || menu) { diagnostics.blocked++; return; }
    if (Bangle.isLocked()) { diagnostics.locked++; return; }
    if (!secure(true)) {
      diagnostics.insecure++;
      lastRejectedAt = getTime();
      if (lastTimerAt !== undefined) {
        rejectTimerAgeMs = Math.round(1000 * (enteredAt - lastTimerAt));
        rejectTimerGapMs = maxTimerGapMs;
      }
      if (typeof event.receivedAt === "number" && typeof event.queuedAt === "number") {
        rejectedQueueMs = Math.round(1000 * (event.queuedAt - event.receivedAt));
        rejectedDispatchMs = Math.round(1000 * (enteredAt - event.queuedAt));
        rejectedGuardMs = Math.round(1000 * (lastRejectedAt - enteredAt));
      }
      lastRejectionDelay = lastSampleAt === undefined
        ? undefined : Math.round(1000 * (lastRejectedAt - lastSampleAt));
      return;
    }
    if (challenge.length === 16) {
      // Expensive application authentication only once per connection.
      if (session) return;
      session = true; sequence = 0; ready = false;
      var authServices = {}; authServices[SERVICE] = {};
      authServices[SERVICE][AUTH] = {value: protocol.authenticate(key, challenge)};
      NRF.updateServices(authServices);
      return;
    }
    if (challenge.length !== 12 || !session) return;
    var now = getTime();
    if (now - lastChallenge >= 0.25) ready = false;
    lastChallenge = now;
    // A held finger after a gap cannot silently rearm the robot.
    var becameReady = !ready && !held;
    if (becameReady) ready = true;
    if (sequence >= 4294967295) { ready = false; NRF.disconnect(); return; }
    sequence++;
    var value = protocol.packet(challenge, sequence,
      ready && held ? forward : 0, ready && held ? right : 0, held, fast);
    var services = {}; services[SERVICE] = {};
    services[SERVICE][COMMAND] = {value: value, notify: true};
    NRF.updateServices(services);
    diagnostics.samples++;
    lastSampleAt = now;
    if (becameReady) setTimeout(function () {
      if (ready && !menu) {
        draw();
        diagnostics.readyRedraws++;
      }
    }, 0);
  }

  security(false);
  var services = {}; services[SERVICE] = {};
  // lesc selects authenticated LE Secure Connections (security mode 1 level 4).
  services[SERVICE][CHALLENGE] = {value: new Uint8Array(16), maxLen: 16,
    writable: true, security: {write: {lesc: true}}, onWrite: respond};
  services[SERVICE][COMMAND] = {value: new Uint8Array(20), maxLen: 20,
    readable: true, notify: true, security: {read: {lesc: true}}};
  services[SERVICE][AUTH] = {value: new Uint8Array(32), maxLen: 32,
    readable: true, security: {read: {lesc: true}}};
  NRF.setServices(services, {uart: false});
  NRF.setAdvertising({}, {name: "K9 Teleop", showName: true, manufacturer: false,
    discoverable: true, connectable: true});
  // setAdvertising configures the payload but does not wake sleeping Bluetooth.
  NRF.wake();
  NRF.on("connect", function () {
    session = false; sequence = 0; ready = false; lastChallenge = 0;
    lastSampleAt = lastRejectedAt = lastDisconnectAt = lastRejectionDelay = undefined;
    rejectedQueueMs = rejectedDispatchMs = rejectedGuardMs = undefined;
    lastTimerAt = getTime();
    maxTimerGapMs = 0;
    rejectTimerAgeMs = rejectTimerGapMs = undefined;
    draw();
  });
  var capturedDisconnect = false;
  NRF.on("disconnect", function (reason) {
    lastDisconnectAt = getTime();
    session = false; ready = false; lastChallenge = 0; neutral();
    if (!capturedDisconnect && diagnostics.writes) {
      capturedDisconnect = true;
      try {
        diagnostics.disconnect = reason;
        diagnostics.freeBlocks = process.memory(false).free;
        require("Storage").writeJSON("k9teleop.diag.json", diagnostics);
      } catch (error) {
        diagnostics.error = String(error);
      }
    }
    draw();
  });
  NRF.on("passkey", function (value) { if (pairingUntil) { pin = value; draw(); } });
  function drag(event) {
    diagnostics.drags++;
    if (!event.b) { neutral(); draw(); return; }
    if (pairingUntil || menu || Bangle.isLocked()) return;
    held = true;
    var value = protocol.axes(event.x, event.y, fast);
    forward = value.forward; right = value.right;
    draw();
  }
  function joystickUI() {
    E.showMenu();
    menu = false;
    Bangle.setUI({mode: "custom", drag: drag, btn: openMenu});
    draw();
  }
  // Use an explicit menu instead of a double-tap that can occur while dragging.
  function openMenu() {
    neutral(); ready = false; menu = true;
    var saved = !diagnostics.writes && require("Storage").readJSON("k9teleop.diag.json", true);
    var counters = saved && saved.writes ? saved : diagnostics;
    var items = {
      "": {title: "K9 Joystick"},
      "< Back": joystickUI,
      "Free movement": {value: fast, onchange: function (v) { fast = v; }},
      "Pair for 60s": function () {
        pairingUntil = getTime() + 60; pin = ""; security(true);
        NRF.wake();
        joystickUI();
      }
    };
    items[counters === diagnostics ? "Diagnostics" : "Last disconnect"] = {};
    items["BLE writes " + counters.writes] = {};
    items["Samples " + counters.samples] = {};
    items["Menu " + counters.blocked + "  Locked " + counters.locked] = {};
    items["Insecure " + counters.insecure + "  " + (counters.security || "-")] = {};
    if (counters === diagnostics && lastRejectedAt !== undefined) {
      if (lastRejectionDelay !== undefined) {
        items["Reject after " + lastRejectionDelay + " ms"] = {};
      }
      if (lastDisconnectAt !== undefined) {
        var offset = Math.round(1000 * (lastRejectedAt - lastDisconnectAt));
        items["Reject vs drop " + offset + " ms"] = {};
      }
    }
    if (counters === diagnostics && rejectedQueueMs !== undefined) {
      items["BLE queue " + rejectedQueueMs + " ms"] = {};
      items["JS dispatch " + rejectedDispatchMs + " ms"] = {};
      items["App checks " + rejectedGuardMs + " ms"] = {};
    }
    if (counters === diagnostics && rejectTimerAgeMs !== undefined) {
      items["Timer age " + rejectTimerAgeMs + " ms"] = {};
      items["Max timer gap " + rejectTimerGapMs + " ms"] = {};
    }
    items[counters.error ? "Error: " + counters.error.substr(0, 32) : "No request error"] = {};
    items["Exit"] = function () { NRF.disconnect(); load(); };
    E.showMenu(items);
  }
  Bangle.setLCDTimeout(0);
  Bangle.setLocked(false);
  Bangle.on("lock", function (locked) {
    if (locked) { neutral(); ready = false; draw(); }
  });
  E.on("kill", function () { neutral(); ready = false; security(false); NRF.disconnect(); });
  setInterval(function () {
    var now = getTime();
    if (lastTimerAt !== undefined) {
      maxTimerGapMs = Math.max(maxTimerGapMs, Math.round(1000 * (now - lastTimerAt)));
    }
    lastTimerAt = now;
    if (pairingUntil && now >= pairingUntil) {
      pairingUntil = 0; pin = ""; security(false); ready = false;
      NRF.disconnect();
    }
    if (now - lastChallenge >= 0.25 || !secure()) {
      if (ready) { ready = false; draw(); }
    }
  }, 100);
  joystickUI();
})();
