const validator = require('@app-core/validator');
const { throwAppError, ERROR_CODE } = require('@app-core/errors');
const { randomBytes } = require('@app-core/randomness');
const creatorCardRepository = require('@app/repository/creator-card');
const { CreatorCardMessages } = require('@app/messages');

const createSpec = `root {
  title string<minLength:3|maxLength:100>
  description? string<maxLength:500>
  slug? string<minLength:5|maxLength:50>
  creator_reference string<length:20>
  links[]? {
    title string<minLength:1|maxLength:100>
    url string<maxLength:200>
  }
  service_rates? {
    currency string(NGN|USD|GBP|GHS)
    rates[] {
      name string<minLength:3|maxLength:100>
      description? string<maxLength:250>
      amount number<min:1>
    }
  }
  status string(draft|published)
  access_type? string(public|private)
  access_code? string<length:6>
}`;

const parsedCreateSpec = validator.parse(createSpec);

const SLUG_REGEX = /^[a-zA-Z0-9_-]+$/;
const ALPHANUMERIC_REGEX = /^[a-zA-Z0-9]+$/;
const URL_REGEX = /^https?:\/\//;

function generateSlugFromTitle(title) {
  return title
    .toLowerCase()
    .replace(/\s+/g, '-')
    .replace(/[^a-z0-9_-]/g, '');
}

function generateSuffix() {
  return randomBytes(6);
}

function formatCard(card) {
  const { _id, __v, ...rest } = card;
  return { id: _id, ...rest };
}

async function createCreatorCard(serviceData) {
  const data = validator.validate(serviceData, parsedCreateSpec);

  const accessType = data.access_type || 'public';

  if (accessType === 'private' && !data.access_code) {
    throwAppError(CreatorCardMessages.ACCESS_CODE_REQUIRED, ERROR_CODE.VALIDATIONERR, {
      context: { code: CreatorCardMessages.ACCESS_CODE_REQUIRED_CODE },
    });
  }

  if (accessType === 'public' && data.access_code) {
    throwAppError(CreatorCardMessages.ACCESS_CODE_ON_PUBLIC_CARD, ERROR_CODE.VALIDATIONERR, {
      context: { code: CreatorCardMessages.ACCESS_CODE_ON_PUBLIC_CARD_CODE },
    });
  }

  if (data.access_code && !ALPHANUMERIC_REGEX.test(data.access_code)) {
    throwAppError('access_code must be alphanumeric', ERROR_CODE.VALIDATIONERR);
  }

  if (data.slug && !SLUG_REGEX.test(data.slug)) {
    throwAppError(
      'slug may only contain letters, numbers, hyphens, and underscores',
      ERROR_CODE.VALIDATIONERR
    );
  }

  if (data.links && data.links.length > 0) {
    data.links.forEach((link, i) => {
      if (!URL_REGEX.test(link.url)) {
        throwAppError(
          `links[${i}].url must start with http:// or https://`,
          ERROR_CODE.VALIDATIONERR
        );
      }
    });
  }

  if (data.service_rates && data.service_rates.rates) {
    data.service_rates.rates.forEach((rate, i) => {
      if (!Number.isInteger(rate.amount)) {
        throwAppError(
          `service_rates.rates[${i}].amount must be an integer`,
          ERROR_CODE.VALIDATIONERR
        );
      }
    });
  }

  let { slug } = data;

  if (slug) {
    const existing = await creatorCardRepository.findOne({ query: { slug, deleted: null } });
    if (existing) {
      throwAppError(CreatorCardMessages.SLUG_ALREADY_EXISTS, ERROR_CODE.VALIDATIONERR, {
        context: { code: CreatorCardMessages.SLUG_ALREADY_EXISTS_CODE },
      });
    }
  } else {
    let generatedSlug = generateSlugFromTitle(data.title);

    if (generatedSlug.length < 5) {
      generatedSlug = `${generatedSlug}-${generateSuffix()}`;
    } else {
      const existingSlug = await creatorCardRepository.findOne({
        query: { slug: generatedSlug, deleted: null },
      });
      if (existingSlug) {
        generatedSlug = `${generatedSlug}-${generateSuffix()}`;
      }
    }

    slug = generatedSlug;
  }

  const cardData = {
    title: data.title,
    description: data.description || null,
    slug,
    creator_reference: data.creator_reference,
    links: data.links || [],
    service_rates: data.service_rates || null,
    status: data.status,
    access_type: accessType,
    access_code: accessType === 'private' ? data.access_code : null,
    deleted: null,
  };

  const created = await creatorCardRepository.create(cardData);

  return formatCard(created);
}

module.exports = createCreatorCard;
