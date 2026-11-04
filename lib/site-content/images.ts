/**
 * Every photo the public pages draw from the code, named so it can be replaced
 * in Company › Website › Photos. `src` is what shows until someone does.
 * Client-safe. Photos that belong to a record (a product, a post, a doctor) are
 * edited on that record, not here.
 */
export type SiteImage = { group: string; label: string; src: string };

const SMILING_TEAM = "/smiling-medical-team-portrait.jpeg";
const OPERATING_ROOM = "/modern-operating-room-equipment.jpeg";
const NURSE_REASSURING = "/nurse-holding-patient-hand-reassurance.jpeg";
const LAB_TECHNICIAN = "/lab-technician-using-analyzer-machine.jpeg";
const NURSE_HOME_CARE = "/nurse-comforting-elderly-woman-home-care.jpeg";
const CPR_MANIKIN = "/cpr-training-manikin-with-aed.jpeg";
const CHERRY_ROAD = "/cherry-blossom-tree-lined-road.jpeg";
const TEAM_CHEERING = "/diverse-medical-team-cheering.jpeg";
const SURGEON_SCREEN = "/surgeon-viewing-medical-imaging-screen.jpeg";
const CT_WITH_PATIENT = "/doctor-by-ct-scanner-with-patient.jpeg";
const SURGEONS_CLOSEUP = "/surgeons-operating-closeup-with-instruments.jpeg";

