/** Pickup / delivery locations across Rwanda. */

export const PREMIUM_DELIVERY_FEE = 25000;

export type PickupLocation = {
  id: string;
  name: string;
  tier: "standard" | "premium";
  fee: number;
};

export const PICKUP_LOCATIONS: PickupLocation[] = [
  { id: "kigali", name: "Kigali", tier: "standard", fee: 0 },
  { id: "musanze", name: "Musanze", tier: "standard", fee: 0 },
  { id: "rubavu", name: "Rubavu", tier: "standard", fee: 0 },
  { id: "huye", name: "Huye", tier: "premium", fee: PREMIUM_DELIVERY_FEE },
  { id: "rusizi", name: "Rusizi", tier: "premium", fee: PREMIUM_DELIVERY_FEE },
  { id: "karongi", name: "Karongi", tier: "premium", fee: PREMIUM_DELIVERY_FEE },
  { id: "nyagatare", name: "Nyagatare", tier: "premium", fee: PREMIUM_DELIVERY_FEE },
  { id: "rwamagana", name: "Rwamagana", tier: "premium", fee: PREMIUM_DELIVERY_FEE },
  { id: "muhanga", name: "Muhanga", tier: "premium", fee: PREMIUM_DELIVERY_FEE },
  { id: "ngoma", name: "Ngoma", tier: "premium", fee: PREMIUM_DELIVERY_FEE },
  { id: "kayonza", name: "Kayonza", tier: "premium", fee: PREMIUM_DELIVERY_FEE },
];

export function getLocation(id: string | undefined | null): PickupLocation | undefined {
  return PICKUP_LOCATIONS.find((l) => l.id === id);
}

export function getDeliveryFee(id: string | undefined | null): number {
  return getLocation(id)?.fee ?? 0;
}
