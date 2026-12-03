import type { Vehicle } from './types.ts'

/** HMRC approved mileage allowance payments. Cars and vans use the 10,000-mile tier. */
export const MILEAGE_TIER = 10_000
export const CAR_HIGH_PENCE = 45
export const CAR_LOW_PENCE = 25
export const MOTORCYCLE_PENCE = 24
export const BICYCLE_PENCE = 20

export interface MileageLike {
  id: string
  date: string
  vehicle: Vehicle
  miles: number
}

export interface MileageAllocation extends MileageLike {
  allowancePence: number
  highMiles: number
  lowMiles: number
}

export function carAllowancePence(miles: number): number {
  const safe = Math.max(0, miles)
  const high = Math.min(safe, MILEAGE_TIER)
  const low = Math.max(0, safe - MILEAGE_TIER)
  return Math.round(high * CAR_HIGH_PENCE + low * CAR_LOW_PENCE)
}

export function flatMileagePence(miles: number, pencePerMile: number): number {
  return Math.round(Math.max(0, miles) * pencePerMile)
}

export function marginalCar(priorMiles: number, newMiles: number): { pence: number; highMiles: number; lowMiles: number } {
  const prior = Math.max(0, priorMiles)
  const added = Math.max(0, newMiles)
  const highMiles = Math.min(added, Math.max(0, MILEAGE_TIER - prior))
  const lowMiles = Math.max(0, added - highMiles)
  const pence = carAllowancePence(prior + added) - carAllowancePence(prior)
  return { pence, highMiles, lowMiles }
}

export function allocateMileage<T extends MileageLike>(trips: T[]): (T & MileageAllocation)[] {
  const sorted = [...trips].sort((a, b) => a.date.localeCompare(b.date) || a.id.localeCompare(b.id))
  let carSoFar = 0
  return sorted.map((trip) => {
    const miles = Math.max(0, trip.miles)
    if (trip.vehicle === 'car') {
      const marginal = marginalCar(carSoFar, miles)
      carSoFar += miles
      return { ...trip, miles, allowancePence: marginal.pence, highMiles: marginal.highMiles, lowMiles: marginal.lowMiles }
    }
    const rate = trip.vehicle === 'motorcycle' ? MOTORCYCLE_PENCE : BICYCLE_PENCE
    return { ...trip, miles, allowancePence: flatMileagePence(miles, rate), highMiles: 0, lowMiles: miles }
  })
}

export function totalMileagePence(trips: MileageLike[]): number {
  return allocateMileage(trips).reduce((sum, trip) => sum + trip.allowancePence, 0)
}

/** Hours of business use per month. Under 25 hours, the flat rate is not available. */
export function homeOfficeMonthlyPence(hoursPerMonth: number): number {
  const hours = Math.max(0, hoursPerMonth)
  if (hours < 25) return 0
  if (hours <= 50) return 1_000
  if (hours <= 100) return 1_800
  return 2_600
}

export function homeOfficeAnnualPence(hoursPerMonth: number, months: number): number {
  const count = Math.min(12, Math.max(0, Math.trunc(months)))
  return homeOfficeMonthlyPence(hoursPerMonth) * count
}
