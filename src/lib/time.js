// Clock time in Bangladesh, e.g. "4:15 PM". Empty when there is no time.
export function timeDhaka(value) {
  if (!value) return "";
  return new Date(value).toLocaleTimeString("en-US", { timeZone: "Asia/Dhaka", hour: "numeric", minute: "2-digit" });
}
