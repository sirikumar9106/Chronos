// How far the home screen zooms to fit a card to the screen (the card ends at 80% of it).
export const zoomScale = (cardW, cardH, screenW, screenH) => Math.min(6, 0.8 * Math.min(screenW / cardW, screenH / cardH));
