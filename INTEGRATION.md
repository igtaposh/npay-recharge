# nPay retailer API

The app uses the routes in `npay-server/routes/retailer/retailerRoute.js`. Sign in with the retailer account mobile number and password. Password recovery uses the registered email address. The backend issues an HTTP-only session cookie, and the app checks the profile to restore the session on startup. Verify the registered email and phone from **Profile** before using features that require a verified account.

The app uses the server for account verification and recovery, profile change requests, wallet activity, commissions, the recharge catalog, transactions, and support content. Profile changes are submitted for approval. The app sends a unique idempotency key with each recharge and displays the status returned by the server. Google Play redemption codes come from the completed transaction detail.

The current retailer API provides no in-app wallet funding, retailer registration, or M-PIN endpoints. Retailer accounts and wallet funding are managed outside the app.

## Local Android development

Start the backend in `npay-server` with its configured PostgreSQL database. This setup runs the API on port 3000. Then connect the Android development build through ADB.

```sh
adb reverse tcp:3000 tcp:3000
adb reverse tcp:8081 tcp:8081
npx expo start --dev-client --localhost --port 8081
```

Run Expo from `npay-recharge`. Open the development build with Metro at `http://127.0.0.1:8081`. The app defaults to port 3000 on Metro's development host. Set `EXPO_PUBLIC_API_URL` to override the complete API base URL, for example `http://127.0.0.1:3000/api/retailer` with port forwarding. For web, use origins on the same site so the backend's SameSite cookie works, and configure the backend's allowed CORS origins. Use HTTPS for production.

Run `node --test api-client.test.mjs`, `npm run lint`, and `npx tsc --noEmit` from the app directory.
