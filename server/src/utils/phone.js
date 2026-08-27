export const normalizePhone = (phone) => {
  const digits = String(phone || "").replace(/^\+?237/, "").replace(/\D/g, "");
  if (!/^6\d{8}$/.test(digits)) return null;
  return `+237${digits}`;
};