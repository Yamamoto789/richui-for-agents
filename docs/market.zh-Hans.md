# RichUI · Binance Spot / yfinance

[English](market.en.md) · [繁體中文](market.zh-Hant.md) · [简体中文](market.zh-Hans.md)

在本分支根目录使用 Node 20+ 和 Python 3.10+（macOS 或 Linux）。Binance 仅使用 Python 标准库，只有 Yahoo Finance 需要 pip 安装。

```sh
python3 -m venv .venv
.venv/bin/python -m pip install yfinance==1.9.0
export RICHUI_PYTHON="$PWD/.venv/bin/python"
node skills/rich-ui/scripts/server.mjs --market
```

MCP 客户端的 args 在服务器绝对路径后添加 `--market`，并在服务环境设置 RICHUI_PYTHON 为解释器绝对路径。以下各为一次 `rich_ui_prices` 调用的输入。

```json
{"source":"binance","symbol":"BTCUSDT","locale":"zh-Hans"}
```
```json
{"source":"yfinance","symbol":"AAPL","locale":"zh-Hans"}
```

如需直接生成一次本地 HTML 快照，可改用以下命令。

```sh
printf '%s' '{"source":"binance","symbol":"BTCUSDT","locale":"zh-Hans"}' | .venv/bin/python -I skills/rich-ui/scripts/extensions/market.py | node skills/rich-ui/scripts/render.mjs > prices.html
```

每次只向选定来源查询一个代码。最多 48 笔，以 UTC 标示每根起点，末笔仍可能变化。价差比较相邻两笔，即使中间休市。Yahoo 取五个交易日的正常交易时段，关闭自动调整。不换汇、不轮询，无需账户密钥，无下单功能。Yahoo 数据供个人使用，分享前请确认数据权限。

[Binance](https://developers.binance.com/en/docs/products/spot/rest-api) · [yfinance](https://github.com/ranaroussi/yfinance)
