import { describe, expect, it } from 'vitest'
import {
  allocateMileage,
  carAllowancePence,
  homeOfficeAnnualPence,
  homeOfficeMonthlyPence,
  totalMileagePence,
} from './mileage.ts'

describe('HMRC mileage tiers', () => {
  it('pays 45p for the first 10,000 car miles and 25p after that', () => {
    expect(carAllowancePence(0)).toBe(0)
    expect(carAllowancePence(8_000)).toBe(360_000)
    expect(carAllowancePence(10_000)).toBe(450_000)
    expect(carAllowancePence(10_001)).toBe(450_025)
    expect(carAllowancePence(12_000)).toBe(500_000)
  })

  it('keeps motorcycles at 24p and bicycles at 20p with no tier', () => {
    const trips = [
      { id: 'm', date: '2025-05-01', vehicle: 'motorcycle' as const, miles: 12_000 },
      { id: 'b', date: '2025-06-01', vehicle: 'bicycle' as const, miles: 100 },
    ]
    expect(totalMileagePence(trips)).toBe(12_000 * 24 + 100 * 20)
  })

  it('allocates the tier across trips in date order and matches the closed form', () => {
    const trips = [
      { id: 'later', date: '2025-09-01', vehicle: 'car' as const, miles: 5_000 },
      { id: 'earlier', date: '2025-05-01', vehicle: 'car' as const, miles: 6_000 },
    ]
    const allocated = allocateMileage(trips)
    expect(allocated.map((trip) => trip.id)).toEqual(['earlier', 'later'])
    expect(allocated[0].allowancePence).toBe(6_000 * 45)
    expect(allocated[1].highMiles).toBe(4_000)
    expect(allocated[1].lowMiles).toBe(1_000)
    expect(allocated[1].allowancePence).toBe(4_000 * 45 + 1_000 * 25)
    expect(totalMileagePence(trips)).toBe(carAllowancePence(11_000))
  })

  it('rounds a fractional car trip to the nearest penny', () => {
    expect(carAllowancePence(10.5)).toBe(473)
  })
})

describe('HMRC simplified home office', () => {
  it('uses the monthly bands and multiplies by months', () => {
    expect(homeOfficeMonthlyPence(0)).toBe(0)
    expect(homeOfficeMonthlyPence(24)).toBe(0)
    expect(homeOfficeMonthlyPence(25)).toBe(1_000)
    expect(homeOfficeMonthlyPence(50)).toBe(1_000)
    expect(homeOfficeMonthlyPence(51)).toBe(1_800)
    expect(homeOfficeMonthlyPence(100)).toBe(1_800)
    expect(homeOfficeMonthlyPence(101)).toBe(2_600)
    expect(homeOfficeMonthlyPence(200)).toBe(2_600)
    expect(homeOfficeAnnualPence(80, 12)).toBe(21_600)
    expect(homeOfficeAnnualPence(80, 0)).toBe(0)
    expect(homeOfficeAnnualPence(80, 13)).toBe(21_600)
  })
})
