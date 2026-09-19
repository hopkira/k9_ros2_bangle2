// Bangle 2 Joystick

// Screen is xy with top left being 0,24 and bottom right being 175,175
// Quadrants are:
// TL: 0,24,87,75
// TR: 88,24,175,75
// BL: 0,100,87,175
// BR: 88,100,175,175

// ASLEEP/AWAKE
// FOLLOW/SIT
// CHESS
// JOYSTICK

// Bangle.on('tap', function(data) { ... });
// data is {dir, double, x, y, z}

var fast_joy_img = {
  width : 176, height : 176, bpp : 3,
  buffer : require("heatshrink").decompress(atob("jlx44C+geOnHjATWAMgQgcAQJfc4CoGQeztNhyDxIBsAgKDvH5wADVq5ZVuBBSQy5ZUH6YADQdHAIK6DnwBAXAASDlIDUAg6DjIDYABF6JTQ4BBdgCDgwC2P8AQOhyDffCH8CB0BQbxxPgP//6VPgCDdFp5BC+ATPQbgsPgF/IIP+CZ62OKBlwIKf/4AUPQbTyQj5AC//4K6CDZFJ8HIAYABIKEHQa/gIK38ISCDXE58BIApBSQawnQII//+AZPXJZNK4AnPv5BYgCDUwAmQIJH/LiEOQadwEp8fIBH//DgQQaXgQSBAJAAIcQQaYkQCgQ+GBAIcQg6DREaCGJTyIACQaIlTg7CWUIyDNEqiDbXhBKH4CDvgCD/AAMOQZtwKxiDWg/8WBcBQZuAEQl/GIq2JQZweG/wNFQZoTFIIxiEQaUAj5CGQaRlGIJ6DPgZBLQbXwIBCDPMRsHQZYgMIJKDPgEPUhiDLIKyDdgCDRcxqDTIJo7FI4gyHEBplIBxEfMRqDKEAyDHWxQANIJyDZIK8HMI4vHQbP8IM0OQY9wEQ6DHIKsBIA6DRwCDP//wIMsAQY4jIQY5BVDpBBIgKDG8AiHQZP+IMqD/AAUHQbBBUh5BRgCDQ4EfEIn8ICb1BH4wjBQbXAQwpBVgE/Dgn4EwSDOERNwdgxAVOILCGVQKDOEJEDfwTsEIK0ADYf+EYSDcdgYgJAB0fDgRlCgIgJQZzsHILEDIIWACJqDDF5zsBMoQAXv///gQNQYjsQILUP//gSpyDSKwJAZgEB/4RPQaYAcnAPOQagAtQeAAQhyDBuBB9QYWAQf6D/Qf6D/AAcBQf4ABQf6D/QYoKIRlgsIQZUD+BBrhyDSj5Bsh/AQZATI/5Bt/CDQg5Bu/6DQn5Bv8CDOgP/IN/8Xg6MHIIP+nHjx04C45Bh/+AQZt/CIIAEIMJrCAAqzGQY5BpgE/FQ3+QZkfLA6Dq//AQZZBqQZH//APFQYkHK5CDr/6DKINaDJ//gQZBWKQdgsEQYhBsQZX/wCD///wQY5WKQexHBQeosEQYsAQevgB4iDEgEfQegPEQY0DQef4Bwk4QYsAv6Dy4CDLgEPCw+AQdH+BwqDHLIXx48cuICBYsMHEwazC+AOGLJIRGAEqzCVoyDHJQJBv/i8G44TIIN/gBIyDIgEfINwIGQZUDINv4BI6DJgFwINnAQZEDwAUHhxBrFhKDKAGqDLAGyDBf1iD/ACcOQf6D/Qf4AEuKDBxyD/Qf6D/QYlx4ATOjiD/gH/wAwanAPOHwKDRg//+BAZgP/WB6DDKx0///+ILMP//gQcBlBAAKVOABV///8QbkDwBlDAAP4IC8DDgQjCQZ/HBxPwMoYACIK8fDYQjCgKkJQZ/+MogABdhwAIDYYjBMoJBJ8aDNDQRlDAALsOAA8HDgg+BIJMHQYpxIQAP4EYjsPAA8/DYn4MoKDPjiDJIAzsDACMBDgxBKQaIAHdgQARh4eIIJE4QbCnKABIdRgI7BQYnjeo6DeL6SDHuAjQ+BBTgKDrCI5BVUJEOQbH8ICYABg6DPHYSDFxyDP8BBdQaNxKY6DHICoABj6Dn/BBeQY47EQYvHQZpiHWw5CJEBo7FI4qDM+AxJCAvgB5EPQZg4CQapBJQaBBFQY0HQZZlFQYxiHQaRiFQacccyaDSEBiDZ//4Qa8fUhg4DQZNwMRZ0IQZ5BGQYsBHAiDH8eAKxR0KQZpQF/AjBBokOQaYAPQZ0HDhg4FQZBWFACCDNABg4HQY9xbQiDeABg4HQZE4Qf4CBQd0HQaJoUQbQ1FQZccEaEfH4qGUgI1HQZXjwBBa/BeQGo6DLuAlQv5BI4AaPGpCDLxxBQh5AH/waQhyDTuJoQgJBH+AZPGpSDLnBpQn5BGwAYPGpZNLIKEHIAv8C6CDX8BCQIIoWQGRKDOjlwFR8fIKkBGRSDN8bvRIAfACp8OQbNxFiF/IKYyMQZoCBFh8PIAPwTCAyNQZvHeSBBRg4yOKB3gIR8//gRPF5iDRjlwOJ5TPF5yDQAQJyPABwvQQaACBILovRKaK2PABosOQakcuA/ZgIsQQaYCBIDAsTQaYCBIC0HFihWU8eAIKgpTQawCB4A/RFKyDWAQPgIKAmUQbKGPEzKDYQxojYQbgCnQbQCmA="))};

