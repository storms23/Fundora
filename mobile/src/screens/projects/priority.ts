import type { Award } from '@/lib/api/schemas';
import { nextStep } from '@/lib/format/next-step';

import { awardStatus } from '@/lib/format/status';

type Attention = { award: Award; title: string; deadline?: string; rank: number };

function attention(award: Award, now: number): Attention | null {
  if (award.unresolved_operation) {
    return award.my_open_operation ? { award, title: 'Check transaction', rank: 0 } : null;
  }
  if (!award.last_confirmed_ledger || ['PAID', 'REFUNDED', 'CANCELLED'].includes(award.status)) return null;
  const step = nextStep(award, now);
  const dates = award.deadlines;
  if (step.action === 'refund') return { award, title: 'Check refund', rank: 2 };
  if (step.action === 'holds') return { award, title: 'Review hold', rank: 2 };
  if (step.action === 'add-evidence' || step.sign === 'SUBMIT') {
    const title = step.sign ? 'Review submission' : award.changes_requested ? 'Update evidence' : 'Add evidence';
    return { award, title, deadline: dates?.claim, rank: 1 };
  }
  if (award.verifier_sync_required) return null;
  if (step.action === 'review') return { award, title: 'Review evidence', deadline: dates?.review, rank: 1 };
  if (step.sign === 'FUND') return { award, title: 'Review funding', deadline: dates?.claim, rank: 1 };
  if (step.sign === 'PAY') return { award, title: 'Review payment', deadline: dates?.payout, rank: 1 };
  if (award.my_roles.includes('SPONSOR') && award.status === 'SUBMITTED' && dates && now <= Date.parse(dates.review)) {
    return { award, title: award.changes_requested ? 'Awaiting corrections' : 'Awaiting verifier', deadline: dates.review, rank: 3 };
  }
  return null;
}

export function attentionQueue(awards: Award[], now = Date.now(), watched: string[] = []): Attention[] {
  const due = (item: Attention) => item.deadline ? Date.parse(item.deadline) : Infinity;
  return awards.map((award) => {
    const item = attention(award, now);
    if (!watched.includes(award.id)) return item;
    if (item) return { ...item, rank: Math.min(item.rank, 0.5) };
    const title = award.unresolved_operation ? 'Awaiting confirmation'
      : award.sponsor_hold || award.verifier_hold ? 'On hold' : awardStatus(award.status).label;
    return { award, title, rank: 0.5 };
  })
    .filter((item): item is Attention => item !== null)
    .sort((a, b) => a.rank - b.rank || due(a) - due(b));
}
