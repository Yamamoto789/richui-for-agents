# RichUI · Binance Spot / yfinance

[English](market.en.md) · [繁體中文](market.zh-Hant.md) · [简体中文](market.zh-Hans.md)

在 2.15.1 源码根目录用 Node 20+ 执行 `node skills/rich-ui/scripts/server.mjs --market` 即可查询 Binance。公开版 2.0.0 两种来源仍需要 Python。企业代理环境可设置 HTTPS 代理、Python 3.10+ 和 `RICHUI_BINANCE=python`，或在支持环境代理的 Node 启动前设置 `NODE_USE_ENV_PROXY=1`。原生路径遇不支持的代理设置会停止请求。企业 CA 须在启动前配置。

**可选 Yahoo Finance**（macOS/Linux，Python 3.10+）。请使用虚拟环境，因为 Python 隔离模式会忽略用户包目录。

```sh
python3 -m venv .venv
.venv/bin/python -m pip install yfinance==1.9.0
export RICHUI_PYTHON="$PWD/.venv/bin/python"
node skills/rich-ui/scripts/server.mjs --market
```

`--market` · `rich_ui_prices` — 只有 Python 接口需要将 RICHUI_PYTHON 设为解释器绝对路径。

```json
{"source":"binance","symbol":"BTCUSDT","locale":"zh-Hans"}
```
```json
{"source":"yfinance","symbol":"AAPL","locale":"zh-Hans"}
```

如需直接生成一次本地 HTML 快照，可改用以下命令。

```sh
node --input-type=module -e "import {binance} from './skills/rich-ui/scripts/extensions/binance.mjs'; console.log(JSON.stringify(await binance({source:'binance',symbol:'BTCUSDT',locale:'zh-Hans'})))" | node skills/rich-ui/scripts/render.mjs > prices.html
```

每次只向选定来源查询一个代码。最多 48 笔，以 UTC 标示每根起点，末笔仍可能变化。价差比较相邻两笔，即使中间休市。Yahoo 取五个交易日的正常交易时段，关闭自动调整。不换汇、不轮询，无需账户密钥，无下单功能。Yahoo 数据供个人使用，分享前请确认数据权限。

[Binance](https://developers.binance.com/en/docs/products/spot/rest-api) · [yfinance](https://github.com/ranaroussi/yfinance)
