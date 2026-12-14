import type {
  CampaignStage,
  ChannelCode,
  CountryCode,
  IndustryCode,
  RegionCode,
  RuntimeContext,
  RuntimeContextInput,
  UserStateCode,
} from '../types.ts';
import { hashObject } from '../utils/hash.ts';

export const COUNTRY_TO_REGION: Record<
  Exclude<CountryCode, 'GLOBAL'>,
  Exclude<RegionCode, 'global'>
> = {
  US: 'na',
  UK: 'eu',
  JP: 'apac',
  ID: 'apac',
  SG: 'apac',
};

export const ALL_COUNTRIES: readonly Exclude<CountryCode, 'GLOBAL'>[] = [
  'US',
  'UK',
  'JP',
  'ID',
  'SG',
];

export const ALL_CHANNELS: readonly ChannelCode[] = ['app', 'web'];

export const ALL_INDUSTRIES: readonly IndustryCode[] = [
  'retail',
  'digital_goods',
  'b2b',
];

export const ALL_USER_STATES: readonly UserStateCode[] = [
  'anonymous',
  'member',
  'vip',
];

export const ALL_CAMPAIGN_STAGES: readonly CampaignStage[] = [
  'baseline',
  'flash_sale',
  'holiday',
];

/**
 * Resolves inbound request dimensions ONCE into an immutable, hashed RuntimeContext.
 * Downstream domain code consumes this resolved context + typed cell snapshots rather than
 * re-evaluating raw country/channel/user conditionals independently.
 */
export function resolveRuntimeContext(input: RuntimeContextInput): RuntimeContext {
  const region = COUNTRY_TO_REGION[input.country];
  const normalized = {
    region,
    country: input.country,
    industry: input.industry ?? 'retail',
    channel: input.channel,
    user_state: input.user_state ?? 'anonymous',
    campaign_stage: input.campaign_stage ?? 'baseline',
  } as const;

  const context_hash = hashObject(normalized);
  return Object.freeze({
    ...normalized,
    context_hash,
  });
}

export function buildStandardMatrixContexts(options?: {
  industries?: readonly IndustryCode[];
  user_states?: readonly UserStateCode[];
  campaign_stage?: CampaignStage;
}): RuntimeContext[] {
  const industries = options?.industries ?? ['retail'];
  const userStates = options?.user_states ?? ['anonymous'];
  const campaignStage = options?.campaign_stage ?? 'baseline';

  const contexts: RuntimeContext[] = [];
  for (const country of ALL_COUNTRIES) {
    for (const industry of industries) {
      for (const channel of ALL_CHANNELS) {
        for (const user_state of userStates) {
          contexts.push(
            resolveRuntimeContext({
              country,
              industry,
              channel,
              user_state,
              campaign_stage: campaignStage,
            }),
          );
        }
      }
    }
  }
  return contexts;
}
