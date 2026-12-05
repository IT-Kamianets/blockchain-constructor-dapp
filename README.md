# blockchain-constructor-dapp

The dApp starter of the [IT Kamianets Chain Framework](https://chain.itkamianets.com/constructors/dapp):
an Angular 22 app, prerendered like the ITKP sites, that is already connected to a chain built with
the framework. It connects a browser wallet (Keplr), shows the balances of the native coin and of
tokens in display units, and sends coins and tokens through
[blockchain-client](https://github.com/IT-Kamianets/blockchain-client), showing the transaction hash
and result. It has no backend and deploys to GitHub Pages.

It has no product of its own: clone it and build a shop, a marketplace, a token page or the web
front end of a game on top of the wallet page. Read [AGENTS.md](AGENTS.md) before you change it.

## Run it against the local demo chain

You need Node.js 24 or later, and for the chain Go and the
[Sovereign chain constructor](https://github.com/IT-Kamianets/blockchain-constructor-chain).

1. Start the demo chain with the browser allowed to call it (CORS):

   ```bash
   KEEP=1 tools/e2e-chain.sh ../blockchain-constructor-chain
   ```

   It builds `demod`, starts one validator on RPC `http://127.0.0.1:46657` and REST
   `http://127.0.0.1:41317`, funds `alice` and `bob` (keys and mnemonics in
   `~/.cache/blockchain-constructor-dapp-e2e/`), runs the integration test and leaves the chain
   running. Stop it with `pkill -f blockchain-constructor-dapp-e2e/demod`.

   With your own node instead (`make serve` in the chain repository, ports 26657 and 1317), open it
   to the browser: `cors_allowed_origins = ["*"]` in `config.toml`, and in `app.toml` the `[api]`
   section with `enable = true` and `enabled-unsafe-cors = true`. Do this on local and test nodes
   only.

2. Point `src/environments/environment.ts` at the node (`rpc`, `rest`). It defaults to the usual
   ports 26657 and 1317.

3. Install and start:

   ```bash
   npm install
   npm start
   ```

   Open http://localhost:4200, click **Connect Keplr**, approve adding the chain, and send a coin or
   a token. To fund your Keplr account, send to it from `alice` with
   `~/.cache/blockchain-constructor-dapp-e2e/demod tx bank send alice <address> 10000000udemo --keyring-backend test --home ~/.cache/blockchain-constructor-dapp-e2e/home --node http://127.0.0.1:46657 --chain-id demo-local-1 --fees 5000udemo`.
   Without a wallet, **View** shows the balances of any address.

## Point it at another chain

- **chain.json**: replace `src/data/chain/chain.json` with your chain's own file. `make site` in a
  chain repository built from the constructor writes it into `docs/chain.json` (chain ID, name,
  description, prefix, coin with base, display and exponent, RPC, REST, gas price). The app reads
  the coin, prefix and name from it at build time.
- **environments**: one file per network in `src/environments/`. `environment.ts` is the local
  network and the default build; `environment.testnet.ts` and `environment.mainnet.ts` override the
  chain ID, RPC, REST and the explorer link. Build them with `npm run build:testnet` and
  `npm run build:mainnet`. Only public values belong here.
- The wallet adds the chain from the same data (`walletChainInfo` of blockchain-client), so Keplr and
  the app always agree.

## Rename it for your chain

1. Copy the repository under your app's name and set `origin` to your repository.
2. Replace `src/data/chain/chain.json` (above) and set the endpoints in `src/environments/`.
3. Change the names: `name` in `package.json`; the page title and description in
   `src/index.html` and `src/app/app.config.ts` (they use the chain name from chain.json, Ukrainian
   by default); `src/assets/favicon.png` and `src/assets/logo-144.png`.
4. Add your product's pages under `src/app/pages/` and their logic under `src/app/feature/`.

## Deploy

`.github/workflows/deploy.yml` runs on every push to `master`: lint, unit tests, prerendered build,
then it publishes `dist/dapp/browser` to the `gh-pages` branch (with `404.html` and `.nojekyll`). In
the repository settings, turn on GitHub Pages from the `gh-pages` branch. The app is served under
`/<repository>/`; with your own domain add a `CNAME` file and set the repository variable
`BASE_HREF` to `/`.

The published app talks to the endpoints of the build's environment, so a public page needs public
RPC and REST endpoints that allow its origin (CORS).

## Development

```bash
npm start              # dev server on http://localhost:4200
npm run build          # prerendered build into dist/dapp/browser
npm test               # unit tests (Vitest): services with Keplr and blockchain-client mocked
npm run lint           # type check of app and specs, no em dash
tools/e2e-chain.sh     # demo chain + integration test: a coin and a token sent through the services
```

### blockchain-client from GitHub

`@wawjs/blockchain-client` is not on npm yet, so `package.json` takes it from GitHub at a pinned
commit. Its repository does not commit `dist/` and has no `prepare` script yet, so a GitHub install
contains no built code and the build fails with "Could not resolve @wawjs/blockchain-client".
Until blockchain-client adds `"prepare": "npm run build"` (or is published to npm), build it next to
this repository and copy the output in after `npm install`:

```bash
(cd ../blockchain-client && npm ci && npm run build)
cp -r ../blockchain-client/dist node_modules/@wawjs/blockchain-client/
```

The deploy workflow needs the same fix upstream before it can build.

## License

MIT
