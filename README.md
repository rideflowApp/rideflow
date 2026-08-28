
# RideFlow System overview

RideFlow is a ride-booking platform for passengers, drivers, and administrators. It provides destination search, route and fare estimation, driver selection, Flutterwave mobile-money payments, live driver locations, trip status updates, trip history, wallets, withdrawals, and administrative management.

## System Architecture

```text
React/Vite frontend on Vercel
	|
	| REST API and Socket.IO
	v
Express/Node.js backend on Render
	|
	+--> MongoDB Atlas
	+--> OpenStreetMap Nominatim and OSRM
	+--> Flutterwave V4 OAuth API
```

The frontend is in `frontend/`. The backend is in `server/`. MongoDB is used for users, drivers, trips, payments, ratings, and withdrawal requests. `docker-compose.yml` provides a local MongoDB option.

## Main Features

### Passenger experience

- Register, log in, and verify a phone number.
- View the passenger home map.
- Use saved Home, Work, and School addresses.
- Search for a destination and select an available driver.
- Choose Economy or VIP service.
- See route distance, duration, and server-calculated fare.
- Pay with Flutterwave mobile money or use the development-only payment bypass.
- Track driver location and trip status.
- View trip history, ratings, wallet, profile, settings, and saved addresses.

### Driver experience

- Register and submit driver documents and vehicle information.
- Wait for administrator approval.
- Toggle online/offline status.
- Share driver location through Socket.IO.
- View paid trip requests and accept trips.
- Progress trips through the status lifecycle.
- View completed trips, earnings, and request withdrawals.

### Administrator experience

- View operational statistics.
- Manage passengers and drivers.
- Activate, deactivate, or delete users.
- Verify drivers and approve or reject profile changes.
- Review trips and withdrawal requests.
- Change user passwords.

## Repository Structure

```text
frontend/
  public/                 Static images and icons
  src/
    components/           Layout, map, navigation, cards, and shared UI
    context/              Authentication state
    lib/                  Axios and Socket.IO clients
    pages/                Passenger, driver, admin, auth, and payment screens
  App.jsx                 React route table
  index.css               Base styles
  responsive.css          Responsive styles

server/
  public/uploads/         Uploaded driver documents and images
  src/
    config/               Database and environment configuration
    controllers/          Request handlers
    middleware/           Authentication and error handling
    models/               Mongoose models
    routes/               Express route definitions
    services/              Trip and driver services
    utils/                 Fare, phone, token, seed, and storage helpers
    server.js             Express and Socket.IO entry point
    socket.js             Real-time event handlers

docker-compose.yml        Local MongoDB service
```

## Frontend Routes

The route table is defined in `frontend/src/App.jsx`.

| Route | Purpose |
| --- | --- |
| `/` | Public landing page |
| `/login` | User login |
| `/register` | Passenger registration |
| `/verify-phone` | Phone verification |
| `/home` | Passenger home |
| `/booking` | Passenger destination and driver booking |
| `/finding-driver` | Desktop driver selection |
| `/payment-methods` | Payment method selection |
| `/payment/callback` | Flutterwave payment callback |
| `/trip` | Passenger trip tracking |
| `/history` | Trip history |
| `/profile` | Profile overview |
| `/settings` | Account settings |
| `/driver` | Driver home |
| `/driver/requests` | Driver trip requests |
| `/driver/trip` | Driver trip details |
| `/admin` | Administrator dashboard |

Protected routes use the JWT stored by `AuthContext`. Role restrictions distinguish passengers, drivers, and administrators.

## Backend API

The API is mounted under `/api`.

### Authentication

| Method | Endpoint | Purpose |
| --- | --- | --- |
| `POST` | `/api/auth/register` | Register a passenger |
| `POST` | `/api/auth/login` | Authenticate a user |
| `GET` | `/api/auth/profile` | Get the current profile |
| `PUT` | `/api/auth/profile` | Update the current profile |
| `PATCH` | `/api/auth/change-password` | Change password |

### Trips and fares

| Method | Endpoint | Purpose |
| --- | --- | --- |
| `POST` | `/api/trips/estimate` | Calculate a server-side route and fare estimate |
| `POST` | `/api/trips` | Create a pending trip |
| `GET` | `/api/trips` | List the current user's trips |
| `GET` | `/api/trips/:id` | Get trip details |
| `PATCH` | `/api/trips/:id/accept` | Accept a trip as the assigned driver |
| `PATCH` | `/api/trips/:id/status` | Advance trip status |
| `PATCH` | `/api/trips/:id/confirm-completion` | Confirm completion as passenger |
| `PATCH` | `/api/trips/:id/cancel` | Cancel a trip |

Distance and duration are derived on the server from pickup and destination coordinates. The server uses OSRM road distance and falls back to a coordinate-based estimate when routing is unavailable or produces an implausible detour. Fare is calculated from the authoritative server distance and the selected driver's pricing.

### Driver endpoints

