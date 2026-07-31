import {
  CandlestickSeries,
  ColorType,
  createChart,
  CrosshairMode,
  type IChartApi,
  type ISeriesApi,
  type UTCTimestamp,
} from "lightweight-charts";

export type Candle = {
  open: number;
  high: number;
  low: number;
  close: number;
  timestamp: Date;
};

function sanitizeCandles(data: Candle[]): Candle[] {
  if (data.length <= 1) return data;

  const prices = data.flatMap((c) => [c.open, c.high, c.low, c.close]).sort((a, b) => a - b);
  const q1 = prices[Math.floor(prices.length * 0.25)] ?? prices[0];
  const q3 = prices[Math.floor(prices.length * 0.75)] ?? prices[prices.length - 1];
  const iqr = Math.max(q3 - q1, 1);
  const min = q1 - iqr * 2;
  const max = q3 + iqr * 2;

  const clamp = (value: number) => Math.min(max, Math.max(min, value));

  return data.map((c) => ({
    ...c,
    open: clamp(c.open),
    high: clamp(c.high),
    low: clamp(c.low),
    close: clamp(c.close),
  }));
}

export class ChartManager {
  private candleSeries: ISeriesApi<"Candlestick">;
  private lastUpdateTime = 0;
  private chart: IChartApi;
  private destroyed = false;

  constructor(ref: HTMLElement, initialData: Candle[], layout: { background: string; color: string }) {
    const chart = createChart(ref, {
      autoSize: true,
      crosshair: { mode: CrosshairMode.Normal },
      rightPriceScale: {
        visible: true,
        borderVisible: false,
        autoScale: true,
        scaleMargins: { top: 0.15, bottom: 0.15 },
      },
      timeScale: {
        borderVisible: false,
        timeVisible: true,
        secondsVisible: false,
        rightOffset: 4,
      },
      grid: {
        horzLines: { visible: true, color: "#141414" },
        vertLines: { visible: true, color: "#141414" },
      },
      layout: {
        background: {
          type: ColorType.Solid,
          color: layout.background,
        },
        textColor: layout.color,
      },
    });

    this.chart = chart;
    this.candleSeries = chart.addSeries(CandlestickSeries, {
      upColor: "#3d8f7a",
      downColor: "#9e4a4a",
      borderVisible: false,
      wickUpColor: "#3d8f7a",
      wickDownColor: "#9e4a4a",
    });

    this.setCandles(initialData);
  }

  public setCandles(data: Candle[]) {
    if (this.destroyed) return;

    const candles = sanitizeCandles(data)
      .filter((d) => !Number.isNaN(d.timestamp.getTime()))
      .map((item) => ({
        open: item.open,
        high: item.high,
        low: item.low,
        close: item.close,
        time: Math.floor(item.timestamp.getTime() / 1000) as UTCTimestamp,
      }));

    this.candleSeries.setData(candles);

    if (candles.length > 0) {
      this.chart.timeScale().fitContent();
    }
  }

  public update(updatedPrice: {
    close: number;
    low: number;
    high: number;
    open: number;
    newCandleInitiated?: boolean;
    time?: number;
  }) {
    if (this.destroyed) return;

    if (!this.lastUpdateTime) {
      this.lastUpdateTime = Date.now();
    }

    this.candleSeries.update({
      time: Math.floor(this.lastUpdateTime / 1000) as UTCTimestamp,
      close: updatedPrice.close,
      low: updatedPrice.low,
      high: updatedPrice.high,
      open: updatedPrice.open,
    });

    if (updatedPrice.newCandleInitiated && updatedPrice.time) {
      this.lastUpdateTime = updatedPrice.time;
    }

    this.chart.timeScale().fitContent();
  }

  public destroy() {
    if (this.destroyed) return;
    this.destroyed = true;

    try {
      this.chart.remove();
    } catch {
    }
  }
}
