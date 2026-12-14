/* ---- ad settings --------------------------------------------------- *
 * Two switches, one each. Nothing else in the site decides what shows.
 *
 *   AD_ENABLED     the single ad box above the footer. When this is false
 *                  the box is not put in the page at all, so there is no
 *                  empty space where it would have been.
 *   AD_PRO_BUTTON  the paid-version button inside that box. Kept in the
 *                  code, off until checkout exists: a button that offers
 *                  something the site cannot sell costs trust.
 *
 * To bring a piece back, set its flag to true. Wire checkout into the
 * button's click handler before turning AD_PRO_BUTTON on.
 */
var AD_ENABLED = false;
var AD_PRO_BUTTON = false;
