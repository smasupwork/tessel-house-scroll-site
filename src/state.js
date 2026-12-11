// Every number that scrolling can change lives here.
// story.js animates these numbers; the scene files read them and redraw. Nothing else talks to anything else.
export const S = {
  // story progress, each 0..1
  draw: 0,     // the plan drawing itself (plays once on load)
  wire: 0,     // the tower outline rising
  city: 0,     // neighbouring buildings rising out of the plan
  frame: 0,    // core and floor plates stacking up
  skin: 0,     // glass panels flying into place
  explode: 0,  // the three parts of the tower lifting apart
  day: 0,      // blueprint (0) to daylight model (1)
  dusk: 0,     // daylight (0) to dusk (1)

  // camera: an orbit around a point on the tower
  az: 0,       // angle around the tower, radians
  pol: 0.05,   // angle down from straight overhead, radians
  rad: 560,    // distance, metres
  ty: 0,       // height of the point the camera looks at
  shift: 0,    // -1..1, pushes the tower to one side so the text has room
};
