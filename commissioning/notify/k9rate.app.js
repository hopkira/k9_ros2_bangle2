// Isolated bench app. Existing authenticated bonds only.
try {
(function () {
  var svc = "7c900011-8e40-4f90-a6b1-923b72a62ca0";
  var sample = "7c900012-8e40-4f90-a6b1-923b72a62ca0";
  var sampleTimer;
  var active = false, sequence = 0, held = false, forward = 0, right = 0;
  function neutral() { held = false; forward = 0; right = 0; }
  var services = {};
  services[svc] = {};
  services[svc][sample] = {value: new Uint8Array(7), maxLen: 7,
    readable: true, notify: true, security: {read: {lesc: true}}};
  NRF.setSecurity({display: true, keyboard: false, lesc: true, mitm: true, bond: true, pair: false, encryptUart: true});
  NRF.setServices(services, {uart: false});
  NRF.setAdvertising({}, {name: "K9 Notify Bench", connectable: true, discoverable: true});
  NRF.wake();
  NRF.on("connect", function () { neutral(); sequence = 0; changeInterval(sampleTimer, 500); active = true; });
  NRF.on("disconnect", function () { active = false; neutral(); });
  Bangle.on("lock", function (locked) { if (locked) neutral(); });
  Bangle.setUI({mode: "custom", btn: function () { load(); }, drag: function (e) {
    if (!active || !e.b || Bangle.isLocked()) { neutral(); return; }
    var axes = require("k9teleop").axes(e.x, e.y, false);
    held = true; forward = axes.forward; right = axes.right;
  }});
  Bangle.setLocked(false);
  E.showMessage("Drag to sample\nButton to exit", "K9 Notify Bench");
  sampleTimer = setInterval(function () {
    if (!active) return;
    var bytes = new Uint8Array(7), view = new DataView(bytes.buffer);
    view.setUint32(0, ++sequence, true);
    bytes[4] = held ? 1 : 0;
    view.setInt8(5, forward); view.setInt8(6, right);
    var update = {};
    update[svc] = {};
    update[svc][sample] = {value: bytes, notify: true};
    NRF.updateServices(update);
    if (sequence === 110) changeInterval(sampleTimer, 200);
    if (sequence === 220) changeInterval(sampleTimer, 100);
  }, 500);
})();
} catch (startupError) {
  require("Storage").write("k9notify.err", String(startupError) + " " + startupError.stack);
}
