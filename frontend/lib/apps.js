export const APPS = ['photos', 'videos', 'posts', 'forum', 'game'];

// Random, but an app comes back only after two different apps have been shown.
export function nextApp(recent, random = Math.random) {
  const choices = APPS.filter((app) => !recent.slice(-2).includes(app));
  return choices[Math.floor(random() * choices.length)];
}
