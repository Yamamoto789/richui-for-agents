## Financial exhibits

- Use market for prices and financial series, independently of the optional --market connector. Supply kind, 2–240 ordered labels and aligned values. Give linked charts identical labels and the same sync key. Use layout "columns" for paired exhibits and density "compact" for tight reports.
- candlestick requires open, high, low and closes in values, optional volume. price, drawdown (nonpositive), volatility (nonnegative), yieldCurve (tenors in order) and valuation (lower and upper bands) can include named comparison series. For events use [{index,label,detail?}] with zero-based index. Never infer causation from their timing.
- Supply precomputed data. Disclose sources, dates, adjustments, currency and rolling window. correlation uses 2–6 labels and matching named series, symmetric in [-1,1] with ones on the diagonal.
- format accepts digits 0–8, sign auto/always/accounting, and currency (USD, etc.) or suffix (%, bp, ×). A suffix does not scale values. For tables use columnFormat with one entry per column, {} for text and plain decimal strings for numbers.
