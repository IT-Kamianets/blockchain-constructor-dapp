# Agent guide

This repository is **blockchain-constructor-dapp**, the dApp constructor of the
[IT Kamianets Chain Framework](https://chain.itkamianets.com/constructors/dapp): an Angular starter
that is already connected to a chain built with the framework. It connects a browser wallet (Keplr),
shows balances and sends coins and tokens through
[blockchain-client](https://github.com/IT-Kamianets/blockchain-client). It has no product of its
own: a team clones it and builds a shop, a marketplace, a token page or a game front end on top.

It follows the App ITKP rules (kind: **site**, prerendered; no backend) and the conventions of the
ITKP Angular sites (chain.itkamianets.com).

## Quick reference

- Stack: Angular 22, TypeScript 6, SSR prerendering (`outputMode: static`), Tailwind CSS 4, SCSS,
  `@wawjs/ngx-core`, `@wawjs/ngx-translate`, `@wawjs/ngx-ui`, Signal Forms, Vitest.
- Chain access: `@wawjs/blockchain-client` (CosmJS 0.39 underneath). Until it is on npm it comes from
  GitHub at a pinned commit (see README, "blockchain-client from GitHub").
- Commands: `npm start`, `npm run build` (prerender into `dist/dapp/browser`), `npm test`,
  `npm run lint` (type check of app and specs, and no em dash anywhere),
  `tools/e2e-chain.sh` (starts a demo chain and sends a coin and a token through the services).
- Deploy: `.github/workflows/deploy.yml` builds on every push to `master` and publishes
  `dist/dapp/browser` to the `gh-pages` branch. No tags, no releases.

## Where things are

| Path | What |
|---|---|
| `src/data/chain/chain.json` | The chain: ID, name, prefix, native coin. The file `blockchain-chain site` writes into `docs/chain.json` of a chain repository |
| `src/environments/` | One file per network (`environment.ts` local, `.testnet.ts`, `.mainnet.ts`): RPC, REST, chain ID override, explorer link, languages |
| `src/app/feature/chain/chain.data.ts` | chain.json plus the network's endpoints as blockchain-client `ChainInfo`. Imports no runtime code from blockchain-client (keeps CosmJS out of the initial bundle) |
| `src/app/feature/chain/chain-client.service.ts` | blockchain-client: read-only client, signing client from the wallet, balances, send |
| `src/app/feature/chain/wallet.service.ts` | Keplr: suggest the chain, connect, account change event, disconnect, reconnect after reload |
| `src/app/feature/chain/chain.api.ts` | REST reads (node status) |
| `src/app/feature/chain/chain.utils.ts` | Pure functions: balances for display, address and amount validation, coins in base units |
| `src/app/pages/wallet/` | The wallet page: the starting point; product pages go next to it in `src/app/pages/` |
| `src/i18n/ua.json` | Ukrainian; English strings are the keys |

## What to build first

1. Point the app at your chain: replace `src/data/chain/chain.json`, set the endpoints in
   `src/environments/`, rename (README, "Rename it for your chain").
2. Connect a wallet on the local chain and send a test transaction.
3. Add your product's pages under `src/app/pages/<page>/` and their logic under
   `src/app/feature/<feature>/`. Pages render; they do not call the chain directly.
4. For token, identity or rewards screens, use `client.token`, `client.identity` and
   `client.rewards` of blockchain-client through a method on `ChainClientService` (or a service of
   your feature that injects it), never a second CosmJS setup.

## Rules for keys and signing

- **The wallet signs, always.** Never put a mnemonic, a private key or a signing secret into this
  app, its environments or its build: everything here ships to every browser. Tests use
  `signerFromMnemonic` with a test key only, in `*.spec.ts`.
- Every transaction goes through `ChainClientService` with the wallet's signer
  (`getOfflineSignerAuto`, so a Ledger signs Amino JSON; blockchain-client brings the converters).
- Fees are estimated by simulation and paid in the native coin at the chain's gas price; the wallet
  shows them before the user approves.
- Amounts are strings and `bigint` only (`toBase`, `toDisplay`), never floating point.
- Validate addresses with the chain prefix (`recipientError`) and amounts against the balance and
  the unit's decimals (`amountError`) before asking the wallet to sign.
- Show the transaction hash and result, and the chain's error text when it rejects a transaction.

## Rules for code

- Browser-only work (wallet, chain connections, `localStorage`, `window`) runs only in the browser:
  in `afterNextRender`, event handlers or guarded by `isPlatformBrowser`. Prerendering must never
  open a connection.
- Keep CosmJS and blockchain-client out of the initial bundle: import them only from files that
  lazy routes use.
- Standalone components, `inject()`, signals, native control flow, `@Service()` for root services,
  Signal Forms (`@angular/forms/signals`) for every form, no explicit `OnPush`.
- Every visible string is translatable: English is the key, add the Ukrainian entry to
  `src/i18n/ua.json` in the same change.
- Never use the em dash, in any language (`npm run lint` fails on one).
- Tests: Vitest specs next to the file they test; mock Keplr with `KEPLR` and blockchain-client with
  `CHAIN_CLIENT_FACTORY` (see `chain.mocks.ts`).
- Commits: plain messages, no AI attribution trailers. Commit and push; releases are the owner's.
