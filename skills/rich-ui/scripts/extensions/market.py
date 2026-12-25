"""One public, read-only hourly snapshot. No credentials, orders or background polling."""
import json
import math
import re
import sys
from datetime import datetime, timezone
from urllib.request import urlopen


def request(data):
    if not isinstance(data, dict) or set(data) - {'source', 'symbol', 'locale'}:
        raise ValueError('Expected source, symbol and optional locale')
    source, symbol, lang = data.get('source'), data.get('symbol'), data.get('locale', 'en')
    if source not in ('binance', 'yfinance') or lang not in ('en', 'zh-Hant', 'zh-Hans'):
        raise ValueError('Unknown provider or locale')
    pattern = r'[A-Za-z0-9]{3,24}' if source == 'binance' else r'\^?[A-Za-z0-9][A-Za-z0-9.=\-]{0,23}'
    if not isinstance(symbol, str) or not re.fullmatch(pattern, symbol):
        raise ValueError('Invalid single ticker')
    return source, symbol.upper(), lang


def binance(symbol):
    def get(path):
        with urlopen('https://data-api.binance.vision/api/v3/' + path, timeout=10) as res:
            return json.load(res)
    info = get('exchangeInfo?symbol=' + symbol)['symbols'][0]
    if info['symbol'] != symbol or info['status'] != 'TRADING':
        raise ValueError('Inactive symbol')
    bars = get('klines?symbol=' + symbol + '&interval=1h&limit=48')
    return info['quoteAsset'], [(row[0] // 1000, float(row[4])) for row in bars]


def yahoo(symbol):
    import yfinance as yf
    ticker = yf.Ticker(symbol)
    history = ticker.history(period='5d', interval='1h', prepost=False, actions=False,
                             auto_adjust=False, timeout=10)
    if history.empty:
        raise ValueError('No quotes')
    return ticker.history_metadata['currency'], [
        (int(dt.timestamp()), float(price)) for dt, price in history['Close'].dropna().tail(48).items()
    ]


def view(source, symbol, lang, currency, bars, now):
    if not isinstance(currency, str) or not re.fullmatch('[A-Za-z0-9]{1,16}', currency):
        raise ValueError('Missing quote currency')
    if not 2 <= len(bars) <= 48 or any(not math.isfinite(p) for _, p in bars):
        raise ValueError('Insufficient price data')
    if any(a[0] >= b[0] for a, b in zip(bars, bars[1:])) or bars[-1][0] > now + 60:
        raise ValueError('Invalid bar times')
    def stamp(ts):
        return datetime.fromtimestamp(ts, timezone.utc).strftime('%Y-%m-%d %H:%M')
    def tr(en, tc, sc):
        return {'en': en, 'zh-Hant': tc, 'zh-Hans': sc}[lang]
    provider = 'Binance Spot' if source == 'binance' else 'Yahoo Finance · yfinance'
    last, price = bars[-1]
    delta = price - bars[-2][1]
    name = tr('Hour start (UTC)', '小時起點 (UTC)', '小时起点 (UTC)')
    note = tr('May be delayed or incomplete', '可能延遲或尚未收盤', '可能延迟或尚未收盘')
    if now - last > 7200:
        note += tr(' · Bar start >2h ago', ' · 最新一根起點已超過兩小時', ' · 最新一根起点已超过两小时')
    return {'title': symbol + ' · ' + currency, 'locale': lang,
            'description': f"{provider} · {tr('Fetched','擷取','获取')} {stamp(now)} UTC · {note}",
            'blocks': [
                {'type': 'cards', 'items': [
                    {'title': tr('Latest hourly close', '最新小時收盤欄位', '最新小时收盘字段'),
                     'value': f'{price:,.10g} {currency}', 'detail': name + ' · ' + stamp(last)},
                    {'title': tr('Change vs prior bar', '較前一根變動', '较前一根变化'),
                     'value': f'{delta:+,.8g} {currency}'}]},
                {'type': 'line', 'unit': ' ' + currency, 'title': name,
                 'labels': [stamp(t)[5:] for t, _ in bars], 'values': [p for _, p in bars]},
                {'type': 'table', 'columns': [name, tr('Close', '收盤價', '收盘价') + ' · ' + currency],
                 'rows': [[stamp(t), f'{p:.10g}'] for t, p in reversed(bars)]}]}


if __name__ == '__main__':
    try:
        provider, ticker, locale = request(json.load(sys.stdin))
        unit, series = (binance if provider == 'binance' else yahoo)(ticker)
        print(json.dumps(view(provider, ticker, locale, unit, series, datetime.now(timezone.utc).timestamp()),
                         ensure_ascii=False, allow_nan=False))
    except Exception as error:
        sys.exit('Market data unavailable: ' + type(error).__name__)
