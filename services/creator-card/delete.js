const validator = require('@app-core/validator');
const { throwAppError, ERROR_CODE } = require('@app-core/errors');
const creatorCardRepository = require('@app/repository/creator-card');
const { CreatorCardMessages } = require('@app/messages');

const deleteSpec = `root {
  creator_reference string<length:20>
}`;

const parsedDeleteSpec = validator.parse(deleteSpec);

function formatCard(card) {
  const { _id, __v, ...rest } = card;
  return { id: _id, ...rest };
}

async function deleteCreatorCard({ slug, creator_reference: creatorReference }) {
  validator.validate({ creator_reference: creatorReference }, parsedDeleteSpec);

  const card = await creatorCardRepository.findOne({
    query: { slug, creator_reference: creatorReference, deleted: null },
  });

  if (!card) {
    throwAppError(CreatorCardMessages.CARD_NOT_FOUND, ERROR_CODE.NOTFOUND, {
      context: { code: CreatorCardMessages.CARD_NOT_FOUND_CODE },
    });
  }

  const deletedAt = Date.now();

  await creatorCardRepository.updateOne({
    query: { slug, creator_reference: creatorReference, deleted: null },
    updateValues: { deleted: deletedAt },
  });

  return formatCard({ ...card, deleted: deletedAt });
}

module.exports = deleteCreatorCard;
