# RichUI · Binance Spot / yfinance

[English](market.en.md) · [繁體中文](market.zh-Hant.md) · [简体中文](market.zh-Hans.md)

在 2.13.0 原始碼根目錄用 Node 20+ 執行 `node skills/rich-ui/scripts/server.mjs --market` 即可查 Binance。公開版 2.0.0 兩種來源仍需要 Python。企業代理環境可設定 HTTPS 代理、Python 3.10+ 及 `RICHUI_BINANCE=python`，或在支援環境代理的 Node 啟動前設定 `NODE_USE_ENV_PROXY=1`。原生路徑遇不支援的代理設定會停止請求。企業 CA 須在啟動前配置。

**選配 Yahoo Finance**（macOS/Linux，Python 3.10+）。請使用虛擬環境，因為 Python 隔離模式會忽略使用者套件目錄。

```sh
python3 -m venv .venv
.venv/bin/python -m pip install yfinance==1.9.0
export RICHUI_PYTHON="$PWD/.venv/bin/python"
node skills/rich-ui/scripts/server.mjs --market
```

`--market` · `rich_ui_prices` — 只有 Python 介面需要將 RICHUI_PYTHON 設為直譯器絕對路徑。

```json
{"source":"binance","symbol":"BTCUSDT","locale":"zh-Hant"}
```
```json
{"source":"yfinance","symbol":"AAPL","locale":"zh-Hant"}
```

若要直接產生一次本機 HTML 快照，可改用以下指令。

```sh
node --input-type=module -e "import {binance} from './skills/rich-ui/scripts/extensions/binance.mjs'; console.log(JSON.stringify(await binance({source:'binance',symbol:'BTCUSDT',locale:'zh-Hant'})))" | node skills/rich-ui/scripts/render.mjs > prices.html
```

每次只向選定來源查詢一個代碼。最多 48 筆，以 UTC 標示每根起點，末筆仍可能變動。價差比較相鄰兩筆，即使中間休市。Yahoo 取五個交易日的正常交易時段，關閉自動調整。不換匯、不輪詢，不需帳戶金鑰，無下單功能。Yahoo 資料供個人使用，分享前請確認資料權限。

[Binance](https://developers.binance.com/en/docs/products/spot/rest-api) · [yfinance](https://github.com/ranaroussi/yfinance)
