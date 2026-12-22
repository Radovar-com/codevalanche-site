// The guides, in the order the guides page shows them. The first one leads.
import { compared, leaves, linux } from './choose.mjs';
import { accounts, localClaude, parallel, together } from './start.mjs';

export const GUIDES_UPDATED = '2026-12-22';
export const GUIDES = [compared, together, localClaude, linux, leaves, parallel, accounts];
// Shown on the English home page.
export const HOME_GUIDES = [compared, together, linux];
