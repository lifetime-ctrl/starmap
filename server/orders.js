/* 주문 상태 바꾸기: 결제 확인, 결제 취소 */
import { putOrder, putToken, deleteReport, dequeue, minimal } from './store.js';
import { onPaid, notifyOperator, reportDays, anthropic } from './pipeline.js';

/**
 * 결제 확인. 상태를 먼저 저장해 두고(같은 통보가 다시 와도 한 번만 처리), 쓰기 시작과 메일은 later() 로 넘겨요.
 * @returns 'paid' | 'duplicate' | 'price-mismatch'
 */
export async function markPaid(env, order, { price, mulNo }, site, later) {
  if (order.status !== 'awaiting_payment') return 'duplicate';
  if (Number(price) !== Number(order.price)) {
    order.status = 'held';
    order.heldReason = `결제 금액(${price})이 주문 금액(${order.price})과 달라요`;
    order.mulNo = mulNo || null;
    await putOrder(env, order, 30);
    await notifyOperator(env, order, '결제 금액 불일치로 보류', order.heldReason);
    return 'price-mismatch';
  }
  order.status = 'paid';
  order.paidAt = new Date().toISOString();
  order.mulNo = mulNo || null;
  await putOrder(env, order);
  await putToken(env, order.token, order.no, reportDays() + 30);
  later(onPaid(env, order, site));
  return 'paid';
}

/** 결제 취소(환불): 리포트와 손님 정보를 지워요. */
export async function markCancelled(env, order, state) {
  if (order.status === 'cancelled') return 'duplicate';
  if (order.batchId && ['paid', 'writing', 'reviewing'].includes(order.status)) {
    try { await anthropic(env).messages.batches.cancel(order.batchId); } catch { /* 이미 끝났으면 넘어가요 */ }
  }
  if (order.token) await deleteReport(env, order.token);
  const done = minimal({ ...order, status: 'cancelled' }, { cancelledAt: new Date().toISOString(), payState: state });
  await putOrder(env, done, 400);
  await dequeue(env, order.no);
  await notifyOperator(env, done, '결제 취소, 리포트와 손님 정보 삭제');
  return 'cancelled';
}
