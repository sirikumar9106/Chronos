// How far the home screen zooms into a card: the card ends at 80% of the screen.
// The 3D room starts with its window at the same size, so the two meet without a jump.
export const zoomScale = (cardW, cardH, screenW, screenH) => Math.min(6, 0.8 * Math.min(screenW / cardW, screenH / cardH));
