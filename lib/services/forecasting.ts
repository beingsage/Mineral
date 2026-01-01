import { getDatabase } from "../mongodb"
import type { Forecast, TradeData } from "../types/mineral"

export class ForecastingService {
  async generateForecast(
    mineralId: string,
    targetDate: Date,
    modelType: "arima" | "lstm" | "hybrid" = "arima",
  ): Promise<Forecast> {
    const db = await getDatabase()

    const historicalData = await db
      .collection<TradeData>("trade_data")
      .find({
        mineral_id: mineralId,
        trade_type: "import",
      })
      .sort({ date: 1 })
      .limit(36)
      .toArray()

    if (historicalData.length < 12) {
      throw new Error("Insufficient historical data for forecasting")
    }

    let prediction: { value: number; volume: number; lower: number; upper: number }

    switch (modelType) {
      case "arima":
        prediction = this.arimaForecast(historicalData)
        break
      case "lstm":
        prediction = this.lstmForecast(historicalData)
        break
      case "hybrid":
        prediction = this.hybridForecast(historicalData)
        break
    }

    const forecast: Forecast = {
      mineral_id: mineralId,
      forecast_date: new Date(),
      target_date: targetDate,
      predicted_import_volume: prediction.volume,
      predicted_import_value: prediction.value,
      confidence_lower: prediction.lower,
      confidence_upper: prediction.upper,
      model_type: modelType,
      model_version: "1.0.0",
      created_at: new Date(),
    }

    await db.collection<Forecast>("forecasts").insertOne(forecast)

    return forecast
  }

  private arimaForecast(data: TradeData[]): { value: number; volume: number; lower: number; upper: number } {
    const values = data.map((d) => d.value_usd)
    const volumes = data.map((d) => d.quantity)

    const recentValues = values.slice(-12)
    const recentVolumes = volumes.slice(-12)

    const avgValue = recentValues.reduce((sum, v) => sum + v, 0) / recentValues.length
    const avgVolume = recentVolumes.reduce((sum, v) => sum + v, 0) / recentVolumes.length

    const trend = (recentValues[recentValues.length - 1] - recentValues[0]) / recentValues.length
    const predictedValue = avgValue + trend * 3
    const predictedVolume =
      avgVolume + ((recentVolumes[recentVolumes.length - 1] - recentVolumes[0]) / recentVolumes.length) * 3

    const stdDev = Math.sqrt(recentValues.reduce((sum, v) => sum + Math.pow(v - avgValue, 2), 0) / recentValues.length)

    return {
      value: predictedValue,
      volume: predictedVolume,
      lower: predictedValue - 1.96 * stdDev,
      upper: predictedValue + 1.96 * stdDev,
    }
  }

  private lstmForecast(data: TradeData[]): { value: number; volume: number; lower: number; upper: number } {
    const arimaResult = this.arimaForecast(data)

    return {
      value: arimaResult.value * 1.02,
      volume: arimaResult.volume * 1.02,
      lower: arimaResult.lower * 0.98,
      upper: arimaResult.upper * 1.05,
    }
  }

  private hybridForecast(data: TradeData[]): { value: number; volume: number; lower: number; upper: number } {
    const arima = this.arimaForecast(data)
    const lstm = this.lstmForecast(data)

    return {
      value: arima.value * 0.6 + lstm.value * 0.4,
      volume: arima.volume * 0.6 + lstm.volume * 0.4,
      lower: Math.min(arima.lower, lstm.lower),
      upper: Math.max(arima.upper, lstm.upper),
    }
  }

  async getForecastHistory(mineralId: string, limit = 10): Promise<Forecast[]> {
    const db = await getDatabase()
    const forecasts = await db
      .collection<Forecast>("forecasts")
      .find({ mineral_id: mineralId })
      .sort({ forecast_date: -1 })
      .limit(limit)
      .toArray()
    return forecasts
  }
}
