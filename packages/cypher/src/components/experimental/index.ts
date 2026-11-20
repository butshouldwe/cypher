/*
 * Experimental — the Relax booking primitives. Built for the Priceline ×
 * Cypher benchmark (experiments/relax); modeled on real pcln-graph schema
 * shapes. Namespaced under /experimental so they're clearly not core.
 */
export { PriceAnatomy, type PriceAnatomyProps, type Money } from './price-anatomy';
export { priceAnatomy, type PriceAnatomyVariants } from './price-anatomy.variants';
export { ReviewScorecard, type ReviewScorecardProps, type ReviewScore } from './review-scorecard';
export { DealBadge, type DealBadgeProps } from './deal-badge';
export { ValueVerdict, type ValueVerdictProps } from './value-verdict';
export { StayCard, type StayCardProps } from './stay-card';
export { ComparisonBout, type ComparisonBoutProps, type BoutContender } from './comparison-bout';
