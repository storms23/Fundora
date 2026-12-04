import type { AwardDetail, ChainPreview } from '@/lib/api/schemas';

import { choiceFrom, expiryOf, mismatchReason, prepareBody, refundChecks, shortfall } from './rules';

const data = {
  award: {
    id: 'award-a', contract_id: 'contract-a', version: '3',
    status: 'APPROVED',
    my_roles: ['SPONSOR'],
    unresolved_operation: false,
    replacement_candidates: [{ member_id: 'm2', username: 'v2', public_wallet: 'GNEW' }],
  },
  program: { payout_deadline: '2026-12-12T00:00:00Z' },
  evidence: [{ id: 'e1', revision: 1, digest: 'ab'.repeat(32) }],
} as unknown as AwardDetail;

const preview = (over: Partial<ChainPreview>) =>
  ({ action: 'PAY', award_id: 'award-a', contract_id: 'contract-a', expected_version: '3', amount_base_units: '200000000', maximum_fee_base_units: '1000', ...over }) as ChainPreview;

test('prepare bodies carry exactly the parameters each action takes', () => {
  expect(prepareBody('EXTEND_TTL', data)).toEqual({ body: { params: {} } });
  expect(prepareBody('DEPLOY', data)).toEqual({ body: { params: {} } });
  expect(prepareBody('SUBMIT', data)).toEqual({ body: { expected_version: '3', params: { evidence_id: 'e1' } } });
  expect(prepareBody('SET_HOLD', data, 'false')).toEqual({ body: { expected_version: '3', params: { held: false } } });
  expect(prepareBody('REPLACE_VERIFIER', data, undefined, 'm2')).toEqual({
    body: { expected_version: '3', params: { new_verifier_member_id: 'm2' } },
  });
  expect(prepareBody('PAY', data)).toEqual({ body: { expected_version: '3', params: {} } });
  expect(prepareBody('SET_HOLD', data, 'yes')).toHaveProperty('problem');
  expect(prepareBody('REPLACE_VERIFIER', data, undefined, 'gone')).toHaveProperty('problem');
});

test('a preview that differs from the choice is refused', () => {
  expect(mismatchReason(data, preview({}), 'PAY', {})).toBeNull();
  expect(mismatchReason(data, preview({ action: 'REFUND' }), 'PAY', {})).not.toBeNull();
  for (const mismatch of [{ award_id: 'award-b' }, { contract_id: 'contract-b' }, { expected_version: '2' }]) {
    expect(mismatchReason(data, preview(mismatch), 'PAY', {})).not.toBeNull();
  }
  const hold = preview({ action: 'SET_HOLD', held: true });
  expect(mismatchReason(data, hold, 'SET_HOLD', choiceFrom(data, 'true'))).toBeNull();
  expect(mismatchReason(data, hold, 'SET_HOLD', choiceFrom(data, 'false'))).not.toBeNull();
  expect(mismatchReason(data, hold, 'SET_HOLD', {})).not.toBeNull();
  const swap = preview({ action: 'REPLACE_VERIFIER', new_verifier_wallet: 'GNEW' });
  expect(mismatchReason(data, swap, 'REPLACE_VERIFIER', choiceFrom(data, undefined, 'm2'))).toBeNull();
  expect(mismatchReason(data, { ...swap, new_verifier_wallet: 'GEVIL' }, 'REPLACE_VERIFIER', { wallet: 'GNEW' })).not.toBeNull();
  expect(mismatchReason(data, { ...swap, new_verifier_wallet: null }, 'REPLACE_VERIFIER', {})).not.toBeNull();
});


