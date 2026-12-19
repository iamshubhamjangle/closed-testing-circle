// Android major versions we let people pick. Bump MAX_ANDROID_VERSION as new releases ship.
export const MIN_ANDROID_VERSION = 5;
export const MAX_ANDROID_VERSION = 17;

export const ANDROID_VERSIONS = Array.from(
  { length: MAX_ANDROID_VERSION - MIN_ANDROID_VERSION + 1 },
  (_, i) => MAX_ANDROID_VERSION - i,
);