export const SITE_IMAGES = {
  // ── Brand ──────────────────────────────────────────────────────────────
  "brand.wordmark": {
    group: "Brand",
    label: "Logo in the header and footer",
    src: "/spibermed-wordmark.png",
  },
  "brand.logo": {
    group: "Brand",
    label: "Square logo for search engines",
    src: "/spibermed-logo.png",
  },
  "brand.og": {
    group: "Brand",
    label: "Picture shown when a page is shared",
    src: "/og.png",
  },

  // ── Home ───────────────────────────────────────────────────────────────
  "home.hero.medtrade": {
    group: "Home page",
    label: "Hero tile: Medtrade",
    src: OPERATING_ROOM,
  },
  "home.hero.kart": {
    group: "Home page",
    label: "Hero tile: Spiber Kart",
    src: "/icu-patient-blood-pressure-monitor.jpeg",
  },
  "home.hero.digihealth": {
    group: "Home page",
    label: "Hero tile: Digihealth",
    src: "/bento-software.png",
  },
  "home.hero.academy": {
    group: "Home page",
    label: "Hero tile: MedAcademy",
    src: CPR_MANIKIN,
  },
  "home.hero.tourism": {
    group: "Home page",
    label: "Hero tile: Tourism",
    src: CHERRY_ROAD,
  },
  "home.hero.health": {
    group: "Home page",
    label: "Hero tile: Health Corner",
    src: NURSE_HOME_CARE,
  },
  "home.pillars.1": {
    group: "Home page",
    label: "Pillar card 1",
    src: SMILING_TEAM,
  },
  "home.pillars.2": {
    group: "Home page",
    label: "Pillar card 2",
    src: OPERATING_ROOM,
  },
  "home.pillars.3": {
    group: "Home page",
    label: "Pillar card 3",
    src: NURSE_REASSURING,
  },
  "home.pillars.4": {
    group: "Home page",
    label: "Pillar card 4",
    src: LAB_TECHNICIAN,
  },
  "home.testimonials.1": {
    group: "Home page",
    label: "Built-in testimonial portrait 1",
    src: "/moazzem-testimonial.jpg",
  },
  "home.testimonials.2": {
    group: "Home page",
    label: "Built-in testimonial portrait 2",
    src: "/ahuja-testimonial.png",
  },

  // ── About ──────────────────────────────────────────────────────────────
  "about.hero": {
    group: "About",
    label: "Page header",
    src: "/doctor-intern.png",
  },
  "about.reception": {
    group: "About",
    label: "Reception photo",
    src: "/reception.png",
  },
  "about.passion.1": {
    group: "About",
    label: "Passion card 1",
    src: "/empty-hospital-ward-beds.jpeg",
  },
  "about.passion.2": {
    group: "About",
    label: "Passion card 2",
    src: "/dialysis-machine-medical-equipment.jpeg",
  },
  "about.passion.3": {
    group: "About",
    label: "Passion card 3",
    src: LAB_TECHNICIAN,
  },
  "about.passion.4": {
    group: "About",
    label: "Passion card 4",
    src: NURSE_REASSURING,
  },
  "about.encounter": {
    group: "About",
    label: "Encounter section",
    src: OPERATING_ROOM,
  },
  "about.message.portrait": {
    group: "About",
    label: "Managing director's portrait",
    src: "/jahidul-message.jpeg",
  },
  "about.message.signature": {
    group: "About",
    label: "Managing director's signature",
    src: "/signature.png",
  },

  // ── Company pages ──────────────────────────────────────────────────────
  "philosophy.hero": {
    group: "Company pages",
    label: "Corporate philosophy: page header",
    src: SMILING_TEAM,
  },
  "philosophy.intro": {
    group: "Company pages",
    label: "Corporate philosophy: introduction",
    src: NURSE_HOME_CARE,
  },
  "philosophy.values": {
    group: "Company pages",
    label: "Corporate philosophy: values",
    src: "/medical-team-thumbs-up-from-above.jpeg",
  },
  "vision.hero": {
    group: "Company pages",
    label: "Vision 2040: page header",
    src: SURGEON_SCREEN,
  },
  "vision.intro": {
    group: "Company pages",
    label: "Vision 2040: introduction",
    src: "/radiology-technician-by-ct-scanner.jpeg",
  },
  "team.hero": {
    group: "Company pages",
    label: "Managing Body: page header",
    src: SMILING_TEAM,
  },
  "career.hero": {
    group: "Company pages",
    label: "Careers: page header",
    src: SMILING_TEAM,
  },
  "career.job": {
    group: "Company pages",
    label: "A job's page header",
    src: SMILING_TEAM,
  },
  "events.hero": {
    group: "Company pages",
    label: "Events: page header, and any event with no cover",
    src: CPR_MANIKIN,
  },
  "gallery.hero": {
    group: "Company pages",
    label: "Gallery: page header, and any album with no cover",
    src: TEAM_CHEERING,
  },

  // ── Medtrade ───────────────────────────────────────────────────────────
  "medtrade.hero": {
    group: "Medtrade",
    label: "Header of a category with no photo of its own",
    src: OPERATING_ROOM,
  },
  "medtrade.carousel.1": {
    group: "Medtrade",
    label: "Home carousel 1",
    src: OPERATING_ROOM,
  },
  "medtrade.carousel.2": {
    group: "Medtrade",
    label: "Home carousel 2",
    src: "/icu-ventilators-between-hospital-beds.jpeg",
  },
  "medtrade.carousel.3": {
    group: "Medtrade",
    label: "Home carousel 3",
    src: "/c-arm-xray-imaging-system.jpeg",
  },
  "medtrade.carousel.4": {
    group: "Medtrade",
    label: "Home carousel 4",
    src: "/radiology-technician-by-ct-scanner.jpeg",
  },
  "medtrade.category.medical-furniture": {
    group: "Medtrade",
    label: "Category header: Medical furniture",
    src: "/empty-hospital-ward-beds.jpeg",
  },
  "medtrade.category.patient-care-monitoring-system": {
    group: "Medtrade",
    label: "Category header: Patient care and monitoring",
    src: "/elderly-patient-bedside-vital-signs-monitor.jpeg",
  },
  "medtrade.category.critical-care": {
    group: "Medtrade",
    label: "Category header: Critical care",
    src: "/icu-ventilators-between-hospital-beds.jpeg",
  },
  "medtrade.category.or-solution": {
    group: "Medtrade",
    label: "Category header: OR solution",
    src: OPERATING_ROOM,
  },
  "medtrade.category.surgical-solution": {
    group: "Medtrade",
    label: "Category header: Surgical solution",
    src: SURGEONS_CLOSEUP,
  },
  "medtrade.category.medical-imaging-system": {
    group: "Medtrade",
    label: "Category header: Medical imaging",
    src: CT_WITH_PATIENT,
  },
  "medtrade.category.in-vitro-diagnostics-lab": {
    group: "Medtrade",
    label: "Category header: In-vitro diagnostics",
    src: LAB_TECHNICIAN,
  },

  // ── Spiber Kart ────────────────────────────────────────────────────────
  "kart.hero": {
    group: "Spiber Kart",
    label: "Header of a category with no photo of its own",
    src: TEAM_CHEERING,
  },
  "kart.carousel.1": {
    group: "Spiber Kart",
    label: "Shop carousel 1",
    src: TEAM_CHEERING,
  },
  "kart.carousel.2": {
    group: "Spiber Kart",
    label: "Shop carousel 2",
    src: "/elderly-patient-bedside-vital-signs-monitor.jpeg",
  },
  "kart.carousel.3": {
    group: "Spiber Kart",
    label: "Shop carousel 3",
    src: "/icu-patient-blood-pressure-monitor.jpeg",
  },
  "kart.carousel.4": {
    group: "Spiber Kart",
    label: "Shop carousel 4",
    src: "/iv-infusion-pump-bedside.jpeg",
  },
  "kart.category.medical": {
    group: "Spiber Kart",
    label: "Category header: Medical",
    src: OPERATING_ROOM,
  },
  "kart.category.medical-hospital-furniture": {
    group: "Spiber Kart",
    label: "Category header: Hospital furniture",
    src: "/hospital-bed-control-panel-closeup.jpeg",
  },
  "kart.category.medical-patient-monitoring": {
    group: "Spiber Kart",
    label: "Category header: Patient monitoring",
    src: "/icu-patient-blood-pressure-monitor.jpeg",
  },
  "kart.category.medical-infusion-syringe-pumps": {
    group: "Spiber Kart",
    label: "Category header: Infusion and syringe pumps",
    src: "/iv-infusion-pump-bedside.jpeg",
  },
  "kart.category.health-and-wellness": {
    group: "Spiber Kart",
    label: "Category header: Health and wellness",
    src: NURSE_HOME_CARE,
  },
  "kart.category.technology": {
    group: "Spiber Kart",
    label: "Category header: Technology",
    src: SURGEON_SCREEN,
  },
  "kart.help.1": {
    group: "Spiber Kart",
    label: "Help section photo 1",
    src: SMILING_TEAM,
  },
  "kart.help.2": {
    group: "Spiber Kart",
    label: "Help section photo 2",
    src: NURSE_REASSURING,
  },
  "kart.help.3": {
    group: "Spiber Kart",
    label: "Help section photo 3",
    src: "/empty-hospital-ward-beds-by-windows.jpeg",
  },

  // ── Other divisions ────────────────────────────────────────────────────
  "digihealth.hero": {
    group: "Digihealth",
    label: "Page header",
    src: SURGEON_SCREEN,
  },
  "academy.hero": {
    group: "MedAcademy",
    label: "Page header",
    src: CPR_MANIKIN,
  },
  "healthCorner.hero": {
    group: "Health Corner",
    label: "Page header",
    src: NURSE_HOME_CARE,
  },

  // ── Tourism ────────────────────────────────────────────────────────────
  "tourism.hero": { group: "Tourism", label: "Page header", src: CHERRY_ROAD },
  "tourism.section.doctors": {
    group: "Tourism",
    label: "Doctors: page header",
    src: SMILING_TEAM,
  },
  "tourism.section.hospitals": {
    group: "Tourism",
    label: "Hospitals: page header",
    src: OPERATING_ROOM,
  },
  "tourism.section.destinations": {
    group: "Tourism",
    label: "Destinations: page header",
    src: CHERRY_ROAD,
  },
  "tourism.section.packages": {
    group: "Tourism",
    label: "Packages: page header",
    src: SURGEONS_CLOSEUP,
  },
  "tourism.section.medical-tourism": {
    group: "Tourism",
    label: "Medical tourism: page header",
    src: CT_WITH_PATIENT,
  },
  "tourism.service.1": {
    group: "Tourism",
    label: "Service row 1",
    src: "/tourism-1.png",
  },
  "tourism.service.2": {
    group: "Tourism",
    label: "Service row 2",
    src: "/tourism-2.png",
  },
  "tourism.service.3": {
    group: "Tourism",
    label: "Service row 3",
    src: "/tourism-3.png",
  },
  "tourism.service.4": {
    group: "Tourism",
    label: "Service row 4",
    src: "/tourism-4.png",
  },
  "tourism.cta": {
    group: "Tourism",
    label: "Call-to-action card",
    src: SMILING_TEAM,
  },
  "tourism.story": {
    group: "Tourism",
    label: "Story portrait when a story has no photo",
    src: NURSE_REASSURING,
  },
  "tourism.destination.1": {
    group: "Tourism",
    label: "Destination with no photo of its own, 1 of 6",
    src: CHERRY_ROAD,
  },
  "tourism.destination.2": {
    group: "Tourism",
    label: "Destination with no photo of its own, 2 of 6",
    src: OPERATING_ROOM,
  },
  "tourism.destination.3": {
    group: "Tourism",
    label: "Destination with no photo of its own, 3 of 6",
    src: "/surgical-team-portrait-in-operating-room.jpeg",
  },
  "tourism.destination.4": {
    group: "Tourism",
    label: "Destination with no photo of its own, 4 of 6",
    src: "/doctor-and-nurse-holding-xray-corridor.jpeg",
  },
  "tourism.destination.5": {
    group: "Tourism",
    label: "Destination with no photo of its own, 5 of 6",
    src: SMILING_TEAM,
  },
  "tourism.destination.6": {
    group: "Tourism",
    label: "Destination with no photo of its own, 6 of 6",
    src: NURSE_REASSURING,
  },
} satisfies Record<string, SiteImage>;

export type SiteImageSlot = keyof typeof SITE_IMAGES;

export function isSiteImageSlot(slot: string): slot is SiteImageSlot {
  return Object.prototype.hasOwnProperty.call(SITE_IMAGES, slot);
}