var slow_joy_img = {
  width : 176, height : 176, bpp : 3,
  buffer : require("heatshrink").decompress(atob("jlx44C+gUChEgwQCb8AgfQf4CBgeOnHjATbnBhwgdnBieuBBBgKD88BABAASD7IAkAQfRAFgCndL7nAIQyD4wBAGAAKD3IBEAg6D1IBIABEzRcZ4BBLgCDywA6G8AGFhyDxuA5Fg/8A4sBQfE//4IFQfEB///+CD9h5BB/yD9v5BB//AQfcDIAX//CD7j5BD/6D7IAn/8CD5g5BF/iD5n5BF/4LCQesBIA3/+CD3h5BH/yD3v5BH//AQesfIBAABQeoFCHwv8BAKD1AARBF8AJCQegACZApBDQf6D/Qf6D/Qf6D/Qf6D/Qf6D/Qf6D/QZoLFBIaD3ABKD3ABKD/Qf6D/Qf6D/Qf6D/Qf6D/Qf6D/Qf6D/Qf6D/Qf6D/Qf6D/Qf6D/Qf6D/Qb2OQf6DuFhoApTAhuSAFKYEQYeAIO8AQY46yWwqDH8AUFvxBrhyDTKwoAmv/AAwkHQZcf/xBrh/4A4qDFBYsf+CDs/4HFQYoLF/6Dt/65FHwSDHg//QdhBB/iDPn6DBnDUC8eAIM//FIiDE4AJDgIRBAAhZFADhrBAAqzFQYZTHAAqDhII/+BokOQY9/QeP/HAiDHgYVHQdX//CDGuAHDj4VHQdf/BocBQYJ0EChCDr//gBwaDFg4UIQdgsDQYwUJQdgsEQYJHDCZKDs//wX4aDEYpKDsNwiDBuBBMQdgsDgPHQYkAj6D08CDJIJKDsBoaDCxwHDgaDz/ANDhyDBuPABAd/QeQ4EuKDGgEPQeP+XgmOQY8BCQXHBYICBQcMHEwazC+AMDBYRECLIxTEAE6zCVoiDE45ZFKYoAnQYP8A4iDF8ALEQd41F8aDEfYsfQdy5FQZcDQdv4A4qDLgF+QdnAQZfjwANEhxBrFgw7BQYtwHdYALgI7BQZYAzQf6DJxxB3hyDHASiYONwgCUQYgCTwBuSASiD/Qf6D/Qf6D/Qf6D/Qf6D/Qf6D/Qf6D/Qf6D/Qf6D/Qf6D/Qf6D/Qf6D/Qf6DL8CD/g//AAiD7IIqJDQf6D/Qf6D/Qf6D/Qf6D/Qf6D/Qf6D/QZcOQY6ABQesfH4qGFQekDIBP4QesAv5BI4CD1gEPIA/+BYKD1gJBH+ALCQekAn5BGBYSD1gEHIAv8BQSD2gBBFBIaD2gEfIJCD3gZAD4CD7gF/II6D3gEPIAPwBAiD4gJBHQfEAn/8A4qD4gEH8AHFQeWOHIoAHQeQCBIBYmaQbM4IJYjXQbscIBMHQevjwBBIEbKDduPAIAwjbQbgCBIAojdQbgCBIAcHEbpfd8eAIIQgcQcFx4EAEDyDfAQIggQb4ChgOGjFhAXoA="))};

