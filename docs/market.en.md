# RichUI · Binance Spot / yfinance

[English](market.en.md) · [繁體中文](market.zh-Hant.md) · [简体中文](market.zh-Hans.md)

From this checkout on macOS or Linux use Node 20+ and Python 3.10+. Binance uses the Python standard library. The pip step is only for Yahoo Finance.

```sh
python3 -m venv .venv
.venv/bin/python -m pip install yfinance==1.9.0
export RICHUI_PYTHON="$PWD/.venv/bin/python"
node skills/rich-ui/scripts/server.mjs --market
```

For an MCP client add `--market` after the absolute server path in args. Set RICHUI_PYTHON to the absolute interpreter path in the server environment. Call `rich_ui_prices` with one of these inputs.

```json
{"source":"binance","symbol":"BTCUSDT","locale":"en"}
```
```json
{"source":"yfinance","symbol":"AAPL","locale":"en"}
```

For a single local HTML snapshot use the following instead of running the MCP server.

```sh
printf '%s' '{"source":"binance","symbol":"BTCUSDT","locale":"en"}' | .venv/bin/python -I skills/rich-ui/scripts/extensions/market.py | node skills/rich-ui/scripts/render.mjs > prices.html
```

One request sends one symbol to the chosen provider. Up to 48 hourly observations, labeled by UTC bar start. The latest close may still change. The delta compares adjacent observations, including across session gaps. Yahoo uses five trading days of regular hours without automatic adjustment. No FX conversion, polling, credentials or orders. Check data rights before sharing. Yahoo data is intended for personal use.

[Binance](https://developers.binance.com/en/docs/products/spot/rest-api) · [yfinance](https://github.com/ranaroussi/yfinance)
