const { throwAppError, ERROR_CODE } = require('@app-core/errors');
const creatorCardRepository = require('@app/repository/creator-card');
const { CreatorCardMessages } = require('@app/messages');

function formatCardForRetrieval(card) {
  const cardCopy = { ...card };
  delete cardCopy.access_code;
  delete cardCopy.__v;
  const { _id, ...rest } = cardCopy;
  return { id: _id, ...rest };
}

async function retrieveCreatorCard({ slug, accessCode }) {
  const card = await creatorCardRepository.findOne({ query: { slug } });

  if (!card || card.deleted !== null) {
    throwAppError('Creator card not found', ERROR_CODE.NOTFOUND, {
      context: { code: CreatorCardMessages.CARD_NOT_FOUND },
    });
  }

  if (card.status === 'draft') {
    throwAppError('Card is in draft', ERROR_CODE.NOTFOUND, {
      context: { code: CreatorCardMessages.CARD_IS_DRAFT },
    });
  }

  if (card.access_type === 'private') {
    if (!accessCode) {
      throwAppError('Missing access_code for private card', ERROR_CODE.INVLDREQ, {
        context: { code: CreatorCardMessages.MISSING_ACCESS_CODE },
      });
    }

    if (accessCode !== card.access_code) {
      throwAppError('Invalid access code', ERROR_CODE.INVLDREQ, {
        context: { code: CreatorCardMessages.INVALID_ACCESS_CODE },
      });
    }
  }

  return formatCardForRetrieval(card);
}

module.exports = retrieveCreatorCard;
