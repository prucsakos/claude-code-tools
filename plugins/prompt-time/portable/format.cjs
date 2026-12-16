module.exports = function promptTime(now) {
  const two = n => String(n).padStart(2, "0");
  const time = [now.getHours(), now.getMinutes(), now.getSeconds()].map(two).join(":");
  return `Prompt time: ${two(now.getDate())} ${time}`;
};
