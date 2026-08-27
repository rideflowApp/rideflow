import env from "../config/env.js";

export const calculateFare = (distanceKm, durationMin, rideType = "basic", perKm) => {
  if (Number.isFinite(Number(perKm))) {
    return Math.ceil(Number(distanceKm || 0) * Number(perKm || 0));
  }

  const baseFare = env.FARES.BASE;
  const perKmRate = Number.isFinite(Number(perKm)) ? Number(perKm) : env.FARES.PER_KM;
  const perMin = env.FARES.PER_MIN;
  const multiplier = rideType === "lux" ? env.FARES.LUX_MULTIPLIER : 1;

  const fare = (baseFare + distanceKm * perKmRate + durationMin * perMin) * multiplier;

  return Math.ceil(fare);
};
