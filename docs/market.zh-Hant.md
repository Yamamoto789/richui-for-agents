# RichUI · Binance Spot / yfinance

[English](market.en.md) · [繁體中文](market.zh-Hant.md) · [简体中文](market.zh-Hans.md)

在本分支根目錄使用 Node 20+ 和 Python 3.10+（macOS 或 Linux）。Binance 僅用 Python 標準函式庫，只有 Yahoo Finance 需要 pip 安裝。

```sh
python3 -m venv .venv
.venv/bin/python -m pip install yfinance==1.9.0
export RICHUI_PYTHON="$PWD/.venv/bin/python"
node skills/rich-ui/scripts/server.mjs --market
```

MCP 客戶端的 args 在伺服器絕對路徑後加 `--market`，並在服務環境設定 RICHUI_PYTHON 為直譯器絕對路徑。以下各為一次 `rich_ui_prices` 呼叫的輸入。

```json
{"source":"binance","symbol":"BTCUSDT","locale":"zh-Hant"}
```
```json
{"source":"yfinance","symbol":"AAPL","locale":"zh-Hant"}
```

若要直接產生一次本機 HTML 快照，可改用以下指令。

```sh
printf '%s' '{"source":"binance","symbol":"BTCUSDT","locale":"zh-Hant"}' | .venv/bin/python -I skills/rich-ui/scripts/extensions/market.py | node skills/rich-ui/scripts/render.mjs > prices.html
```

每次只向選定來源查詢一個代碼。最多 48 筆，以 UTC 標示每根起點，末筆仍可能變動。價差比較相鄰兩筆，即使中間休市。Yahoo 取五個交易日的正常交易時段，關閉自動調整。不換匯、不輪詢，不需帳戶金鑰，無下單功能。Yahoo 資料供個人使用，分享前請確認資料權限。

[Binance](https://developers.binance.com/en/docs/products/spot/rest-api) · [yfinance](https://github.com/ranaroussi/yfinance)
