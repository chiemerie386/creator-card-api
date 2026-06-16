const { createHandler } = require('@app-core/server');
const { appLogger } = require('@app-core/logger');
const retrieveCreatorCard = require('@app/services/creator-card/retrieve');
const { CreatorCardMessages } = require('@app/messages');

module.exports = createHandler({
  path: '/creator-cards/:slug',
  method: 'get',
  middlewares: [],
  async onResponseEnd(rc, rs) {
    appLogger.info({ requestContext: rc, response: rs }, 'retrieve-creator-card-completed');
  },
  async handler(rc, helpers) {
    const { slug } = rc.params;
    const { access_code: accessCode } = rc.query;

    const card = await retrieveCreatorCard({ slug, accessCode });

    return {
      status: helpers.http_statuses.HTTP_200_OK,
      message: CreatorCardMessages.CREATOR_CARD_RETRIEVED,
      data: card,
    };
  },
});
