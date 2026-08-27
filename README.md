# RideFlow Payment Integration

RideFlow uses Flutterwave's V4 API with OAuth 2.0 to collect mobile-money payments before a trip is made available to drivers.

## Payment Flow

```text
Customer confirms trip details
	|
	v
POST /api/trips
Creates a trip with paymentStatus: pending
	|
	v
POST /api/payments/initialize
Creates a Flutterwave customer, mobile-money payment method, and charge
	|
	v
Customer authorizes payment with MTN or Orange Money
	|
	+--> Redirect flow: Flutterwave returns to /payment/callback
	|
	+--> Push flow: frontend polls the charge status
	|
	v
POST /api/payments/verify
Backend verifies the charge amount, currency, reference, and customer
	|
	v
Trip becomes paymentStatus: successful
Driver receives the trip request
```

Trips remain hidden from driver requests until their payment is successful. The server calculates the trip fare and never trusts a fare amount supplied by the browser.

## Environment Setup

Add the following values to `server/.env`:

```env
FLUTTERWAVE_CLIENT_ID=your_flutterwave_client_id
FLUTTERWAVE_CLIENT_SECRET=your_flutterwave_client_secret
FLUTTERWAVE_ENCRYPTION_KEY=your_flutterwave_encryption_key

FLUTTERWAVE_API_URL=https://developersandbox-api.flutterwave.com
FLUTTERWAVE_TOKEN_URL=https://idp.flutterwave.com/realms/flutterwave/protocol/openid-connect/token
FLUTTERWAVE_REDIRECT_URL=http://localhost:5173/payment/callback
```

For production, use production Flutterwave credentials and the production API URL provided by Flutterwave. Never place these values in `frontend/.env`, expose them through a `VITE_` variable, or commit them to source control.

The encryption key is configured for future encrypted card payments. The current MTN/Orange mobile-money flow does not send card data and does not use this key.

## V4 Authentication

Before calling the Flutterwave API, the backend requests an OAuth access token from:

```text
POST https://idp.flutterwave.com/realms/flutterwave/protocol/openid-connect/token
```

The request uses `client_id`, `client_secret`, and `grant_type=client_credentials`. The token is cached in memory and refreshed before it expires. It is then sent to Flutterwave as:

```http
Authorization: Bearer <access-token>
```

## Backend Endpoints

### Initialize payment

```http
POST /api/payments/initialize
Authorization: Bearer <rideflow-jwt>
Content-Type: application/json
```

Request:

```json
{
  "tripId": "trip-id",
  "phoneNumber": "690000000"
}
```

The backend loads the trip for the authenticated passenger, creates the Flutterwave resources, and returns the local payment ID, charge ID, payment status, and any redirect URL or payment instruction.

### Verify payment

```http
POST /api/payments/verify
Authorization: Bearer <rideflow-jwt>
Content-Type: application/json
```

Request:

```json
{
  "paymentId": "payment-id",
  "chargeId": "flutterwave-charge-id"
}
```

The backend retrieves the V4 charge and only marks the payment successful when:

- Flutterwave reports `succeeded`.
- The charge reference matches the local payment reference.
- The currency is `XAF`.
- The amount matches the server-calculated trip fare.
- The Flutterwave customer matches the expected customer when available.

Verification is idempotent. Repeating a successful verification does not send a second driver notification.

## Frontend Integration

The payment screen is implemented in `frontend/src/pages/PaymentCheckout.jsx`.

1. The customer enters a Cameroon mobile-money number.
2. The frontend creates a pending trip through `POST /api/trips`.
3. The frontend calls `POST /api/payments/initialize`.
4. If Flutterwave returns a redirect URL, the browser navigates to that URL.
5. Flutterwave returns to `/payment/callback`.
6. `PaymentCallback.jsx` sends the payment and transaction details to the backend for verification.
7. After successful verification, the customer is sent to the trip page.

For push-based mobile-money payments, the backend returns a charge instruction instead of a redirect URL. The checkout screen polls `POST /api/payments/verify` until the charge is successful or fails.

## Data Model

`Trip` stores:

- `paymentMethod`: `mtn_momo` or `orange_money`
- `paymentStatus`: `pending`, `successful`, or `failed`
- `paymentId`: reference to the local `Payment` document

`Payment` stores the local trip and passenger, amount, currency, local transaction reference, Flutterwave customer/payment-method/charge IDs, provider status, and verification response.

## Running Locally

Start MongoDB, then start the backend:

```powershell
cd server
npm start
```

Start the frontend in another terminal:

```powershell
cd frontend
npm run dev
```

The default local URLs are:

- Frontend: `http://localhost:5173`
- Backend health check: `http://localhost:5000/health`
- Payment callback: `http://localhost:5173/payment/callback`

The server must be running on port `5000` for payment initialization and API requests to work. If the port is already in use, use the existing healthy backend process instead of starting a second one.

## Troubleshooting

### `Flutterwave is not configured`

Check that `FLUTTERWAVE_CLIENT_ID` and `FLUTTERWAVE_CLIENT_SECRET` are present and non-empty in `server/.env`, then restart the backend.

### Flutterwave returns `403 Forbidden`

OAuth can succeed while the V4 API returns `403`. Confirm that the credentials and API URL belong to the same Flutterwave environment, and that the Flutterwave account has access to the V4 payment endpoints.

### `ERR_CONNECTION_REFUSED` on port 5000

The backend is stopped or restarting. Check `http://localhost:5000/health` and inspect the server terminal. An `EADDRINUSE` error means another backend already owns port `5000`.

### Payment remains pending

Mobile-money payments can be asynchronous. The customer must authorize the request on the mobile device. The frontend will continue polling the V4 charge until it reaches a terminal state.

## Security Notes

- Keep Client Secret and Encryption Key on the backend only.
- Do not accept the payment amount from the frontend as authoritative.
- Verify transaction reference, amount, currency, and status before providing trip service.
- Configure Flutterwave webhooks for production so delayed payment status changes can be received even when the customer closes the browser.