test('SUBMIT preview is bound to the latest evidence revision and digest', () => {
  const latest = data.evidence[0];
  const matching = preview({
    action: 'SUBMIT', evidence_revision: latest.revision, evidence_digest: latest.digest.toUpperCase(),
  });
  expect(mismatchReason(data, matching, 'SUBMIT', {})).toBeNull();
  expect(mismatchReason(data, { ...matching, evidence_revision: 2 }, 'SUBMIT', {})).not.toBeNull();
  expect(mismatchReason(data, { ...matching, evidence_digest: 'cd'.repeat(32) }, 'SUBMIT', {})).not.toBeNull();
  expect(mismatchReason(data, preview({ action: 'SUBMIT' }), 'SUBMIT', {})).not.toBeNull();
  expect(mismatchReason(data, { ...matching, evidence_digest: '' }, 'SUBMIT', {})).not.toBeNull();
  expect(mismatchReason({ ...data, evidence: [] }, matching, 'SUBMIT', {})).not.toBeNull();
});

test('deployment must preserve the selected wallets, cutoffs and commitments', () => {
  const selected = {
    ...data,
    award: {
      ...data.award, contract_id: null, deploy_award_id: 'ledger-id', policy_hash: 'policy',
      sponsor_member: { ...data.award.sponsor_member, public_wallet: 'GSPONSOR' },
      recipient_member: { ...data.award.recipient_member, public_wallet: 'GRECIPIENT' },
      verifier_member: { ...data.award.verifier_member, public_wallet: 'GVERIFIER' },
    },
    program: { ...data.program, claim_deadline: '2026-12-10T00:00:00Z', review_deadline: '2026-12-11T00:00:00Z' },
  };
  const deploy = {
    award_id: 'ledger-id', policy_hash: 'policy', wasm_hash: null,
    recipient: 'GRECIPIENT', verifier: 'GVERIFIER',
    claim_deadline: String(Date.parse(selected.program.claim_deadline) / 1000),
    review_deadline: String(Date.parse(selected.program.review_deadline) / 1000),
    payout_deadline: String(Date.parse(selected.program.payout_deadline) / 1000),
  };
  const offered = preview({ action: 'DEPLOY', signer: 'GSPONSOR', deploy });
  expect(mismatchReason(selected, offered, 'DEPLOY', {})).toBeNull();
  for (const changed of [{ recipient: 'GOTHER' }, { verifier: 'GOTHER' }, { claim_deadline: '1' }, { policy_hash: 'other' }]) {
    expect(mismatchReason(selected, { ...offered, deploy: { ...deploy, ...changed } }, 'DEPLOY', {})).not.toBeNull();
  }
});

test('expiry is read from the envelope', () => {
  // @stellar/stellar-sdk TransactionBuilder with maxTime 1800000000.
  const xdr =
    'AAAAAgAAAACKiOPddAnxlf1S2y08ul1yymcJvx2UEhvzdIgBtA9vXAAAAGQAAAAAAAAAAgAAAAEAAAAAAAAAAAAAAABrSdIAAAAAAAAAAAEAAAAAAAAACwAAAAAAAAAFAAAAAAAAAAA=';
  expect(expiryOf(xdr)).toBe(1800000000);
  expect(expiryOf('placeholder-envelope')).toBeNull();
  expect(expiryOf(null)).toBeNull();
});

test('shortfall counts the reserve, the fee ceiling and, when funding, the award', () => {
  expect(shortfall('10001000', preview({}))).toBeNull();
  expect(shortfall('10000999', preview({}))?.short).toBe('1');
  expect(shortfall('10001000', preview({ action: 'FUND' }))?.short).toBe('200000000');
  expect(shortfall(null, preview({}))?.needed).toBe('10001000');
});

test('refund needs the cutoff strictly passed and nothing unresolved', () => {
  const cutoff = Date.parse('2026-12-12T00:00:00Z');
  expect(refundChecks(data, cutoff + 1).every((c) => c.ok)).toBe(true);
  expect(refundChecks(data, cutoff).every((c) => c.ok)).toBe(false);
  const open = { ...data, award: { ...data.award, unresolved_operation: true } };
  expect(refundChecks(open, cutoff + 1).every((c) => c.ok)).toBe(false);
});
