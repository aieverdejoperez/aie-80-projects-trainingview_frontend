// GET /api/siku/admin/overview — el vistazo de 5 segundos del panel: uso de hoy,
// presupuestos vigentes, kill switch, salud del pattern cache y memoria por atleta.

import { readKillSwitch } from '../../_lib/admin-settings';
import { isAthleteMemoryEnabled } from '../../_lib/athlete-memory';
import { getDailyTokenBudget, getGlobalDailyTokenBudget } from '../../_lib/token-budget';
import {
  getGlobalSpentToday,
  getMemoryAthleteCount,
  getOverviewToday,
  getPatternCounts,
} from '../_lib/admin-queries';
import { adminGuard, jsonError } from '../_lib/guard';

export const runtime = 'nodejs';

export async function GET(request: Request): Promise<Response> {
  const guard = await adminGuard(request);
  if (guard instanceof Response) return guard;

  try {
    const [today, globalSpent, patterns, athletes, killSwitch] = await Promise.all([
      getOverviewToday(guard.pool),
      getGlobalSpentToday(guard.pool),
      getPatternCounts(guard.pool),
      getMemoryAthleteCount(guard.pool),
      readKillSwitch(guard.pool),
    ]);

    const globalLimit = getGlobalDailyTokenBudget();
    return Response.json({
      today,
      budgets: {
        per_user_limit: getDailyTokenBudget(),
        global_limit: globalLimit === 0 ? null : globalLimit,
        global_spent_today: globalSpent,
      },
      kill_switch: killSwitch.on,
      patterns,
      memory: { enabled: isAthleteMemoryEnabled(), athletes },
    });
  } catch (err) {
    console.error('[siku] admin/overview falló:', err instanceof Error ? err.message : err);
    return jsonError('Error leyendo el overview', 503);
  }
}
