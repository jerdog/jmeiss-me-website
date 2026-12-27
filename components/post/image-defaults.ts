/** Default display width (CSS px) for post images. Override per image with `width`. */
export const DEFAULT_IMAGE_WIDTH = 640;
export const DEFAULT_IMAGE_HEIGHT = 427;
/** `sizes` hint for next/image: matches the default width on wide screens. */
export const IMAGE_SIZES = `(min-width: 768px) ${DEFAULT_IMAGE_WIDTH}px, 100vw`;
