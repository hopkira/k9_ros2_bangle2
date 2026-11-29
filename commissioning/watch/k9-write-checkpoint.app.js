(function () {
  var SERVICE = "7c900001-8e40-4f90-a6b1-923b72a62ca0";
  var CHALLENGE = "7c900002-8e40-4f90-a6b1-923b72a62ca0";
  var SAMPLE = "7c900003-8e40-4f90-a6b1-923b72a62ca0";
  var AUTH = "7c900004-8e40-4f90-a6b1-923b72a62ca0";
  var storage = require("Storage");
  var protocol = require("k9teleop");
  var key = protocol.fromHex(storage.readJSON("k9teleop.key.json").key);
  protocol.hmac(key, new Uint8Array(0));

  var authenticated = false;
  var lastTick = getTime();
  var counters = {writes: 0, samples: 0, rejected: 0, maxTimerGapMs: 0, maxWriteAgeMs: 0, accepted: 0};
  function respond(event) {
    var entered = getTime();
    counters.writes++;
    if (typeof event.receivedAt === "number") {
      counters.maxWriteAgeMs = Math.max(counters.maxWriteAgeMs,
        Math.round((entered - event.receivedAt) * 1000));
    }
    var link = NRF.getSecurityStatus();
    if (!link.connected || !link.encrypted || !link.mitm_protected || !link.bonded) {
      counters.rejected++;
      counters.timerAgeMs = Math.round((entered - lastTick) * 1000);
      if (typeof event.receivedAt === "number" && typeof event.queuedAt === "number") {
        counters.bleQueueMs = Math.round((event.queuedAt - event.receivedAt) * 1000);
        counters.dispatchMs = Math.round((entered - event.queuedAt) * 1000);
      }
      return;
    }
    var challenge = new Uint8Array(event.data);
    var updates = {};
    updates[SERVICE] = {};
    if (challenge.length === 16 && !authenticated) {
      updates[SERVICE][AUTH] = {value: protocol.authenticate(key, challenge)};
      NRF.updateServices(updates);
      authenticated = true;
    } else if (challenge.length === 12 && authenticated) {
      counters.accepted++;
      if (counters.accepted === 1 || counters.accepted % 25 === 0) {
        counters.savedBy = "checkpoint";
        storage.writeJSON("k9writes.checkpoint.json", counters);
      }
    }
  }

  NRF.setSecurity({display: true, keyboard: false, mitm: true, lesc: true,
    bond: true, pair: false, encryptUart: true});
  var services = {};
  services[SERVICE] = {};
  services[SERVICE][CHALLENGE] = {value: new Uint8Array(16), maxLen: 16,
    writable: true, security: {write: {lesc: true}}, onWrite: respond};
  services[SERVICE][SAMPLE] = {value: new Uint8Array(20), maxLen: 20,
    readable: true, notify: true, security: {read: {lesc: true}}};
  services[SERVICE][AUTH] = {value: new Uint8Array(32), maxLen: 32,
    readable: true, security: {read: {lesc: true}}};
  NRF.setServices(services, {uart: false});
  NRF.setAdvertising({}, {name: "K9 Teleop", showName: true, manufacturer: false,
    discoverable: true, connectable: true});
  NRF.wake();
  NRF.on("connect", function () {
    authenticated = false;
    lastTick = getTime();
    counters = {writes: 0, samples: 0, rejected: 0, maxTimerGapMs: 0, maxWriteAgeMs: 0, accepted: 0};
  });
  NRF.on("disconnect", function (reason) {
    authenticated = false;
    var result = counters;
    result.disconnect = reason;
    setTimeout(function () {
      storage.writeJSON("k9writes.diag.json", result);
    }, 400);
  });
  setInterval(function () {
    var now = getTime();
    counters.maxTimerGapMs = Math.max(counters.maxTimerGapMs, Math.round((now - lastTick) * 1000));
    lastTick = now;
  }, 100);
  Bangle.setUI({mode: "custom", btn: function () {
    counters.savedBy = "button";
    storage.writeJSON("k9writes.diag.json", counters);
    load();
  }});
  g.reset().clear().setFont("6x8", 2).setFontAlign(0, 0);
  g.drawString("K9 write test\nButton exits", g.getWidth() / 2, g.getHeight() / 2);
})();
