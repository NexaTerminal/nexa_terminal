/**
 * The catalogue for „Кој бизнис да го отворам?" — every business that can be suggested.
 *
 *   cost      starting money, upper end of the level in € (our estimate; shown as a level only)
 *   place     G everywhere · B Skopje and bigger towns · S smaller places and villages · T tourist places
 *   kind      local (proven) · modern (proven, done in a new way) · new
 *   interests strongest first · style: where on each axis the work sits (see AXES in matchQuestions.js)
 *   need      a skill without which it is not realistic · res: what they may already own
 *   full      cannot start in the evenings only · eve: evening / weekend work · permit: see PERMITS
 *   blog      covered in the blog post with 17 local businesses for 2027
 *
 * No licensed professions, no property investment.
 */
const DIRECTIONS = {
  ...require('./digital'), ...require('./foodHome'), ...require('./peopleCare'), ...require('./eventsCrafts'), ...require('./landShops'),
};

const PERMITS = require('./permits');

const BUSINESSES = Object.entries(DIRECTIONS).flatMap(([dir, d]) => d.items.map((b) => ({ ...b, dir, permit: b.permit ? PERMITS[b.permit] : null })));

module.exports = { DIRECTIONS, BUSINESSES, PERMITS };
