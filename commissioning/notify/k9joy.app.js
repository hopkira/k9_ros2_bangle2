// Isolated bench app. Existing authenticated bonds only.
try {
(function () {
  var svc = "7c900011-8e40-4f90-a6b1-923b72a62ca0";
  var sample = "7c900012-8e40-4f90-a6b1-923b72a62ca0";
  var active = false, sequence = 0, held = false, forward = 0, right = 0;
  function neutral() { held = false; forward = 0; right = 0; }
var fast_joy_img = {
  width : 176, height : 176, bpp : 3,
  buffer : require("heatshrink").decompress(atob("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"))};

var slow_joy_img = {
  width : 176, height : 176, bpp : 3,
  buffer : require("heatshrink").decompress(atob("jlx44C+gUChEgwQCb8AgfQf4CBgeOnHjATbnBhwgdnBieuBBBgKD88BABAASD7IAkAQfRAFgCndL7nAIQyD4wBAGAAKD3IBEAg6D1IBIABEzRcZ4BBLgCDywA6G8AGFhyDxuA5Fg/8A4sBQfE//4IFQfEB///+CD9h5BB/yD9v5BB//AQfcDIAX//CD7j5BD/6D7IAn/8CD5g5BF/iD5n5BF/4LCQesBIA3/+CD3h5BH/yD3v5BH//AQesfIBAABQeoFCHwv8BAKD1AARBF8AJCQegACZApBDQf6D/Qf6D/Qf6D/Qf6D/Qf6D/Qf6D/QZoLFBIaD3ABKD3ABKD/Qf6D/Qf6D/Qf6D/Qf6D/Qf6D/Qf6D/Qf6D/Qf6D/Qf6D/Qf6D/Qf6D/Qb2OQf6DuFhoApTAhuSAFKYEQYeAIO8AQY46yWwqDH8AUFvxBrhyDTKwoAmv/AAwkHQZcf/xBrh/4A4qDFBYsf+CDs/4HFQYoLF/6Dt/65FHwSDHg//QdhBB/iDPn6DBnDUC8eAIM//FIiDE4AJDgIRBAAhZFADhrBAAqzFQYZTHAAqDhII/+BokOQY9/QeP/HAiDHgYVHQdX//CDGuAHDj4VHQdf/BocBQYJ0EChCDr//gBwaDFg4UIQdgsDQYwUJQdgsEQYJHDCZKDs//wX4aDEYpKDsNwiDBuBBMQdgsDgPHQYkAj6D08CDJIJKDsBoaDCxwHDgaDz/ANDhyDBuPABAd/QeQ4EuKDGgEPQeP+XgmOQY8BCQXHBYICBQcMHEwazC+AMDBYRECLIxTEAE6zCVoiDE45ZFKYoAnQYP8A4iDF8ALEQd41F8aDEfYsfQdy5FQZcDQdv4A4qDLgF+QdnAQZfjwANEhxBrFgw7BQYtwHdYALgI7BQZYAzQf6DJxxB3hyDHASiYONwgCUQYgCTwBuSASiD/Qf6D/Qf6D/Qf6D/Qf6D/Qf6D/Qf6D/Qf6D/Qf6D/Qf6D/Qf6D/Qf6D/Qf6DL8CD/g//AAiD7IIqJDQf6D/Qf6D/Qf6D/Qf6D/Qf6D/Qf6D/QZcOQY6ABQesfH4qGFQekDIBP4QesAv5BI4CD1gEPIA/+BYKD1gJBH+ALCQekAn5BGBYSD1gEHIAv8BQSD2gBBFBIaD2gEfIJCD3gZAD4CD7gF/II6D3gEPIAPwBAiD4gJBHQfEAn/8A4qD4gEH8AHFQeWOHIoAHQeQCBIBYmaQbM4IJYjXQbscIBMHQevjwBBIEbKDduPAIAwjbQbgCBIAojdQbgCBIAcHEbpfd8eAIIQgcQcFx4EAEDyDfAQIggQb4ChgOGjFhAXoA="))};



  var fast = false, menu = false;
  var axesForTouch = require("k9teleop").axes;
  function draw() {
    if (menu) return;
    g.reset().clear();
    g.drawImage(fast ? fast_joy_img : slow_joy_img, 0, 0);
    g.setColor(active ? (fast ? "#ff0000" : "#00ff00") : "#666666");
    g.fillCircle(87 + right * 0.65, 87 - forward * 0.65, fast ? 20 : 10);
  }
  var services = {};
  services[svc] = {};
  services[svc][sample] = {value: new Uint8Array(7), maxLen: 7,
    readable: true, notify: true, security: {read: {lesc: true}}};
  NRF.setSecurity({display: true, keyboard: false, lesc: true, mitm: true, bond: true, pair: false, encryptUart: true});
  NRF.setServices(services, {uart: false});
  NRF.setAdvertising({}, {name: "K9 Notify Bench", connectable: true, discoverable: true});
  NRF.wake();
  NRF.on("connect", function () { neutral(); sequence = 0; active = true; draw(); });
  NRF.on("disconnect", function () { active = false; neutral(); draw(); });
  Bangle.on("lock", function (locked) { if (locked) { neutral(); draw(); } });
  function drag(e) {
    if (!e.b || !active || Bangle.isLocked()) { neutral(); draw(); return; }
    var axes = axesForTouch(e.x, e.y, fast);
    forward = axes.forward; right = axes.right; held = true;
    draw();
  }
  function openMenu() {
    neutral(); menu = true;
    E.showMenu({
      "": {title: "K9 Joystick"},
      "< Back": joystickUI,
      "Free movement": {value: fast, onchange: function (v) { fast = v; }},
      "Exit": function () { load(); }
    });
  }
  function joystickUI() {
    E.showMenu(); menu = false;
    Bangle.setUI({mode: "custom", drag: drag, btn: openMenu});
    draw();
  }
  Bangle.setLCDTimeout(0);
  Bangle.setLocked(false);
  joystickUI();
  setInterval(function () {
    if (!active) return;
    var bytes = new Uint8Array(7), view = new DataView(bytes.buffer);
    view.setUint32(0, ++sequence, true);
    bytes[4] = held ? 1 : 0;
    view.setInt8(5, forward); view.setInt8(6, right);
    var update = {};
    update[svc] = {};
    update[svc][sample] = {value: bytes, notify: true};
    NRF.updateServices(update);
  }, 100);
})();
} catch (startupError) {
  require("Storage").write("k9notify.err", String(startupError) + " " + startupError.stack);
}
