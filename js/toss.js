/* 토스페이먼츠 결제창 공용. 클라이언트 키는 공개용이에요. 라이브 계약 뒤 live_ck_ 키로 바꿔요. */
window.TOSS_CLIENT_KEY = 'live_ck_c19BljRVIw9ZVUQL0Nv8Tjv1d0oTPNY4BS';
window.GGPay = {
  /* 서버가 만든 주문(order)으로 카드·간편결제 창을 연다 */
  async open(user, order, successUrl, failUrl) {
    const toss = TossPayments(window.TOSS_CLIENT_KEY);
    const payment = toss.payment({ customerKey: user.uid });
    await payment.requestPayment({
      method: 'CARD',
      amount: { currency: 'KRW', value: order.amount },
      orderId: order.orderId,
      orderName: order.orderName,
      successUrl, failUrl,
      customerEmail: user.email || undefined,
      customerName: user.displayName || undefined,
      card: { useEscrow: false, flowMode: 'DEFAULT', useCardPoint: false, useAppCardOnly: false },
    });
  },
};
/* 실물 근조화환(플라체인 '공감 추모원 꽃배달') 주문 페이지. 주소를 받으면 여기에 넣으면 추모관마다 버튼이 나타나요. */
window.REAL_WREATH_URL = 'https://free4371.flachain.net/';
