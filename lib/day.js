export function dayLeft(now) {
  const passed = now.getHours() * 60 + now.getMinutes();
  const left = 1440 - passed;
  return { hours: Math.floor(left / 60), minutes: left % 60, fraction: passed / 1440 };
}
