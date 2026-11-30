import type { Area } from "./data";

/** Published KOM rates only. A missing cell never becomes an endpoint or a zero-valued mark. */
export function taxDistribution(areas: Area[]) {
  const published = areas.flatMap((area) => area.tax.KOM === null ? [] : [{ area, rate: area.tax.KOM }]);
  const missing = areas.filter((area) => area.tax.KOM === null);
  if (!published.length) return { published, missing, range: null };
  const min = Math.min(...published.map(({ rate }) => rate));
  const max = Math.max(...published.map(({ rate }) => rate));
  return {
    published,
    missing,
    range: {
      min,
      max,
      lowest: published.filter(({ rate }) => rate === min).map(({ area }) => area),
      highest: published.filter(({ rate }) => rate === max).map(({ area }) => area),
    },
  };
}
