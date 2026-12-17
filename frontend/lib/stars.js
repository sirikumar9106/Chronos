// Real constellations. Each star is [right ascension in hours, declination in degrees, magnitude, colour].
const BLUE = '#c3d6ff', WHITE = '#f6f4ff', GOLD = '#ffd9a0', RED = '#ff9d78';

const CHARTS = {
  dipper: { // Ursa Major: Dubhe, Merak, Phecda, Megrez, Alioth, Mizar, Alkaid
    stars: [[11.062, 61.75, 1.8, GOLD], [11.031, 56.38, 2.4, WHITE], [11.897, 53.69, 2.4, WHITE], [12.257, 57.03, 3.3, WHITE], [12.9, 55.96, 1.8, WHITE], [13.399, 54.93, 2.2, WHITE], [13.792, 49.31, 1.9, BLUE]],
    lines: [[6, 5], [5, 4], [4, 3], [3, 2], [2, 1], [1, 0], [0, 3]],
  },
  orion: { // Betelgeuse, Bellatrix, Alnitak, Alnilam, Mintaka, Saiph, Rigel, Meissa
    stars: [[5.919, 7.41, 0.5, RED], [5.419, 6.35, 1.6, BLUE], [5.679, -1.94, 1.8, BLUE], [5.604, -1.2, 1.7, BLUE], [5.533, -0.3, 2.2, BLUE], [5.796, -9.67, 2.1, BLUE], [5.242, -8.2, 0.1, BLUE], [5.586, 9.93, 3.4, BLUE]],
    lines: [[7, 0], [7, 1], [0, 2], [1, 4], [2, 3], [3, 4], [2, 5], [4, 6], [5, 6]],
  },
  scorpius: { // Acrab, Dschubba, Pi, Sigma, Antares, Tau, Epsilon, Mu, Zeta, Eta, Sargas, Iota, Kappa, Shaula
    stars: [[16.091, -19.81, 2.6, BLUE], [16.006, -22.62, 2.3, BLUE], [15.981, -26.11, 2.9, BLUE], [16.353, -25.59, 2.9, BLUE], [16.49, -26.43, 1, RED], [16.598, -28.22, 2.8, BLUE], [16.836, -34.29, 2.3, GOLD], [16.864, -38.05, 3, BLUE], [16.91, -42.36, 3.6, GOLD], [17.203, -43.24, 3.3, WHITE], [17.622, -43, 1.9, WHITE], [17.793, -40.13, 3, WHITE], [17.708, -39.03, 2.4, BLUE], [17.56, -37.1, 1.6, BLUE]],
    lines: [[0, 1], [1, 2], [1, 3], [3, 4], [4, 5], [5, 6], [6, 7], [7, 8], [8, 9], [9, 10], [10, 11], [11, 12], [12, 13]],
  },
  sagittarius: { // the teapot: Alnasl, Kaus Media, Kaus Australis, Kaus Borealis, Phi, Nunki, Tau, Ascella
    stars: [[18.097, -30.42, 3, GOLD], [18.35, -29.83, 2.7, GOLD], [18.403, -34.38, 1.8, WHITE], [18.466, -25.42, 2.8, GOLD], [18.761, -26.99, 3.2, BLUE], [18.921, -26.3, 2.1, BLUE], [19.116, -27.67, 3.3, GOLD], [19.044, -29.88, 2.6, WHITE]],
    lines: [[0, 1], [0, 2], [1, 2], [1, 3], [3, 4], [1, 4], [4, 5], [5, 6], [6, 7], [4, 7], [7, 2]],
  },
};

// Flattens a patch of sky the way a camera does, north up and east to the left, and fits it into a 100 by 100 square.
const chart = ({ stars, lines }) => {
  const rad = Math.PI / 180;
  const middle = (k) => (Math.min(...stars.map((s) => s[k])) + Math.max(...stars.map((s) => s[k]))) / 2;
  const [ra0, dec0] = [middle(0) * 15 * rad, middle(1) * rad];
  const flat = stars.map(([hours, degrees]) => {
    const [ra, dec] = [hours * 15 * rad - ra0, degrees * rad];
    const depth = Math.sin(dec0) * Math.sin(dec) + Math.cos(dec0) * Math.cos(dec) * Math.cos(ra);
    return [(-Math.cos(dec) * Math.sin(ra)) / depth, -(Math.cos(dec0) * Math.sin(dec) - Math.sin(dec0) * Math.cos(dec) * Math.cos(ra)) / depth];
  });
  const [x0, x1, y0, y1] = [0, 1].flatMap((k) => [Math.min(...flat.map((p) => p[k])), Math.max(...flat.map((p) => p[k]))]);
  const size = Math.max(x1 - x0, y1 - y0);
  return {
    stars: flat.map(([x, y], i) => ({
      x: +(50 + ((x - (x0 + x1) / 2) / size) * 100).toFixed(2),
      y: +(50 + ((y - (y0 + y1) / 2) / size) * 100).toFixed(2),
      r: +Math.max(0.75, 2.5 - 0.5 * stars[i][2]).toFixed(2), // brighter stars are drawn larger
      color: stars[i][3],
    })),
    lines,
  };
};

export const CONSTELLATIONS = Object.entries(CHARTS).map(([name, c]) => ({ name, ...chart(c) }));