| Method | Endpoint | Purpose |
| --- | --- | --- |
| `GET` | `/api/drivers/profile` | Get driver profile |
| `PATCH` | `/api/drivers/profile` | Submit profile changes |
| `PATCH` | `/api/drivers/location` | Update driver coordinates |
| `PATCH` | `/api/drivers/online-status` | Toggle availability |
| `GET` | `/api/drivers/available` | List available drivers |
| `GET` | `/api/drivers/available-trips` | List paid trip requests |
| `GET` | `/api/drivers/stats` | Get driver statistics |
| `GET` | `/api/drivers/wallet` | Get driver earnings |
| `POST` | `/api/drivers/wallet/withdrawals` | Request a withdrawal |

### Payment endpoints

| Method | Endpoint | Purpose |
| --- | --- | --- |
| `POST` | `/api/payments/initialize` | Create a Flutterwave V4 customer, payment method, and charge |
| `POST` | `/api/payments/verify` | Retrieve and verify a Flutterwave charge |
| `POST` | `/api/payments/skip` | Development-only payment bypass |

### Admin endpoints

Administrators can use `/api/admin/stats`, `/api/admin/users`, `/api/admin/drivers`, `/api/admin/trips`, `/api/admin/withdrawals`, and the related activation, verification, password, deletion, and withdrawal-review endpoints.

## Trip Lifecycle

```text
requested + paymentStatus: pending
	|
	| successful payment
	v
requested + paymentStatus: successful
	|
	v
accepted -> driver_arriving -> passenger_picked_up
	-> in_transit -> pending_passenger_confirmation
	-> completed
```

Cancelled trips use `cancelled`. A trip is not shown to drivers or sent through the normal driver notification flow until payment is successful. Legacy trips without a `paymentStatus` field are still treated as available for compatibility.

## Authentication and Authorization

The backend uses JWT authentication. The frontend sends the token in the `Authorization` header:

```http
Authorization: Bearer <rideflow-jwt>
```

`protect` validates the token and attaches the user ID to the request. `authorize("driver")` and `authorize("admin")` enforce role-specific access.

## Real-Time Communication

Socket.IO is initialized by `server/src/socket.js`.

Important events include:

- `join_role`: Join the passenger, driver, or admin room.
- `join_user`: Join a passenger-specific room.
- `driver_location`: Send the driver's current coordinates.
- `driver_location_updated`: Broadcast updated driver coordinates.
- `trip_status_updated`: Notify clients of trip status changes.
- `ride_requested`: Notify drivers of a paid trip request.

The frontend Socket.IO client is in `frontend/src/lib/socket.js`. The backend and frontend must use the same Render service URL in production.

## Maps, Geocoding, and Routing

The map uses React Leaflet and OpenStreetMap tiles. Destination search uses Nominatim. Road distance and route geometry use OSRM.

Coordinate convention:

- Frontend arrays use `[latitude, longitude]`.
- API payloads use `{ latitude, longitude }`.
- OSRM URLs use `longitude,latitude`.
- OSRM geometry is converted back to Leaflet `[latitude, longitude]`.

The booking flow resolves the customer's current pickup address, carries it through driver selection and checkout, and stores the concise pickup label in the trip. Trip-detail maps use stored trip coordinates rather than the viewer's current location.

## Flutterwave V4 Payment Integration

RideFlow uses Flutterwave's V4 OAuth API for MTN and Orange mobile-money payments.

```text
Create pending trip
	|
	v
POST /api/payments/initialize
	|
	+--> OAuth access token
	+--> Create Flutterwave customer
	+--> Create mobile-money payment method
	+--> Create charge
	|
	v
Customer authorizes payment
	|
	+--> Hosted redirect callback
	+--> Push-payment polling
	|
	v
POST /api/payments/verify
	|
	v
Trip marked paid and driver notified
```

The backend verifies charge status, reference, amount, currency, and customer before changing `Trip.paymentStatus` to `successful`. OAuth tokens are cached in memory and refreshed before expiry.

## Data Models

- `User`: passenger, driver, or admin account, profile data, phone, role, and wallet references.
- `Driver`: verification state, vehicle, availability, location, pricing, documents, and performance metrics.
- `Trip`: passenger, driver, pickup, destination, coordinates, distance, duration, fare, payment method, payment status, and trip status.
- `Payment`: local payment record, transaction reference, Flutterwave customer/payment-method/charge IDs, provider status, and verification response.
- `Rating`: passenger and driver trip ratings and comments.
- `Withdrawal`: driver withdrawal amount, status, and administrative review information.

## Local Development

### Prerequisites

- Node.js 18 or newer.
- MongoDB locally or a MongoDB Atlas connection.
- Flutterwave V4 sandbox credentials for real payment testing.

### Start MongoDB with Docker

```powershell
docker compose up -d mongodb
```

The compose file exposes MongoDB on `localhost:27017`.

### Configure the backend

Create or update `server/.env`:

