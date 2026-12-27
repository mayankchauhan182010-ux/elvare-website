/** Delivery policy. Amounts are in paise (₹1 = 100 paise). */
export const OUTSIDE_MIN = 20000;
export const OUTSIDE_MAX = 30000;
/** PIN codes treated as Rohtak City. The business should confirm this list. */
export const ROHTAK_CITY_PINS = ["124001"];

export function isRohtakCity(city: string, pincode: string) {
  const name = city.trim().toLowerCase().replace(/\s+/g, " ");
  return (name === "rohtak" || name === "rohtak city") && ROHTAK_CITY_PINS.includes(pincode.trim());
}

export function isRohtakName(city: string) {
  return /^rohtak( city)?$/i.test(city.trim());
}

/** A fee the business may enter for an address that is not automatically free. */
export function isAllowedQuote(fee: number, city: string) {
  if (!Number.isInteger(fee)) return false;
  if (fee === 0) return isRohtakName(city);
  return fee >= OUTSIDE_MIN && fee <= OUTSIDE_MAX;
}
