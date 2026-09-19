/* Bangle.js 2 K9 teleoperation. Install module + private key before this app.
 * No unencrypted advertisements carry commands; UART is disabled while running.
 */
(function () {
  var SERVICE = "7c900001-8e40-4f90-a6b1-923b72a62ca0";
  var CHALLENGE = "7c900002-8e40-4f90-a6b1-923b72a62ca0";
  var COMMAND = "7c900003-8e40-4f90-a6b1-923b72a62ca0";
  var AUTH = "7c900004-8e40-4f90-a6b1-923b72a62ca0";
  var session = false;
  var protocol = require("k9teleop");
  var stored = require("Storage").readJSON("k9teleop.key.json", true);
  if (!stored || !stored.key) { E.showMessage("Install private key first", "K9 teleop"); return; }
  var key = protocol.fromHex(stored.key);
  // Fail before advertising if the firmware lacks working SHA256.
  protocol.hmac(key, new Uint8Array(0));
  var held = false, ready = false, fast = false, forward = 0, right = 0;
  var sequence = 0, lastChallenge = 0, pairingUntil = 0, pin = "", menu = false;

  function neutral() { held = false; forward = 0; right = 0; }
  function secure() {
    var s = NRF.getSecurityStatus();
    return s.connected && s.encrypted && s.mitm_protected && s.bonded;
  }
  function security(pair) {
    NRF.setSecurity({display: true, keyboard: false, mitm: true, lesc: true,
      bond: true, pair: pair, encryptUart: true});
  }
  function draw() {
    if (menu) return;
    g.reset().clear();
    g.setFont("6x8", 2).setFontAlign(0, 0);
    if (pairingUntil) {
      g.drawString("PAIR WITH JETSON", 88, 35);
      g.drawString(pin || "Waiting...", 88, 85);
      g.setFont("6x8", 1).drawString("Motion disabled", 88, 130);
      return;
    }
    g.drawString(fast ? "FREE" : "AXIS", 88, 12);
    g.setColor(ready ? "#00ff00" : "#ff8000").drawCircle(87, 87, 65);
    g.drawLine(22, 87, 152, 87).drawLine(87, 22, 87, 152);
    g.fillCircle(87 + right * 0.65, 87 - forward * 0.65, fast ? 10 : 6);
    g.setFont("6x8", 1).drawString(ready ? "Hold + drag to drive" : "Release / waiting for Jetson", 88, 161);
    g.drawString("Button: menu", 88, 172);
  }
  function respond(event) {
    var challenge = new Uint8Array(event.data);
    if (pairingUntil || menu || Bangle.isLocked() || !secure()) return;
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
    if (!ready && !held) { ready = true; draw(); }
    if (sequence >= 4294967295) { ready = false; NRF.disconnect(); return; }
    sequence++;
    var value = protocol.packet(challenge, sequence,
      ready && held ? forward : 0, ready && held ? right : 0, held, fast);
    var services = {}; services[SERVICE] = {};
    services[SERVICE][COMMAND] = {value: value, notify: true};
    NRF.updateServices(services);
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
  NRF.on("connect", function () { session = false; sequence = 0; ready = false; lastChallenge = 0; draw(); });
  NRF.on("disconnect", function () { session = false; ready = false; lastChallenge = 0; neutral(); draw(); });
  NRF.on("passkey", function (value) { if (pairingUntil) { pin = value; draw(); } });
  function drag(event) {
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
    E.showMenu({
      "": {title: "K9 teleop"},
      "< Back": joystickUI,
      "Free movement": {value: fast, onchange: function (v) { fast = v; }},
      "Pair for 60s": function () {
        pairingUntil = getTime() + 60; pin = ""; security(true);
        joystickUI();
      },
      "Exit": function () { NRF.disconnect(); load(); }
    });
  }
  Bangle.setLCDTimeout(0);
  Bangle.setLocked(false);
  Bangle.on("lock", function (locked) { if (locked) { neutral(); ready = false; } });
  E.on("kill", function () { neutral(); ready = false; security(false); NRF.disconnect(); });
  setInterval(function () {
    var now = getTime();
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
