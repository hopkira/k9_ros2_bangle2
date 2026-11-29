(function () {
  var service = "7c900031-8e40-4f90-a6b1-923b72a62ca0";
  var state = "7c900032-8e40-4f90-a6b1-923b72a62ca0";
  var action = "7c900033-8e40-4f90-a6b1-923b72a62ca0";
  var offer, confirmOff = false, label = "Connecting...";
  var cx = 88, cy = 86, radius = 48;
  function draw() {
    g.reset().clear().setFontAlign(0,0).setFont("6x8",2);
    g.drawString("K9 Controller", cx, 15);
    var color = !offer ? "#808080" : offer[0] === 1 ? "#ff0000" : "#00ff00";
    g.setColor(color).fillCircle(cx, cy, radius);
    // Open ring and vertical stroke of the standard power symbol.
    g.setColor("#000000").fillCircle(cx, cy + 3, 29);
    g.setColor(color).fillCircle(cx, cy + 3, 21);
    g.fillRect(cx - 13, cy - 30, cx + 13, cy - 14);
    g.setColor("#000000").fillRect(cx - 4, cy - 32, cx + 4, cy - 2);
    g.setColor(g.theme.fg).drawString(label, cx, 153);
  }
  function clear(message) {
    offer = undefined;
    confirmOff = false;
    label = message;
    draw();
  }
  function update(event) {
    var data = new Uint8Array(event.data), mode = data[0];
    if (mode !== 1 && mode !== 2) {
      clear(mode === 3 ? "Working..." : mode === 4 ? "Shutting down" : "Check K9 logs");
      return;
    }
    if (!offer || offer[0] !== mode) confirmOff = false;
    offer = data;
    label = mode === 1 ? "Tap to start" : confirmOff ? "Tap to confirm" : "Tap for OFF";
    draw();
  }
  var services = {};
  services[service] = {};
  services[service][state] = {value:new Uint8Array(5), maxLen:5, writable:true,
    security:{write:{lesc:true, mitm:true}}, onWrite:update};
  services[service][action] = {value:new Uint8Array(5), maxLen:5, readable:true,
    security:{read:{lesc:true, mitm:true}}};
  NRF.setSecurity({display:true, keyboard:false, lesc:true, mitm:true, bond:true, pair:false, encryptUart:true});
  NRF.setServices(services,{uart:false});
  NRF.setAdvertising({}, {name:"K9 Controller",connectable:true,discoverable:true});
  NRF.wake();
  NRF.on("disconnect",function(){clear("Connecting...");});
  Bangle.setUI({mode:"custom",btn:function(){load();},touch:function(zone, point){
    if (!offer || Bangle.isLocked()) return;
    if (!point || Math.pow(point.x-cx, 2) + Math.pow(point.y-cy, 2) > radius*radius) return;
    if (offer[0] === 2 && !confirmOff) {
      confirmOff = true;
      label = "Tap to confirm";
      draw();
      return;
    }
    var change = {};
    change[service] = {};
    change[service][action] = {value:offer};
    NRF.updateServices(change);
    clear("Requested...");
  }});
  draw();
})();