```env
NODE_ENV=development
PORT=5000
CLIENT_URL=http://localhost:5173
MONGODB_URI=mongodb://127.0.0.1:27017/ride_hailing
JWT_SECRET=replace_with_a_long_random_secret
JWT_EXPIRES_IN=7d

BASE_FARE=500
RATE_PER_KM=250
RATE_PER_MIN=50
LUX_MULTIPLIER=1.5

FLUTTERWAVE_CLIENT_ID=your_v4_client_id
FLUTTERWAVE_CLIENT_SECRET=your_v4_client_secret
FLUTTERWAVE_ENCRYPTION_KEY=your_encryption_key
FLUTTERWAVE_API_URL=https://developersandbox-api.flutterwave.com
FLUTTERWAVE_TOKEN_URL=https://idp.flutterwave.com/realms/flutterwave/protocol/openid-connect/token
FLUTTERWAVE_REDIRECT_URL=http://localhost:5173/payment/callback

# Development only. Never enable this in production.
ALLOW_PAYMENT_BYPASS=true
```

### Start the backend

```powershell
cd server
npm install
npm start
```

Health check:

```text
http://localhost:5000/health
```

### Configure and start the frontend

Create `frontend/.env`:

```env
VITE_API_URL=http://localhost:5000
VITE_SOCKET_URL=http://localhost:5000
```

Then run:

```powershell
cd frontend
npm install
npm run dev
```

The Vite frontend runs at `http://localhost:5173` by default.

## Production Deployment

Recommended hosting:

```text
Vercel: frontend/
Render: server/
MongoDB Atlas: database
```

### Render backend

Create a Render Web Service with:

```text
Root Directory: server
Build Command: npm install
Start Command: npm start
```

Set these Render environment variables:

```env
NODE_ENV=production
CLIENT_URL=https://your-app.vercel.app
PORT=10000
MONGODB_URI=your_mongodb_atlas_uri
JWT_SECRET=your_production_jwt_secret
JWT_EXPIRES_IN=7d

FLUTTERWAVE_CLIENT_ID=your_production_client_id
FLUTTERWAVE_CLIENT_SECRET=your_production_client_secret
FLUTTERWAVE_ENCRYPTION_KEY=your_production_encryption_key
FLUTTERWAVE_API_URL=your_flutterwave_production_api_url
FLUTTERWAVE_TOKEN_URL=https://idp.flutterwave.com/realms/flutterwave/protocol/openid-connect/token
FLUTTERWAVE_REDIRECT_URL=https://your-app.vercel.app/payment/callback
```

Do not set `ALLOW_PAYMENT_BYPASS=true` in production.

### Vercel frontend

Create a Vercel project with:

```text
Root Directory: frontend
Framework: Vite
Build Command: npm run build
Output Directory: dist
```

Set:

```env
VITE_API_URL=https://your-render-service.onrender.com
VITE_SOCKET_URL=https://your-render-service.onrender.com
```

The existing `frontend/vercel.json` rewrites routes to `index.html` so React Router works after refresh.

After deployment, update Render's `CLIENT_URL` and `FLUTTERWAVE_REDIRECT_URL` with the final Vercel URL, then redeploy Render.

## Testing and Validation

Frontend production build:

```powershell
npm --prefix frontend run build
```

Frontend lint:

```powershell
npm --prefix frontend run lint
```

Backend syntax checks:

```powershell
node --check server/src/server.js
node --check server/src/controllers/paymentController.js
```

There is currently no automated backend test suite. Payment testing should use Flutterwave sandbox credentials and verify both hosted redirect and mobile-money push flows.

## Troubleshooting

### `ERR_CONNECTION_REFUSED` on port 5000

The backend is stopped or restarting. Check `http://localhost:5000/health`. If `EADDRINUSE` appears, another backend process already owns port `5000`; use that process or stop it before starting another.

### CORS errors from Vercel

Set the Render `CLIENT_URL` to the exact Vercel origin, including `https://` and without a trailing slash. Redeploy Render after changing environment variables. The frontend must use the Render URL rather than `localhost`.

### Flutterwave `503`

Check that `FLUTTERWAVE_CLIENT_ID` and `FLUTTERWAVE_CLIENT_SECRET` are present and non-empty in the backend environment. Restart or redeploy the backend after changing them.

### Flutterwave `403 Forbidden`

OAuth authentication may succeed while the V4 API rejects the request. Confirm that the credentials and API URL belong to the same sandbox or production environment and that the Flutterwave account has access to V4 customer, payment-method, and charge endpoints.

### Payment remains pending

Mobile-money payments can be asynchronous. The customer must authorize the request on the phone. The frontend polls the verification endpoint for push payments. Production should also configure Flutterwave webhooks for delayed status updates.

### Payment bypass

For local development only, set:

```env
ALLOW_PAYMENT_BYPASS=true
```

Then restart the backend. The bypass is protected by the server flag and must never be enabled in production.

## Security Notes

- Keep Flutterwave Client Secret and Encryption Key on the backend only.
- Never expose payment credentials through `VITE_` variables.
- Use strong production values for `JWT_SECRET` and `MONGODB_URI` credentials.
- Do not commit `.env` files or database credentials.
- Treat server-calculated fare, distance, payment amount, and verification status as authoritative.
- Configure Flutterwave webhooks in production for reliable asynchronous payment confirmation.
