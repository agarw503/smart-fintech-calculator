/**
 * Registry of hub → mode configs. Imported client-side by HubClient so the
 * config objects (which contain non-serializable `calculate`/`validate`
 * functions) never have to cross the server→client boundary.
 */

import { loanModes } from './loanModes';
import { investmentModes } from './investmentModes';
import { returnsModes } from './returnsModes';
import type { ModeConfig } from './types';

export type HubKey = 'loans' | 'investments' | 'returns';

export const hubModes: Record<HubKey, ModeConfig[]> = {
  loans: loanModes,
  investments: investmentModes,
  returns: returnsModes,
};
