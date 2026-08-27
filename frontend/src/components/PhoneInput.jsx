export default function PhoneInput({ value, onChange, required = true, id, name, autoComplete }) {
  const digits = String(value || '').replace(/^\+?237/, '').replace(/\D/g, '').slice(0, 9);

  return <div className="phone-input">
    <span className="phone-prefix">+237</span>
    <input id={id} name={name} type="tel" inputMode="numeric" maxLength={9} pattern="6[0-9]{8}" value={digits} onChange={(event) => onChange(event.target.value.replace(/\D/g, '').slice(0, 9))} placeholder="6XXXXXXXX" required={required} autoComplete={autoComplete} />
  </div>;
}