const iconCache = {};

/*
CONFIGURATION AREA - ICON DEFINITIONS
Retrieve 30px PNG icons from:
https://icons8.com/icon/set/speak/ios-glyphs
Create icons using:
https://www.espruino.com/Image+Converter
Use compression: true
Transparency:  true
Diffusion: flat
Colours: 16bit RGB
Ouput as: Image Object
Add an additional element to the icons array
with a unique name and the data from the Image Object
*/
const icons = [
{
  name: "walk",
  data: "gEBAP4B/ALyh7b/YALHfY9tACY55HfYdNHto7pHpIbXbL5fXAD6VlHuYAjHf47/Hf47tHK47LDa45zHc4NHHeILJHeonTO9o9rHf47/eOoB/ANg="
},
{
  name: "sit",
  data: "gEBAP4B/AP4BacO4ANHPI/rACp1/Hf49rGtI5/He7n3ACY55HcYAZHf45/Hf45rHe4XHGbI7/Va47zZZrpbHfbtXD5Y/vHcYB/AP4BmA"
},
{
  name: "joystick",
  data: "gEBAP4B/AP4BMavIALHPI9vHf47/eP45vHpY5xHo451Hf47/FuYAHHNItHABa33AP6xpAD455HqY7/Hf47/Hd49pHKIB/AP4B/AMwA=="
},
{
  name: "pawn",
  data: "gEBAP4B/AP4B/AP4BEAA455HuY7/Hf47xAB47/PuI1xPZY7/Hf47/G9Y/zHfIATHPI9nHfYB/AOYAfHf4B/AP4B/APA="
},
{
  name: "sleep",
  data: "gEBAP4B/AP4B2ACY7/Quq95HP45/HP4APOdY7fACZfnHcaZZAL45/HP45/E7YAHCaZFZHfbh/HP45/HOoAHHf4B/AP4B/AP4BIA="
},
{
  name: "awake",
  data: "gEBAP4B/AKyb7HfIAFHPI77Ov451Hf453Hf453HdoAbHf45/Hf5HrHNY7NHNo7/HO47/HO47HHPJ1/Heo51HfoB/ALg="
}
];

function draw_joystick(){
g.fillCircle(joystick.x,joystick.y,radius);
}

function display_background(speed) {
  if (speed) {
    g.drawImage(fast_joy_img, 0, 0);
    g.setColor(1,0,0);
    radius = 20;
  } else {
    g.drawImage(slow_joy_img, 0, 0);
    g.setColor(0,1,0);
    radius = 10;
  }
  draw_joystick();
}

