import env from "../config/env.js";

export const calculateFare = (distanceKm, durationMin, rideType = "basic") => {
  const baseFare = env.FARES.BASE;
  const perKm = env.FARES.PER_KM;
  const perMin = env.FARES.PER_MIN;
  const multiplier = rideType === "lux" ? env.FARES.LUX_MULTIPLIER : 1;

  const fare = (baseFare + distanceKm * perKm + durationMin * perMin) * multiplier;

  return Math.ceil(fare);
};
