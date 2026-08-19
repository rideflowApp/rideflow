# Frontend Icons Migration Guide

## Summary of Changes

The frontend has been migrated from lucide-react icon library to SVG image files stored in `/public/icons/`.

### Pages Already Updated
✅ Layout.jsx
✅ Landing.jsx
✅ Login.jsx
✅ PassengerHome.jsx
✅ DriverDashboard.jsx

### Pages Remaining to Update

Each page below lists the lucide-react icons used and their replacements:

#### 1. **TripCard.jsx**
- `MapPin` → `map-pin`
- `ArrowRight` → `arrow-right`

**Update pattern:**
```jsx
// Before
import {ArrowRight,MapPin} from 'lucide-react';
// After
import Icon from './Icon';

// Usage
<Icon name="map-pin" size={15}/>
<Icon name="arrow-right" size={14}/>
```

#### 2. **Navbar.jsx**
- `ArrowLeft` → `arrow-left`

#### 3. **Settings.jsx**
- `Bell`, `Mail`, `MapPin`, `Globe`, `Coins`, `ShieldCheck`, `FileText`, `Info`, `LogOut`
- Replacements: `"more"`, `"mail"`, `"map-pin"`, `"settings"`, `"wallet"`, `"check"`, `"receipt"`, `"info"`, `"logout"`

#### 4. **Profile.jsx**
- `UserRound`, `WalletCards`, `MapPin`, `Users`, `Settings`, `HelpCircle`, `LogOut`
- Replacements: `"user"`, `"wallet"`, `"map-pin"`, `"user"`, `"settings"`, `"more"`, `"logout"`

#### 5. **Rating.jsx**
- `Star` → `star`

#### 6. **ForgotPassword.jsx**
- `Mail` → `mail`

#### 7. **VerifyPhone.jsx**
- Uses icon: `✓` (can stay as text or use `check` icon)

#### 8. **DriverHome.jsx**
- `Power`, `WalletCards` → `"settings"`, `"wallet"`

#### 9. **AdminDashboard.jsx**
- `Users`, `CarFront`, `WalletCards`, `Star`
- Replacements: `"user"`, `"car"`, `"wallet"`, `"star"`

#### 10. **DriverFound.jsx**
- `Phone`, `MessageCircle`, `Star` → `"phone"`, `"more"`, `"star"`

#### 11. **FindingDriver.jsx**
- `LoaderCircle` → Keep as loading spinner (CSS animation)

#### 12. **TripCompleted.jsx**
- `CheckCircle`, `Star` → `"check"`, `"star"`

#### 13. **Wallet.jsx**
- `Plus`, `Clock3`, `Wallet as WalletIcon` → `"plus"`, `"clock"`, `"wallet"`

#### 14. **PaymentMethods.jsx**
- `Plus` → `"plus"`

#### 15. **InviteFriends.jsx**
- `Share2`, `Gift` → `"share"`, `"plus"`

#### 16. **DriverTrip.jsx**
- Check what icons are used

#### 17. **PassengerTrip.jsx**
- Check what icons are used

#### 18. **PassengerBooking.jsx**
- Check what icons are used

## How to Use the Icon Component

```jsx
import Icon from '../components/Icon';

// Basic usage
<Icon name="home" size={24} />

// With className
<Icon name="user" size={18} className="text-primary" />

// Available icon names
home, map-pin, user, menu, search, check, close, clock, wallet, plus, star, receipt, logout, car, phone, arrow-left, arrow-right, mail, more, share, settings
```

## File Locations
- Icon component: `/src/components/Icon.jsx`
- SVG icons: `/public/icons/` (all .svg files)

## Notes
- All icons are SVGs with `currentColor` fill, so they inherit the text color from their context
- Use `size` prop to control dimensions (default: 24px)
- Use `className` to apply CSS styling
- For loading animations, keep CSS-based spinners or replace with an animated SVG loader