let status_chess = false;
let slowScreen = "";
// centre joystick
let joystick = {"x":87,"y":87};
let radius = 10;
let last_click = Date.now();
let speed = 0;
let msgNum = 0;

var chessBtn = {
primary_colour: (1,0,0),
primary_text: 'Off',
primary_icon: 'pawn',
toggle: true,
secondary_colour: (0,1,0),
secondary_text: 'On',
secondary_icon : 'pawn',
value: status_chess
};

// Detect a double click and change context
Bangle.on('touch', function(side,location){ 
let now = Date.now();
//console.log(location.x,location.y,now-last_click);
if (now - last_click < 500) {
    // console.log("Double click");
    speed = 1 - speed;
    joystick.x = 87;
    joystick.y = 87;
    display_background(speed);
}
last_click = now;
});

/* transmit message
where
s = first character of state,
o = first three character of object name
v = value of state.object
*/
/* transmit message */
function transmit(x, y, speed) {
  msgNum++;
  if (msgNum >= 100) msgNum = 1;

  const msg = {
    m: msgNum,
    x: x,
    y: y,
    s: speed
  };
  //console.log(msg); // uncomment for debugging if needed

  NRF.setAdvertising({}, {
    showName: false,
    manufacturer: 0x0590,
    manufacturerData: E.toJS(msg)
  });
}


// Send 10 times per second
setInterval(() => {
  let joy_speed = ((87 - joystick.y) * 1.5) | 0;
  let joy_steer = ((joystick.x - 87) * 1.5) | 0;
  transmit(joy_speed, joy_steer, speed);
}, 100);


// Detect a drag action by the user
Bangle.on('drag', function (data) {
  // If drag has ended (finger lifted)
  if (!data.b) {
    joystick.x = 87;
    joystick.y = 87;

    display_background(speed);
    return;
  }

  // Otherwise, finger is down: update joystick position
  if (speed) {
    // High speed mode: free movement in circle
    joystick.x = data.x;
    joystick.y = data.y;

    // Clip to radius 65 around center
    let dx = joystick.x - 87;
    let dy = joystick.y - 87;
    let d2 = dx*dx + dy*dy;
    let maxR = 65;
    let maxR2 = maxR * maxR;

    if (d2 > maxR2) {
      let d = Math.sqrt(d2);
      let scale = maxR / d;
      joystick.x = 87 + dx * scale;
      joystick.y = 87 + dy * scale;
}

  } else {
    // Slow mode: snap to nearest axis
    if (Math.abs(data.x - 87) > Math.abs(data.y - 87)) {
      joystick.x = data.x;
      if (joystick.x < 23) joystick.x = 23;
      if (joystick.x > 152) joystick.x = 152;
      joystick.y = 87;
    } else {
      joystick.y = data.y;
      if (joystick.y < 23) joystick.y = 23;
      if (joystick.y > 152) joystick.y = 152;
      joystick.x = 87;
    }
  }

  display_background(speed);

});



/* finds icon data by name in the icon array and returns an image object*/
const drawIcon = (name) => {
  if (iconCache[name]) return iconCache[name];

  for (var icon of icons) {
    if (icon.name == name) {
      const image = {
        width : 30, height : 30, bpp : 16,
        transparent : 1,
        buffer: require("heatshrink").decompress(atob(icon.data))
      };
      iconCache[name] = image;
      return image;
    }
  }
};

/* base state definition
Each of the screens correspond to a state;
this class provides a constuctor for each
of the states
*/
class State {
constructor(params) {
  this.state = params.state;
  this.events = params.events;
  this.screen = params.screen;
}
}

const Home = new State({
state: "jsl",
screen: slowScreen,
events: function(event) {
  if ((event.object == "top") && (event.status == "end")) {
    return Chess;
    }
  transmit(this.state, event.object, event.status);
  return this;
  }
});

display_background(speed);