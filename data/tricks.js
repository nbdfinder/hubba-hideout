// tricks.js — the trick catalog. Pure data, no logic.
//
// Coordinates use the scene system: viewer approaches from +Z looking
// toward -Z; facing the stairs LEFT hubba = -X, RIGHT = +X; y = 0 is the
// lower plaza.
//
// match = the photographer's camera (position/lookAt/fov) plus the photo.
// The photo is NOT locked to the camera: it hangs in world space at the
// spot.
//   photoPos    — [x, y, z] world position of the plane's center
//   photoHeight — world height of the plane in meters (width = h × aspect)
//   photoTilt   — clockwise hang of the photo plane, degrees
//   (legacy, used only when photoPos is absent: planeDist hangs the plane
//   that far ahead of the camera sized to fill its frustum, adjusted by
//   photoNudge [x, y] and photoScale)
//
// TUNING: open ?snap=<id>&tune=1&ghost=1 — move the camera and photo
// live, then paste the readout block over the match here.
// Other dev params: ?nophoto=1 (camera only), ?ghost=1 (55% photo).
// Until a photo file exists at match.photo, a placeholder card renders.

export const TRICKS = [
  {
    id: 'koston-bs-noseblunt',
    trick: 'Backside Noseblunt Slide',
    skater: 'Eric Koston',
    year: 1998,
    hubba: 'left',
    enabled: true,
    // solved from points on the stairs and ledges, along with the model
    match: {
      cameraPos: [-2.11, 0.614, 9.351],
      lookAt: [-2.039, 1.42, 1.393],
      fov: 31.7,
      photoPos: [-2.034, 1.505, 0.556],
      photoHeight: 3.515,
      photoTilt: 1.65,
      photo: 'assets/photos/koston-bs-noseblunt.jpeg',
      aspect: 0.672,
    },
    credit: {
      photographer: 'Dave Swift',
      source: '',
    },
  },
  {
    id: 'shipman-fs-blunt',
    trick: 'Frontside Bluntslide',
    skater: 'Carl Shipman',
    year: 1994,
    hubba: 'left',
    enabled: true,
    // solved from points on the stairs and ledges, along with the model
    match: {
      cameraPos: [-1.332, 0.784, 9.473],
      lookAt: [-2.031, 1.674, 1.554],
      fov: 26.2,
      photoPos: [-2.112, 1.778, 0.638],
      photoHeight: 2.904,
      photoTilt: 0.45,
      photo: 'assets/photos/shipman-fs-blunt.jpeg',
      aspect: 0.758, // 940x1240 magazine cover scan
    },
    credit: {
      photographer: 'Bryce Kanights',
      source: 'Thrasher, January 1994 cover',
    },
  },
  {
    id: 'gall-sw-5-0',
    trick: 'Switch 5-0',
    skater: 'Fred Gall',
    year: 1995,
    hubba: 'right',
    enabled: true,
    // solved from points on the stairs and ledges, along with the model. Fisheye
    // original, so the center lines up and the edges drift
    match: {
      cameraPos: [4.674, 1.88, 2.085],
      lookAt: [-1.199, 2.31, -3.331],
      fov: 92.5,
      photoPos: [2.025, 1.833, -0.299],
      photoHeight: 5.495,
      photoTilt: -7.08,
      photo: 'assets/photos/gall-sw-5-0.jpeg',
      aspect: 0.754, // 750x995 magazine cover scan
    },
    credit: {
      photographer: 'Gabe Morford',
      source: 'Thrasher, February 1995 cover',
    },
  },
  {
    id: 'mcbride-fs-smith',
    trick: 'Frontside Smith Grind',
    skater: 'Lavar McBride',
    year: 1997,
    hubba: 'left',
    enabled: true,
    // solved from points on the stairs and ledges, along with the model
    match: {
      cameraPos: [-0.094, 0.281, 8.256],
      lookAt: [-1.746, 1.458, 0.518],
      fov: 31.0,
      photoPos: [-1.762, 1.474, 0.446],
      photoHeight: 3.13,
      photoTilt: -5.31,
      photo: 'assets/photos/mcbride-fs-smith.jpeg', // note: PNG data inside — browsers don't mind
      aspect: 0.68, // 597x878
    },
    credit: {
      photographer: 'Independent Ad',
      source: 'Independent Trucks ad, 1997',
    },
  },
  {
    id: 'anderson-5050',
    trick: 'Waist-high 50-50',
    skater: 'Brian Anderson',
    year: 1996,
    hubba: 'left', // the flat walkway section, about halfway back
    enabled: true,
    // solved from points on the stairs and ledges, along with the model
    match: {
      cameraPos: [-3.277, 2.421, -0.408],
      lookAt: [-1.74, 1.459, -8.2],
      fov: 48.8,
      photoPos: [-2.006, 1.626, -6.846],
      photoHeight: 4.195,
      photoTilt: -0.42,
      photo: 'assets/photos/anderson-5050.jpeg',
      aspect: 0.667, // 1333x2000
    },
    credit: {
      photographer: 'Theo Hand', // from the print's signature — confirm spelling
      source: '',
    },
  },
  {
    id: 'ramondetta-bs-5050',
    trick: 'Backside 50-50, 180 Over Gap',
    skater: 'Peter Ramondetta',
    year: 2010,
    hubba: 'left', // TBD — confirm from the photo
    enabled: true,
    // solved from points on the stairs and ledges, along with the model
    match: {
      cameraPos: [-17.408, 10.394, -11.989],
      lookAt: [-11.046, 7.74, -7.929],
      fov: 24.8,
      photoPos: [-3.265, 4.503, -2.986],
      photoHeight: 5.473,
      photoTilt: 0.17,
      photo: 'assets/photos/ramondetta-bs-5050.jpeg',
      aspect: 1.484, // 1015x684 landscape
    },
    credit: {
      photographer: 'Gabe Morford',
      source: '',
    },
  },
  {
    id: 'speyer-crooked',
    trick: 'Crooked Grind',
    skater: 'Wade Speyer',
    year: 1991,
    hubba: 'right',
    enabled: true,
    // solved from points on the stairs and ledges, along with the model
    match: {
      cameraPos: [-0.248, 0.649, 12.05],
      lookAt: [1.112, 1.483, 4.211],
      fov: 30.0,
      photoPos: [1.664, 1.813, 1.025],
      photoHeight: 4.225,
      photoTilt: 0.95,
      photo: 'assets/photos/speyer-crooked.jpeg', // note: WebP data inside — browsers don't mind
      aspect: 0.656, // 570x869
    },
    credit: {
      photographer: 'Bryce Kanights', // watermark on the print
      source: '',
    },
  },
  {
    id: 'kalis-sw-bs-tailslide',
    trick: 'Switch Backside Tailslide',
    skater: 'Josh Kalis',
    year: 1999,
    hubba: 'right',
    enabled: true,
    // solved from points on the stairs and ledges, along with the model
    match: {
      cameraPos: [-2.466, 0.998, 5.026],
      lookAt: [2.337, 1.88, -1.311],
      fov: 43.7,
      photoPos: [1.327, 1.708, 0.058],
      photoHeight: 3.533,
      photoTilt: 2.41,
      photo: 'assets/photos/kalis-sw-bs-tailslide.png',
      aspect: 0.807, // 721x894
    },
    credit: {
      photographer: 'Mike Blabac',
      source: '',
    },
  },
  {
    id: 'carroll-fs-feeble',
    trick: 'Frontside Feeble',
    skater: 'Mike Carroll',
    year: 2007,
    hubba: 'right',
    enabled: true,
    // solved from points on the stairs and ledges, along with the model
    match: {
      cameraPos: [-1.009, 0.386, 7.987],
      lookAt: [1.203, 1.269, 0.349],
      fov: 41.4,
      photoPos: [1.223, 1.271, 0.286],
      photoHeight: 4.262,
      photoTilt: -0.93,
      photo: 'assets/photos/carroll-fs-feeble.jpg',
      aspect: 0.817, // 1400x1714
    },
    credit: {
      photographer: 'Jeff Landi',
      source: 'The Skateboard Mag, March 2007 cover',
    },
  },
  {
    id: 'craig-sw-fs-blunt',
    trick: 'Switch Frontside Bluntslide',
    skater: 'Eduardo Craig',
    year: 2007,
    hubba: 'left',
    enabled: true,
    // solved from points on the stairs and ledges, along with the model
    match: {
      cameraPos: [-6.015, 1.32, 4.726],
      lookAt: [-1.585, 1.753, -1.921],
      fov: 51.9,
      photoPos: [-2.672, 1.666, -0.294],
      photoHeight: 4.114,
      photoTilt: -1.92,
      photo: 'assets/photos/craig-sw-fs-blunt.jpg',
      aspect: 0.752, // 1294x1720
    },
    credit: {
      photographer: 'City Ad',
      source: 'City Skateboards ad, April 2007',
    },
  },
  {
    id: 'staba-blunt',
    trick: 'Bluntslide',
    skater: 'Brad Staba',
    // the ad announces him turning pro. That was 1997, per Kristian Svitak:
    // https://www.kristiansvitak.com/cleveland-skateboarding
    year: 1997,
    hubba: 'right',
    enabled: true,
    // solved from points on the stairs and ledges, along with the model. Wide lens,
    // so the center lines up and the edges drift
    match: {
      cameraPos: [0.481, 0.523, 1.084],
      lookAt: [4.722, 3.497, -5.013],
      fov: 92.2,
      photoPos: [1.746, 1.401, -0.606],
      photoHeight: 3.516,
      photoTilt: -5.14,
      photo: 'assets/photos/staba-blunt.jpg',
      aspect: 0.713, // 1027x1440
    },
    credit: {
      photographer: 'Foundation Ad',
      source: 'Foundation Skateboards ad',
    },
  },
];
