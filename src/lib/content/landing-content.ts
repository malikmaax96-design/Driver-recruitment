import { LIVE_LOCATIONS, NATIONWIDE_LOCATION, type LocationConfig } from "../../config/locations";
import { fillableText } from "../../config/placeholder";
import { SITE } from "../../config/site";
import { capitalizeFirst, formatDailyPay } from "./pay";

/**
 * All page copy, derived only from the facts in src/config. Components
 * render this; they never invent text of their own.
 */

export type LandingKind = { readonly kind: "city"; readonly location: LocationConfig } | { readonly kind: "nationwide" };

export interface FaqItem {
  readonly question: string;
  readonly answer: string;
}

export interface Feature {
  readonly title: string;
  readonly body: string;
}

export interface LandingContent {
  readonly formLocation: string;
  readonly headline: string;
  readonly payLine?: string;
  readonly payNote?: string;
  readonly locationLine: string;
  readonly trustPoints: readonly string[];
  readonly benefits: readonly Feature[];
  readonly requirements: readonly Feature[];
  readonly steps: readonly Feature[];
  readonly faq: readonly FaqItem[];
}

export function listCities(locations: readonly LocationConfig[]): string {
  const cities = locations.map((l) => l.city);
  if (cities.length <= 1) return cities.join("");
  return `${cities.slice(0, -1).join(", ")} and ${cities.at(-1)}`;
}

const TRUST_POINTS = ["Paid training given", "Own van or no van, both welcome", "Self-employed multi-drop work"];

function cityPay(location: LocationConfig): { ownVan: string; noVan: string } {
  return { ownVan: formatDailyPay(location.pay.ownVan), noVan: formatDailyPay(location.pay.noVan) };
}

function faqFor(kind: LandingKind, liveLocations: readonly LocationConfig[]): FaqItem[] {
  const bothWelcome = "No. Drivers with their own van and drivers without a van can both apply.";
  let vanAnswer = `${bothWelcome} Pay is set by each depot.`;
  if (kind.kind === "city") {
    const pay = cityPay(kind.location);
    vanAnswer = `${bothWelcome} In ${kind.location.city} you can earn ${pay.ownVan} with your own van, or ${pay.noVan} without one.`;
  }

  const licenceAnswer =
    SITE.minimumLicenceYears !== undefined
      ? `You need a full UK driving licence held for at least ${SITE.minimumLicenceYears} year${SITE.minimumLicenceYears === 1 ? "" : "s"}, and a DBS check.`
      : "You need a full UK driving licence and a DBS check.";

  const items: FaqItem[] = [
    { question: "Do I need my own van?", answer: vanAnswer },
    { question: "What do I need to apply?", answer: licenceAnswer },
    { question: "Is the training paid?", answer: "Yes. Paid training is given." },
    {
      question: "Is this an employed or self-employed job?",
      answer: "This is a self-employed multi-drop delivery driver role.",
    },
    {
      question: "Where are the jobs?",
      answer: `We are recruiting in ${listCities(liveLocations)}. More locations are planned.`,
    },
    {
      question: "What happens after I apply?",
      answer: "We call you on the mobile number you give us to talk about the role. Then you can start.",
    },
  ];

  const { faq } = SITE;
  if (faq.dbsPaidBy) items.push({ question: "Who pays for the DBS check?", answer: faq.dbsPaidBy });
  if (faq.trainingLength) items.push({ question: "How long is the training?", answer: faq.trainingLength });
  if (faq.workingDaysAndHours) {
    items.push({ question: "What are the working days and hours?", answer: faq.workingDaysAndHours });
  }
  if (faq.howDriversArePaid) items.push({ question: "How are drivers paid?", answer: faq.howDriversArePaid });
  return items;
}

export function buildLandingContent(kind: LandingKind, liveLocations = LIVE_LOCATIONS): LandingContent {
  const common = {
    trustPoints: TRUST_POINTS,
    steps: [
      { title: "Apply", body: "Fill in the short form on this page." },
      { title: "We call you", body: "We call you to talk about the role and answer your questions." },
      { title: "Start", body: "Complete your paid training and start driving." },
    ],
    faq: faqFor(kind, liveLocations),
  };

  if (kind.kind === "city") {
    const { location } = kind;
    const pay = cityPay(location);
    return {
      ...common,
      formLocation: location.slug,
      headline: `Multi-Drop Drivers Needed in ${location.city}`,
      payLine: `Earn ${pay.ownVan} with your own van`,
      payNote: `No van? You can still apply: ${pay.noVan}.`,
      locationLine: `Depot area: ${fillableText(location.depotArea)}`,
      benefits: [
        { title: "Pay", body: `${capitalizeFirst(pay.ownVan)} with your own van, or ${pay.noVan} without a van.` },
        { title: "Paid training", body: "Paid training is given." },
        { title: "Steady work", body: `Steady multi-drop delivery work from our ${location.city} depot.` },
      ],
      requirements: requirements(`With your own van you can earn ${pay.ownVan}. No van? You can still apply.`),
    };
  }

  return {
    ...common,
    formLocation: NATIONWIDE_LOCATION,
    headline: "Multi-Drop Drivers Needed Across the UK",
    payLine: SITE.nationwidePayLine,
    locationLine: `Now recruiting in ${listCities(liveLocations)}`,
    benefits: [
      { title: "Pay", body: "Pay is set by each depot. See the rates for your nearest depot below." },
      { title: "Paid training", body: "Paid training is given." },
      { title: "Steady work", body: "Steady multi-drop delivery work." },
    ],
    requirements: requirements("Drivers with their own van and drivers without a van can both apply."),
  };
}

function requirements(vanBody: string): Feature[] {
  return [
    { title: "Full UK driving licence", body: "You need a full UK driving licence." },
    { title: "DBS check", body: "You need a DBS check." },
    { title: "Van or no van", body: vanBody },
  ];
}

