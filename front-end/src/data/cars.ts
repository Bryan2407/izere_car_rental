import rav4 from "@/assets/car-rav4.jpg";
import prado from "@/assets/car-prado.jpg";
import corolla from "@/assets/car-corolla.jpg";
import hiace from "@/assets/car-hiace.jpg";
import vitz from "@/assets/car-vitz.jpg";
import hilux from "@/assets/car-hilux.jpg";
import interior from "@/assets/car-interior.jpg";
import heroShot from "@/assets/hero-rwanda.jpg";

import type { Lang } from "@/lib/i18n";

export type Localized = Record<Lang, string>;

export type RentalType = "self-drive" | "with-driver" | "both";

export type Car = {
  id: string;
  /** Set by the administrator in the admin panel (Vehicles > Edit). */
  rentalType: RentalType;
  name: string;
  /** Price per day in RWF */
  pricePerDay: number;
  transmission: Localized;
  fuel: Localized;
  seats: number;
  year: number;
  category: Localized;
  doors: number;
  luggage: number;
  drivetrain: Localized;
  consumption: string;
  airConditioning: boolean;
  images: string[];
  description: Localized;
  features: { rw: string[]; en: string[] };
  conditions: { rw: string[]; en: string[] };
  /**
   * Mocked unavailability windows (ISO dates, inclusive).
   * PLACEHOLDER: replace with a real availability API call
   * (e.g. GET /api/availability?from=…&to=…) once the backend exists.
   */
  bookedRanges: { from: string; to: string }[];
};

const commonConditions = {
  en: [
    "Minimum age 21 with a valid driving licence held for 1+ years.",
    "National ID or passport required at pick-up.",
    "Fuel policy: same-to-same — return with the same fuel level.",
    "250 km per day included, extra km billed at 300 RWF.",
    "Travel outside Rwanda requires prior written approval.",
    "20% deposit is non-refundable in case of a no-show.",
  ],
  rw: [
    "Ugomba kuba ufite nibura imyaka 21 n'uruhushya rwo gutwara rumaze nibura umwaka 1.",
    "Indangamuntu cyangwa pasiporo bisabwa igihe ufata imodoka.",
    "Lisansi: uyigarura ifite urugero rumwe wayifatanye.",
    "Km 250 ku munsi zirimo; iziyongera zishyurwa 300 RWF kuri buri km.",
    "Kujya hanze y'u Rwanda bisaba uruhushya rwanditse mbere.",
    "Ingwate ya 20% ntisubizwa nutaza ku munsi wemeranyijweho.",
  ],
};

