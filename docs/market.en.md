# RichUI · Binance Spot / yfinance

[English](market.en.md) · [繁體中文](market.zh-Hant.md) · [简体中文](market.zh-Hans.md)

From the 2.15.0 checkout run `node skills/rich-ui/scripts/server.mjs --market` with Node 20+ for Binance. Published 2.0.0 still requires Python for both providers. For proxy environments use an HTTPS proxy with `RICHUI_BINANCE=python` and Python 3.10+ or configure supported Node environment proxies at startup with `NODE_USE_ENV_PROXY=1`. Unhandled proxy settings stop the native request. Configure enterprise CA trust before starting the host.

**Optional Yahoo Finance setup** (macOS/Linux, Python 3.10+). Use a virtual environment because Python isolated mode ignores user site packages.

```sh
python3 -m venv .venv
.venv/bin/python -m pip install yfinance==1.9.0
export RICHUI_PYTHON="$PWD/.venv/bin/python"
node skills/rich-ui/scripts/server.mjs --market
```

`--market` · `rich_ui_prices` — Only Python adapters need RICHUI_PYTHON set to the absolute interpreter path.

```json
{"source":"binance","symbol":"BTCUSDT","locale":"en"}
```
```json
{"source":"yfinance","symbol":"AAPL","locale":"en"}
```

For a single local HTML snapshot use the following instead of running the MCP server.

```sh
node --input-type=module -e "import {binance} from './skills/rich-ui/scripts/extensions/binance.mjs'; console.log(JSON.stringify(await binance({source:'binance',symbol:'BTCUSDT',locale:'en'})))" | node skills/rich-ui/scripts/render.mjs > prices.html
```

One request sends one symbol to the chosen provider. Up to 48 hourly observations, labeled by UTC bar start. The latest close may still change. The delta compares adjacent observations, including across session gaps. Yahoo uses five trading days of regular hours without automatic adjustment. No FX conversion, polling, credentials or orders. Check data rights before sharing. Yahoo data is intended for personal use.

[Binance](https://developers.binance.com/en/docs/products/spot/rest-api) · [yfinance](https://github.com/ranaroussi/yfinance)
