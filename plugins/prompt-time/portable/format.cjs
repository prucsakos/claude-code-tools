// Use this instant's offset, including daylight saving and fractional hours.
module.exports = function promptTime(now) {
  const offset = -now.getTimezoneOffset();
  const two = n => String(n).padStart(2, "0");
  const local = new Date(now.getTime() + offset * 60_000).toISOString().slice(0, 19);
  const hours = two(Math.floor(Math.abs(offset) / 60));
  const minutes = two(Math.abs(offset) % 60);
  return `Prompt time: ${local}${offset < 0 ? "-" : "+"}${hours}:${minutes}`;
};
