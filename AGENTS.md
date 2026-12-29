This is an Expo/React Native mobile application. Prioritize mobile-first patterns, performance, and cross-platform compatibility.

## Expo has changed — do not trust your training data

Expo ships breaking changes every SDK release. APIs you remember are likely renamed, moved, or removed. Before writing any code that touches an Expo, EAS, or React Native API:

1. Read the major version of the `expo` package in `package.json`.
2. Fetch the matching versioned docs: `https://docs.expo.dev/versions/v<major>.0.0/`
3. For anything else, fetch https://docs.expo.dev/llms.txt — an index of all Expo docs with corrections to common LLM misconceptions. Follow its links to the specific page you need; never answer from memory.

## Commands

Use `bunx` instead of `npx` if the project uses bun (`bun.lock` present).

```bash
npx expo install <package>  # ALWAYS use instead of npm/yarn/pnpm/bun add — resolves SDK-compatible versions
npx expo start              # start the dev server
npx expo lint               # lint
npx tsc --noEmit            # typecheck
npx expo-doctor             # diagnose dependency and config issues
npx expo install --fix      # fix incompatible package versions
```

Run lint and typecheck before declaring any task done.

## Navigation & Routing

- Use **Expo Router** for all navigation. Routes live in `app/` — every file there is a screen, `_layout.tsx` files define navigators. Keep non-route code (components, hooks, utils) outside `app/`.
- Import `Link`, `router`, and `useLocalSearchParams` from `expo-router`.
- Docs: https://docs.expo.dev/router/introduction.md

## Building with EAS

Use EAS to build, sign, and submit the app in the cloud (`eas build`, `eas submit`) and to ship over-the-air updates (`eas update`) — no local Xcode or Android Studio required. Run EAS CLI as `bunx eas-cli <command>` in Bun projects, or `npx eas-cli@latest <command>` otherwise; substitute that for bare `eas` in docs examples.
Docs: https://docs.expo.dev/eas/index.md

## Rules

- If `ios/` and `android/` directories do not exist, they are generated (Continuous Native Generation). Never create or edit them by hand — configure native behavior in `app.json` and config plugins.
- Expo Go only includes its bundled native modules. After adding a library with native code, the app needs a development build: `npx expo run:ios|android` locally, or `eas build --profile development`.
- Prefer recommended Expo modules over third-party libraries, and check your available skills before adding dependencies. Docs: https://docs.expo.dev/versions/latest/index.md

## Application architecture

1. Preserve the existing application design.
2. Keep every screen's actual JSX in its route file.
3. Keep each screen's API calls in its route file.
4. Keep each screen's business logic in its route file.
5. Keep each screen's form handling and validation in its route file.
6. Avoid screen-specific wrapper components and section components.
7. Reuse existing UI components that serve multiple screens or provide reusable native interactions.
8. Keep ordinary API fetching in screen effects and handlers.
9. Use the single Axios instance in `api/baseAPI.ts`.
10. Store native JWTs in Expo SecureStore. Web uses the backend's HTTP-only cookie.
11. Keep session restoration in AuthContext and protected routing in the root layout.
12. Use React Context API for shared state.
13. Avoid Redux or additional state management libraries.
14. Keep Context limited to genuinely shared state.
15. Use `useState` for temporary form and screen state.
16. Keep screen data requests outside providers. AuthContext may verify the saved session on startup.
17. Prefer descriptive functions, async/await, and straightforward if/else conditions.
18. Duplicate small pieces of code when they make a screen easier to follow.
19. Long screen files are acceptable.
20. Extract code only when there is real reuse or a framework requirement.
21. Preserve existing native integrations, route paths, and deep links.
22. Preserve backend control of wallet balances, deductions, credits, and transaction status.
23. Keep uncertain financial requests out of automatic retries. Verify with a read-only lookup when the server supplies a reference.
24. Change the design only with explicit permission.
