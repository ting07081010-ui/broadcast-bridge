export function CallbackCard({ original }: { original: string }) {
  return (
    <section
      aria-label="回撥練習"
      className="my-8 rounded-2xl bg-[#f7efdc] p-5 leading-8 text-[#30281e] sm:p-8"
    >
      <p className="text-sm font-semibold tracking-widest text-[#85461c]">家庭防詐 / 回撥練習</p>
      <p className="mt-3 text-xl font-bold leading-relaxed sm:text-2xl">
        先別匯款。掛斷後，用原本存的號碼打給家人。
      </p>
      <p className="mt-3">
        聲音很像，對方又說「現在就要」，很容易讓人來不及多想。這集談的是熟悉感、急迫感和權威如何影響判斷。跟長輩練習時，可以先說這一句。
      </p>
      <blockquote className="my-5 border-l-4 border-[#ac6228] pl-4 text-lg font-semibold">
        「我會幫你。我先掛電話，用我手機裡存的號碼打給你。」
      </blockquote>
      <dl className="space-y-4">
        <div>
          <dt className="font-bold">家人沒接電話呢？</dt>
          <dd>
            改找另一位認識的家人確認。不要用對方剛傳來的新號碼，也別只在原本的聊天室追問。聯絡不上就先暫停轉帳。
          </dd>
        </div>
        <div>
          <dt className="font-bold">主管催你立刻匯款呢？</dt>
          <dd>
            用公司通訊錄回撥主管，確認是否授權。若收款帳號有變，再用原有聯絡資料向廠商核對戶名與帳號，照公司流程覆核後再付款。
          </dd>
        </div>
        <div>
          <dt className="font-bold">已經匯款，懷疑受騙？</dt>
          <dd>立刻聯絡銀行並報警，保留交易紀錄和對話。也可撥打 165 反詐騙諮詢專線。</dd>
        </div>
      </dl>
      <div className="mt-6 border-t border-[#cfbfa3] pt-4 text-sm leading-6">
        <p>原集名｜{original}</p>
        <p>依本集簡介整理，例句與職場情境由本站補充。</p>
        <div className="mt-2 flex flex-wrap gap-x-5 underline underline-offset-4">
          <a href="https://www.post.gov.tw/post/internet/Anti-Fraud/common_practices.jsp">
            中華郵政防詐提醒
          </a>
          <a href="https://165.npa.gov.tw/">165 全民防騙網</a>
        </div>
      </div>
    </section>
  );
}
