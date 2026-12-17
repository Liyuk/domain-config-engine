import type {
  BlastRadius,
  ConfigLayer,
  ConfigSchemaKey,
  ConfigValue,
  DomainName,
  RiskTier,
} from '../types.ts';

export class RegistryError extends Error {
  readonly code: string;
  constructor(code: string, message: string) {
    super(message);
    this.name = 'RegistryError';
    this.code = code;
  }
}

export const CONFIG_LAYERS: readonly ConfigLayer[] = [
  'capability',
  'business_policy',
  'presentation',
  'orchestration',
];

export const PRIMARY_DOMAINS: readonly DomainName[] = [
  'trade',
  'marketing',
  'funds',
  'commission',
];

export const BUSINESS_DOMAINS: readonly DomainName[] = [
  'trade',
  'marketing',
  'funds',
  'commission',
  'operations',
  'commerce',
  'search',
  'growth',
  'content',
];

export function deriveRiskTier(
  blastRadius: BlastRadius,
  explicitTier?: RiskTier,
): RiskTier {
  const rank: Record<RiskTier, number> = {
    low: 1,
    medium: 2,
    high: 3,
    critical: 4,
  };
  let minimum: RiskTier = 'low';
  if (
    blastRadius === 'money' ||
    blastRadius === 'safety' ||
    blastRadius === 'privacy'
  ) {
    minimum = 'critical';
  } else if (
    blastRadius === 'entitlement' ||
    blastRadius === 'high_traffic'
  ) {
    minimum = 'high';
  }
  if (!explicitTier) return minimum;
  return rank[explicitTier] >= rank[minimum] ? explicitTier : minimum;
}

export function isValueTypeCompatible(
  value: ConfigValue,
  expectedType: ConfigSchemaKey['value_type'],
): boolean {
  switch (expectedType) {
    case 'boolean':
      return typeof value === 'boolean';
    case 'string':
      return typeof value === 'string';
    case 'number':
      return typeof value === 'number' && Number.isFinite(value);
    case 'string_array':
    case 'stage_list':
      return (
        Array.isArray(value) &&
        value.every((entry) => typeof entry === 'string' && entry.length > 0)
      );
  }
}

export class LayerRegistry {
  private readonly schemas = new Map<string, ConfigSchemaKey>();

  constructor(initialSchemas: readonly ConfigSchemaKey[] = []) {
    for (const schema of initialSchemas) {
      this.register(schema);
    }
  }

  register(schema: ConfigSchemaKey): ConfigSchemaKey {
    if (!schema.key || !schema.key.includes('.')) {
      throw new RegistryError(
        'INVALID_KEY',
        `Schema key "${schema.key}" must be namespaced (e.g. commerce.checkout.currency).`,
      );
    }
    if (!CONFIG_LAYERS.includes(schema.layer)) {
      throw new RegistryError(
        'INVALID_LAYER',
        `Unknown layer "${String(schema.layer)}" for key "${schema.key}".`,
      );
    }
    if (!BUSINESS_DOMAINS.includes(schema.owning_domain)) {
      throw new RegistryError(
        'INVALID_DOMAIN',
        `Unknown owning_domain "${String(schema.owning_domain)}" for key "${schema.key}".`,
      );
    }
    if (!schema.owner || schema.owner.trim().length === 0) {
      throw new RegistryError(
        'MISSING_OWNER',
        `Schema key "${schema.key}" must declare an explicit owner.`,
      );
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(schema.ttl_or_review_date)) {
      throw new RegistryError(
        'INVALID_TTL',
        `Schema key "${schema.key}" must declare ttl_or_review_date as YYYY-MM-DD.`,
      );
    }
    if (!isValueTypeCompatible(schema.default_value, schema.value_type)) {
      throw new RegistryError(
        'INVALID_DEFAULT_TYPE',
        `Default value for "${schema.key}" does not match declared value_type "${schema.value_type}".`,
      );
    }

    // Layer isolation invariants
    if (schema.layer === 'capability' && schema.value_type !== 'boolean') {
      throw new RegistryError(
        'CAPABILITY_NOT_BOOLEAN',
        `Capability layer key "${schema.key}" must have value_type "boolean" (answers enablement only).`,
      );
    }
    if (schema.layer === 'orchestration' && schema.value_type !== 'stage_list') {
      throw new RegistryError(
        'ORCHESTRATION_NOT_STAGE_LIST',
        `Orchestration layer key "${schema.key}" must have value_type "stage_list".`,
      );
    }
    if (
      schema.layer === 'presentation' &&
      /(price_formula|settlement_math|inventory_deduct|refund_calc|entitlement_grant)/i.test(
        schema.key,
      )
    ) {
      throw new RegistryError(
        'PRESENTATION_SHADOW_TX_KEY',
        `Presentation layer key "${schema.key}" cannot represent transaction/pricing/entitlement math.`,
      );
    }
    if (schema.merge_strategy === 'locked_floor') {
      if (
        schema.value_type === 'number' &&
        typeof schema.floor_value !== 'number'
      ) {
        throw new RegistryError(
          'MISSING_FLOOR_VALUE',
          `locked_floor numeric key "${schema.key}" requires an explicit floor_value.`,
        );
      }
      if (
        schema.value_type === 'string_array' &&
        (!schema.floor_items || schema.floor_items.length === 0)
      ) {
        throw new RegistryError(
          'MISSING_FLOOR_ITEMS',
          `locked_floor array key "${schema.key}" requires non-empty floor_items.`,
        );
      }
    }

    const normalized: ConfigSchemaKey = {
      ...schema,
      risk_tier: deriveRiskTier(schema.blast_radius, schema.risk_tier),
    };
    this.schemas.set(normalized.key, normalized);
    return normalized;
  }

  has(key: string): boolean {
    return this.schemas.has(key);
  }

  get(key: string): ConfigSchemaKey | undefined {
    return this.schemas.get(key);
  }

  getOrThrow(key: string): ConfigSchemaKey {
    const found = this.schemas.get(key);
    if (!found) {
      throw new RegistryError(
        'UNREGISTERED_KEY',
        `Config key "${key}" is not registered in the 4-layer registry.`,
      );
    }
    return found;
  }

  all(): ConfigSchemaKey[] {
    return Array.from(this.schemas.values());
  }

  listByLayer(layer: ConfigLayer): ConfigSchemaKey[] {
    return this.all().filter((s) => s.layer === layer);
  }

  listByDomain(domain: DomainName): ConfigSchemaKey[] {
    return this.all().filter((s) => s.owning_domain === domain);
  }

  assertDomainWriteAccess(authorDomain: DomainName, key: string): ConfigSchemaKey {
    const schema = this.getOrThrow(key);
    if (schema.owning_domain !== authorDomain) {
      throw new RegistryError(
        'DOMAIN_ACL_DENIED',
        `Domain "${authorDomain}" cannot write key "${key}" owned by "${schema.owning_domain}".`,
      );
    }
    return schema;
  }
}
