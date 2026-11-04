import { ACCOUNT_LISTS } from "./account";
import { COMMERCE_LISTS } from "./commerce";
import { COMPANY_LISTS } from "./company";
import { HOME_LISTS } from "./home";
import { SERVICES_LISTS } from "./services";
import { TOURISM_LISTS } from "./tourism";

/** Lists declared by each area of the site, beside its pages. */
export const AREA_LISTS = [
  ...HOME_LISTS,
  ...COMPANY_LISTS,
  ...COMMERCE_LISTS,
  ...SERVICES_LISTS,
  ...TOURISM_LISTS,
  ...ACCOUNT_LISTS,
];
