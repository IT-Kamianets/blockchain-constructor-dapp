#!/usr/bin/env bash
# Starts a one-validator demo chain from blockchain-constructor-chain with RPC and REST open to the
# browser (CORS), then runs the integration spec that sends a coin and a token through the app's
# services with a mnemonic signer in place of Keplr.
#
#   tools/e2e-chain.sh [path/to/blockchain-constructor-chain]   start the chain and run the spec
#   KEEP=1 tools/e2e-chain.sh ...                                 leave the chain running afterwards
#
# Needs Go, jq and curl. Ports (chosen so a chain on the usual ports can keep running):
# RPC 46657, REST 41317, P2P 46656, gRPC 49090; change them with RPC_PORT, REST_PORT, P2P_PORT,
# GRPC_PORT. Stop a kept chain with: pkill -f "$WORK/demod start"
set -euo pipefail
cd "$(dirname "$0")/.."

SRC=${1:-../blockchain-constructor-chain}
WORK=${WORK:-$HOME/.cache/blockchain-constructor-dapp-e2e}
RPC_PORT=${RPC_PORT:-46657}
REST_PORT=${REST_PORT:-41317}
P2P_PORT=${P2P_PORT:-46656}
GRPC_PORT=${GRPC_PORT:-49090}
BIN=$WORK/demod
H=$WORK/home
RPC=http://127.0.0.1:$RPC_PORT
REST=http://127.0.0.1:$REST_PORT

mkdir -p "$WORK"
(cd "$SRC" && go build -o "$BIN" ./cmd/demod)
pkill -f "$BIN start" 2>/dev/null || true
rm -rf "$H"

"$BIN" init node --chain-id demo-local-1 --home "$H" >/dev/null 2>&1
"$BIN" keys add alice --keyring-backend test --home "$H" --output json > "$WORK/alice.json" 2>&1
"$BIN" keys add bob --keyring-backend test --home "$H" --output json > "$WORK/bob.json" 2>&1
ALICE=$(jq -r .address "$WORK/alice.json")
BOB=$(jq -r .address "$WORK/bob.json")
"$BIN" genesis add-genesis-account "$ALICE" 1000000000000udemo --home "$H"
"$BIN" genesis add-genesis-account "$BOB" 1000000000udemo --home "$H"

G=$H/config/genesis.json
jq '
  .app_state.staking.params.bond_denom = "udemo"
  | .app_state.staking.params.key_rotation_fee.denom = "udemo"
  | .app_state.mint.params.mint_denom = "udemo"
  | .app_state.gov.params.min_deposit[0].denom = "udemo"
  | .app_state.gov.params.expedited_min_deposit[0].denom = "udemo"' "$G" > "$G.tmp" && mv "$G.tmp" "$G"
"$BIN" genesis gentx alice 100000000udemo --chain-id demo-local-1 --keyring-backend test --home "$H" >/dev/null 2>&1
"$BIN" genesis collect-gentxs --home "$H" >/dev/null 2>&1
"$BIN" genesis validate "$G" >/dev/null

C=$H/config/config.toml
A=$H/config/app.toml
sed -i "s|^laddr = \"tcp://127.0.0.1:26657\"|laddr = \"tcp://127.0.0.1:$RPC_PORT\"|; s|^laddr = \"tcp://0.0.0.0:26656\"|laddr = \"tcp://127.0.0.1:$P2P_PORT\"|; s|^pprof_laddr = .*|pprof_laddr = \"\"|; s|^timeout_commit = .*|timeout_commit = \"1s\"|; s|^cors_allowed_origins = .*|cors_allowed_origins = [\"*\"]|" "$C"
sed -i "s|^minimum-gas-prices = .*|minimum-gas-prices = \"0.025udemo\"|; s|localhost:9090|127.0.0.1:$GRPC_PORT|; s|0.0.0.0:9090|127.0.0.1:$GRPC_PORT|; s|tcp://localhost:1317|tcp://127.0.0.1:$REST_PORT|; s|tcp://0.0.0.0:1317|tcp://127.0.0.1:$REST_PORT|; s|^enabled-unsafe-cors = .*|enabled-unsafe-cors = true|" "$A"
# Turn the REST API on: the `enable` key inside the [api] section of app.toml.
sed -i '/^\[api\]/,/^\[/{s|^enable = .*|enable = true|}' "$A"

nohup "$BIN" start --home "$H" > "$WORK/node.log" 2>&1 &
for _ in $(seq 1 60); do
  curl -s "$RPC/status" | jq -e '.result.sync_info.latest_block_height | tonumber > 1' >/dev/null 2>&1 && break
  sleep 1
done
curl -sf "$REST/cosmos/base/tendermint/v1beta1/node_info" >/dev/null || { echo "REST is not up on $REST"; exit 1; }
echo "chain up: RPC $RPC, REST $REST, alice $ALICE, bob $BOB"

status=0
CHAIN_E2E_MNEMONIC="$(jq -r .mnemonic "$WORK/alice.json")" CHAIN_E2E_RECIPIENT=$BOB \
  CHAIN_E2E_RPC=$RPC CHAIN_E2E_REST=$REST \
  npx ng test --watch=false --include src/app/feature/chain/chain.integration.spec.ts || status=$?

if [ -z "${KEEP:-}" ]; then
  pkill -f "$BIN start" || true
fi
exit $status
