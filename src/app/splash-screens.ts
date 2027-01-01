/**
 * iOS only shows a splash image that matches the screen exactly, so each screen
 * size needs its own. Sizes are in points, in portrait. After a change here, run
 * `pnpm app-images`.
 */
const screens = [
  { width: 320, height: 568, scale: 2 }, // iPhone SE (1st generation)
  { width: 375, height: 667, scale: 2 }, // iPhone 6 to 8, SE (2nd and 3rd generation)
  { width: 414, height: 736, scale: 3 }, // iPhone 6 Plus to 8 Plus
  { width: 375, height: 812, scale: 3 }, // iPhone X, XS, 11 Pro, 12 mini, 13 mini
  { width: 414, height: 896, scale: 2 }, // iPhone XR, 11
  { width: 414, height: 896, scale: 3 }, // iPhone XS Max, 11 Pro Max
  { width: 390, height: 844, scale: 3 }, // iPhone 12 to 14, 16e, 17e
  { width: 428, height: 926, scale: 3 }, // iPhone 12 Pro Max, 13 Pro Max, 14 Plus
  { width: 393, height: 852, scale: 3 }, // iPhone 14 Pro, 15, 16
  { width: 430, height: 932, scale: 3 }, // iPhone 14 Pro Max, 15 Plus, 16 Plus
  { width: 402, height: 874, scale: 3 }, // iPhone 16 Pro, 17, 17 Pro, 18 Pro
  { width: 420, height: 912, scale: 3 }, // iPhone Air
  { width: 440, height: 956, scale: 3 }, // iPhone 16, 17 and 18 Pro Max
  { width: 466, height: 678, scale: 3 }, // iPhone Duo, closed
  { width: 669, height: 951, scale: 3 }, // iPhone Duo, open
  { width: 744, height: 1133, scale: 2 }, // iPad mini (6th generation and later)
  { width: 768, height: 1024, scale: 2 }, // iPad 9.7-inch, older iPad mini
  { width: 810, height: 1080, scale: 2 }, // iPad 10.2-inch
  { width: 820, height: 1180, scale: 2 }, // iPad 10.9-inch, iPad Air 11-inch
  { width: 834, height: 1112, scale: 2 }, // iPad Pro 10.5-inch
  { width: 834, height: 1194, scale: 2 }, // iPad Pro 11-inch, up to M2
  { width: 834, height: 1210, scale: 2 }, // iPad Pro 11-inch, M4 and later
  { width: 1024, height: 1366, scale: 2 }, // iPad Pro 12.9-inch, iPad Air 13-inch
  { width: 1032, height: 1376, scale: 2 }, // iPad Pro 13-inch, M4 and later
];

export const splashScreens = screens.flatMap(({ width, height, scale }) =>
  (["portrait", "landscape"] as const).map((orientation) => {
    const [pixelWidth, pixelHeight] = (
      orientation === "portrait" ? [width, height] : [height, width]
    ).map((points) => points * scale);
    return {
      pixelWidth,
      pixelHeight,
      url: `/splash/${pixelWidth}x${pixelHeight}.png`,
      // iOS reports device-width and device-height in portrait, however it is held.
      media: `(device-width: ${width}px) and (device-height: ${height}px) and (-webkit-device-pixel-ratio: ${scale}) and (orientation: ${orientation})`,
    };
  }),
);