export const cars: Car[] = [
  {
    id: "rav4",
    rentalType: "self-drive",
    name: "Toyota RAV4",
    pricePerDay: 55000,
    transmission: { en: "Automatic", rw: "Otomatike" },
    fuel: { en: "Petrol", rw: "Esansi" },
    seats: 5,
    year: 2021,
    category: { en: "Compact SUV", rw: "SUV nto" },
    doors: 5,
    luggage: 3,
    drivetrain: { en: "All-wheel drive", rw: "Amapine ane" },
    consumption: "8.5 L / 100 km",
    airConditioning: true,
    images: [rav4, interior, heroShot],
    description: {
      en: "A comfortable and economical SUV, perfect for Kigali city driving and weekend trips to Musanze or Rubavu. Confident on both tarmac and murram roads.",
      rw: "Imodoka yoroheje kandi itanga umutekano, ikwiye ingendo zo mu mujyi wa Kigali ndetse n'urugendo rwa Musanze cyangwa Rubavu. Ikora neza ku muhanda wa kaburimbo n'uw'ibitaka.",
    },
    features: {
      en: ["Bluetooth & USB", "Reverse camera", "Roof rails", "Cruise control", "Airbags"],
      rw: ["Bluetooth na USB", "Kamera yo gusubira inyuma", "Ibyuma byo hejuru", "Cruise control", "Airbags"],
    },
    conditions: commonConditions,
    bookedRanges: [{ from: "2026-08-10", to: "2026-08-16" }],
  },
  {
    id: "prado",
    rentalType: "with-driver",
    name: "Toyota Land Cruiser Prado",
    pricePerDay: 110000,
    transmission: { en: "Automatic", rw: "Otomatike" },
    fuel: { en: "Diesel", rw: "Mazutu" },
    seats: 7,
    year: 2020,
    category: { en: "Full-size 4x4", rw: "4x4 nini" },
    doors: 5,
    luggage: 5,
    drivetrain: { en: "4x4", rw: "4x4" },
    consumption: "11 L / 100 km",
    airConditioning: true,
    images: [prado, interior, heroShot],
    description: {
      en: "The reference vehicle for safaris and upcountry missions. Handles Nyungwe and Akagera tracks with ease while keeping seven passengers comfortable.",
      rw: "Imodoka ikoreshwa cyane mu ngendo za safari no mu ntara. Inyura neza mu nzira za Nyungwe na Akagera itwaye abantu barindwi mu buryo bworoheje.",
    },
    features: {
      en: ["4x4 low range", "Leather seats", "Roof rack", "Dual-zone climate", "Tow hook"],
      rw: ["4x4 low range", "Intebe z'uruhu", "Ibyuma byo hejuru", "Ikonjesha ry'uduce tubiri", "Igikoresho cyo gukurura"],
    },
    conditions: commonConditions,
    bookedRanges: [{ from: "2026-08-01", to: "2026-08-05" }],
  },
  {
    id: "corolla",
    rentalType: "self-drive",
    name: "Toyota Corolla",
    pricePerDay: 38000,
    transmission: { en: "Automatic", rw: "Otomatike" },
    fuel: { en: "Petrol", rw: "Esansi" },
    seats: 5,
    year: 2019,
    category: { en: "Sedan", rw: "Berline" },
    doors: 4,
    luggage: 2,
    drivetrain: { en: "Front-wheel drive", rw: "Amapine y'imbere" },
    consumption: "6.5 L / 100 km",
    airConditioning: true,
    images: [corolla, interior, heroShot],
    description: {
      en: "A reliable and fuel-efficient sedan for business trips and airport transfers. Smooth, quiet and easy to park anywhere in the city.",
      rw: "Imodoka yizewe kandi itarya lisansi nyinshi, ikwiye ingendo z'akazi no kujya ku kibuga cy'indege. Ituje kandi yoroshye guparika mu mujyi.",
    },
    features: {
      en: ["Bluetooth audio", "Reverse sensors", "Cruise control", "Central locking"],
      rw: ["Bluetooth", "Sensor zo gusubira inyuma", "Cruise control", "Gukinga byose icyarimwe"],
    },
    conditions: commonConditions,
    bookedRanges: [],
  },
  {
    id: "hiace",
    rentalType: "with-driver",
    name: "Toyota Hiace Minibus",
    pricePerDay: 90000,
    transmission: { en: "Manual", rw: "Manuel" },
    fuel: { en: "Diesel", rw: "Mazutu" },
    seats: 14,
    year: 2018,
    category: { en: "Minibus", rw: "Minibus" },
    doors: 4,
    luggage: 8,
    drivetrain: { en: "Rear-wheel drive", rw: "Amapine yo inyuma" },
    consumption: "10 L / 100 km",
    airConditioning: true,
    images: [hiace, interior, heroShot],
    description: {
      en: "Ideal for groups, church trips, weddings and conference transfers. Spacious luggage area and comfortable seating for up to fourteen passengers.",
      rw: "Ikwiye amatsinda, ingendo z'itorero, ubukwe n'inama. Ifite umwanya munini w'imizigo n'intebe zoroheje z'abantu 14.",
    },
    features: {
      en: ["High roof", "PA system", "Curtains", "Large luggage space", "Chauffeur available"],
      rw: ["Igisenge kirekire", "Sisitemu y'amajwi", "Amarido", "Umwanya munini w'imizigo", "Umushoferi arahari"],
    },
    conditions: commonConditions,
    bookedRanges: [{ from: "2026-07-28", to: "2026-08-03" }],
  },
  {
    id: "vitz",
    rentalType: "self-drive",
    name: "Toyota Vitz",
    pricePerDay: 25000,
    transmission: { en: "Automatic", rw: "Otomatike" },
    fuel: { en: "Petrol", rw: "Esansi" },
    seats: 4,
    year: 2017,
    category: { en: "City hatchback", rw: "Imodoka nto yo mu mujyi" },
    doors: 3,
    luggage: 1,
    drivetrain: { en: "Front-wheel drive", rw: "Amapine y'imbere" },
    consumption: "5.2 L / 100 km",
    airConditioning: true,
    images: [vitz, interior, heroShot],
    description: {
      en: "The most affordable way to move around Kigali. Tiny fuel bill, easy parking and perfect for short daily errands.",
      rw: "Uburyo buhendutse cyane bwo kuzenguruka Kigali. Irya lisansi nkeya, yoroshye guparika kandi ikwiye ingendo ngufi za buri munsi.",
    },
    features: {
      en: ["Very low fuel use", "Bluetooth", "Compact size", "Air conditioning"],
      rw: ["Irya lisansi nkeya", "Bluetooth", "Ni nto", "Ikonjesha"],
    },
    conditions: commonConditions,
    bookedRanges: [{ from: "2026-08-20", to: "2026-08-27" }],
  },
  {
    id: "hilux",
    rentalType: "self-drive",
    name: "Double Cab Pickup 4x4",
    pricePerDay: 85000,
    transmission: { en: "Manual", rw: "Manuel" },
    fuel: { en: "Diesel", rw: "Mazutu" },
    seats: 5,
    year: 2021,
    category: { en: "Pickup", rw: "Pikipu" },
    doors: 4,
    luggage: 4,
    drivetrain: { en: "4x4", rw: "4x4" },
    consumption: "9.8 L / 100 km",
    airConditioning: true,
    images: [hilux, interior, heroShot],
    description: {
      en: "Built for construction sites, NGO field work and rough rural roads. Carries a full crew plus equipment in the open bed.",
      rw: "Yubatswe ku bw'ahubakwa, imirimo y'imiryango itari iya Leta n'imihanda mibi yo mu cyaro. Itwara abakozi n'ibikoresho inyuma.",
    },
    features: {
      en: ["Differential lock", "Bed liner", "Snorkel", "Heavy-duty suspension", "Tow bar"],
      rw: ["Differential lock", "Uburinzi bw'inyuma", "Snorkel", "Suspension ikomeye", "Igikoresho cyo gukurura"],
    },
    conditions: commonConditions,
    bookedRanges: [],
  },
];

/**
 * Mock availability filter.
 * PLACEHOLDER: swap for the real availability API once the backend is ready.
 */
export function getAvailableCars(from: Date, to: Date): Car[] {
  return cars.filter((car) =>
    car.bookedRanges.every((range) => {
      const bookedFrom = new Date(`${range.from}T00:00:00`);
      const bookedTo = new Date(`${range.to}T23:59:59`);
      return to < bookedFrom || from > bookedTo;
    }),
  );
}

export function formatRWF(amount: number): string {
  return `${new Intl.NumberFormat("en-US").format(Math.round(amount))} RWF`;
}
