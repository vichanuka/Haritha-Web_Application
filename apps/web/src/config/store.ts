// Shop details shown on the storefront (footer, contact links).
export const STORE = {
  name: "Haritha Eco Plants",
  legalName: "Haritha Eco Plants (Pvt) Ltd",
  tagline: "Sustainable greenery, from home gardens to large landscapes.",
  phone: "0713605430",
  /** International form for tel: links (Sri Lanka +94, without the leading 0) */
  phoneIntl: "+94713605430",
  email: "contact@haritha.com",
  location: "Moratuwa, Sri Lanka",
  /** Social profile URLs; leave empty to hide an icon */
  social: { facebook: "", twitter: "", linkedin: "" },
  /**
   * Credits required by the licences of photos used in the shop. Each is shown
   * under the photo on the plant page of plants whose image is listed.
   */
  photoCredits: [
    {
      images: ["seed-plant_5.png", "seed-plant_27.png"],
      author: "Steffen Bauer (SaatPilot)",
      source:
        "https://commons.wikimedia.org/wiki/File:Centella_asiatica_(gotu_kola),_creeping_gotu_kola_with_rounded_leaves_spreading_over_the_soil_(SaatPilot).jpg",
      license: "CC BY 4.0",
      licenseUrl: "https://creativecommons.org/licenses/by/4.0/",
    },
  ],
} as const;
