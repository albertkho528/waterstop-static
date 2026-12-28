// Store data — edit here, every language follows.
// Localized opening hours are in each language’s contact.hoursValue.
export const STORE = {
  name: "Toko Waterstop",
  company: "PT JMA",
  wa: "6285837512484", // international format, no + or spaces
  phoneDisplay: "+62 858-3751-2484",
  address:
    "Ruko Accelence Blk. A No. 12, Teluk Tering, Batam Centre, Batam 29432",
  street: "Ruko Accelence Blk. A No. 12, Teluk Tering",
  locality: "Batam",
  region: "Kepulauan Riau",
  postalCode: "29432",
  maps:
    "https://www.google.com/maps/place/TOKO+WATERSTOP+PT+JMA/@1.1355434,104.0450874,17z/data=!3m1!4b1!4m6!3m5!1s0x31d98992b4ed358f:0xa11e1319b8043461!8m2!3d1.1355434!4d104.0450874!16s%2Fg%2F11flc4q6s4",
  facebook: "https://www.facebook.com/jma.batam",
  instagram: "", // fill in the full URL if available
  tiktok: "",
};

export function waLink(text?: string): string {
  if (!STORE.wa) return "#kontak";
  return (
    "https://wa.me/" +
    STORE.wa +
    (text ? "?text=" + encodeURIComponent(text) : "")
  );
}

/** Attributes for the WhatsApp link: open in a new tab when a number is set. */
export const waExt = () =>
  STORE.wa ? { target: "_blank", rel: "noopener" } : {};
