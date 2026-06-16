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
    throwAppError(CreatorCardMessages.CARD_NOT_FOUND, ERROR_CODE.NOTFOUND, {
      context: { code: CreatorCardMessages.CARD_NOT_FOUND_CODE },
    });
  }

  if (card.status === 'draft') {
    throwAppError(CreatorCardMessages.CARD_IS_DRAFT, ERROR_CODE.NOTFOUND, {
      context: { code: CreatorCardMessages.CARD_IS_DRAFT_CODE },
    });
  }

  if (card.access_type === 'private') {
    if (!accessCode) {
      throwAppError(CreatorCardMessages.MISSING_ACCESS_CODE, ERROR_CODE.INVLDREQ, {
        context: { code: CreatorCardMessages.MISSING_ACCESS_CODE_CODE },
      });
    }

    if (accessCode !== card.access_code) {
      throwAppError(CreatorCardMessages.INVALID_ACCESS_CODE, ERROR_CODE.INVLDREQ, {
        context: { code: CreatorCardMessages.INVALID_ACCESS_CODE_CODE },
      });
    }
  }

  return formatCardForRetrieval(card);
}

module.exports = retrieveCreatorCard;
