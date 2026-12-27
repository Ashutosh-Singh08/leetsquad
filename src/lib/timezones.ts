/** UTC first, then every IANA zone the server knows. */
export function listTimezones(): string[] {
  return ["UTC", ...Intl.supportedValuesOf("timeZone").filter((tz) => tz !== "UTC")];
}
