export default function Icon({ name, size = 24, className = "" }) {
  const iconMap = {
    home: "/icons/home.svg",
    "map-pin": "/icons/map-pin.svg",
    user: "/icons/user.svg",
    menu: "/icons/menu.svg",
    search: "/icons/search.svg",
    check: "/icons/check.svg",
    close: "/icons/close.svg",
    clock: "/icons/clock.svg",
    wallet: "/icons/wallet.svg",
    plus: "/icons/plus.svg",
    star: "/icons/star.svg",
    receipt: "/icons/receipt.svg",
    logout: "/icons/logout.svg",
    phone: "/icons/phone.svg",
    "arrow-left": "/icons/arrow-left.svg",
    "arrow-right": "/icons/arrow-right.svg",
    mail: "/icons/mail.svg",
    more: "/icons/more.svg",
    share: "/icons/share.svg",
    settings: "/icons/settings.svg"
  };

  const iconPath = iconMap[name];

  if (!iconPath) {
    return <span className={className}>?</span>;
  }

  return (
    <img
      src={iconPath}
      alt=""
      width={size}
      height={size}
      className={className}
      style={{ display: "inline-block" }}
    />
  );
}
