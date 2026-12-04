import type { Award } from '@/lib/api/schemas';
import { nextStep } from '@/lib/format/next-step';

/** Resolve a recipient's pending transaction first, otherwise choose the nearest open claim deadline. */
export function priorityAward(awards: Award[], now = Date.now()): Award | undefined {
  let first: Award | undefined;
  let earliest = Infinity;
  for (const award of awards) {
    if (!award.my_roles.includes('RECIPIENT')) continue;
    const step = nextStep(award, now);
    if (step.action === 'sign' && award.my_open_operation) return award;
    if (step.action !== 'add-evidence' && step.sign !== 'SUBMIT') continue;
    const deadline = award.deadlines ? Date.parse(award.deadlines.claim) : Infinity;
    if (!first || deadline < earliest) {
      first = award;
      earliest = deadline;
    }
  }
  return first;
}
