import { getDatabase } from "../mongodb"

// Feature 2: End-to-End Uncertainty Propagation
export interface UncertaintyMetrics {
  source: "raw_data" | "feature_engineering" | "model" | "scenario"
  entity_id: string
  mean: number
  std_dev: number
  percentile_5: number
  percentile_25: number
  percentile_50: number
  percentile_75: number
  percentile_95: number
  confidence_interval_95: [number, number]
  monte_carlo_samples: number
  propagated_from?: string[]
  created_at: Date
}

export class UncertaintyPropagationService {
  async propagateUncertainty(
    mineralId: string,
    baseValue: number,
    baseStdDev: number,
    transformations: Array<{ type: string; params: any }> | undefined = [],
    samples = 10000,
  ): Promise<UncertaintyMetrics> {
    const db = await getDatabase()

    // Generate Monte Carlo samples from normal distribution
    const monteCarlo = this.generateNormalSamples(baseValue, baseStdDev, samples)

    // Apply transformations to propagate uncertainty (defensive: ensure array)
    const tx = Array.isArray(transformations) ? transformations : []
    let propagatedSamples = monteCarlo
    for (const transform of tx) {
      propagatedSamples = this.applyTransformation(propagatedSamples, transform)
    }

    // Calculate statistics
    propagatedSamples.sort((a, b) => a - b)

    const n = propagatedSamples.length || 1
    const mean = propagatedSamples.reduce((a, b) => a + b, 0) / n
    const variance = propagatedSamples.reduce((sum, v) => sum + Math.pow(v - mean, 2), 0) / n
    const stdDev = Math.sqrt(variance)

    const metrics: UncertaintyMetrics = {
      source: "model",
      entity_id: mineralId,
      mean,
      std_dev: stdDev,
      percentile_5: propagatedSamples[Math.floor(samples * 0.05)],
      percentile_25: propagatedSamples[Math.floor(samples * 0.25)],
      percentile_50: propagatedSamples[Math.floor(samples * 0.5)],
      percentile_75: propagatedSamples[Math.floor(samples * 0.75)],
      percentile_95: propagatedSamples[Math.floor(samples * 0.95)],
      confidence_interval_95: [
        propagatedSamples[Math.floor(samples * 0.025)],
        propagatedSamples[Math.floor(samples * 0.975)],
      ],
      monte_carlo_samples: n,
      created_at: new Date(),
    }

    await db.collection<UncertaintyMetrics>("uncertainty_metrics").insertOne(metrics)

    return metrics
  }

  private generateNormalSamples(mean: number, stdDev: number, count: number): number[] {
    const samples: number[] = []

    // Box-Muller transform for normal distribution
    for (let i = 0; i < count; i += 2) {
      const u1 = Math.random()
      const u2 = Math.random()

      const z0 = Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2)
      const z1 = Math.sqrt(-2 * Math.log(u1)) * Math.sin(2 * Math.PI * u2)

      samples.push(mean + z0 * stdDev)
      if (samples.length < count) samples.push(mean + z1 * stdDev)
    }

    return samples
  }

  private applyTransformation(samples: number[], transform: { type: string; params: any }): number[] {
    switch (transform.type) {
      case "multiply":
        return samples.map((s) => s * transform.params.factor)
      case "add":
        return samples.map((s) => s + transform.params.value)
      case "growth":
        return samples.map((s) => s * (1 + transform.params.rate))
      case "shock":
        return samples.map((s) => s * (1 - transform.params.impact))
      default:
        return samples
    }
  }

  async calculateBayesianPosterior(
    priorMean: number,
    priorStd: number,
    observedData: number[],
  ): Promise<{ posteriorMean: number; posteriorStd: number }> {
    const n = observedData.length
    const dataMean = observedData.reduce((a, b) => a + b, 0) / n
    const dataVariance = observedData.reduce((sum, v) => sum + Math.pow(v - dataMean, 2), 0) / n

    // Bayesian update with normal-normal conjugate prior
    const priorPrecision = 1 / (priorStd * priorStd)
    const dataPrecision = n / dataVariance

    const posteriorPrecision = priorPrecision + dataPrecision
    const posteriorMean = (priorPrecision * priorMean + dataPrecision * dataMean) / posteriorPrecision
    const posteriorStd = Math.sqrt(1 / posteriorPrecision)

    return { posteriorMean, posteriorStd }
  }
}
