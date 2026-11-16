export default function AccountPoliciesSection() {
  return (
    <div className="acc-profile-stack">
      <div className="acc-section-card">
        <div className="acc-section-head">
          <h2>Chính sách hỗ trợ khách hàng PTechStore</h2>
        </div>

        <div className="acc-policy-list">
          <div className="acc-policy-item">
            <h3>1. Chính sách đổi trả (1 đổi 1 trong 7 ngày)</h3>
            <p>
              Hỗ trợ đổi mới 1 đổi 1 trong vòng 7 ngày kể từ ngày nhận hàng nếu sản
              phẩm phát sinh lỗi kỹ thuật từ nhà sản xuất hoặc giao sai mẫu/cấu hình.
              Sản phẩm cần còn nguyên vẹn, đầy đủ hộp, phụ kiện và hóa đơn/mã đơn hàng.
            </p>
          </div>

          <div className="acc-policy-item">
            <h3>2. Chính sách hoàn tiền</h3>
            <p>
              Hoàn tiền qua chuyển khoản ngân hàng trong 1–3 ngày làm việc đối với đơn
              COD, hoặc hoàn về tài khoản/thẻ đã thanh toán trong 3–7 ngày làm việc
              đối với đơn thanh toán qua VNPAY.
            </p>
          </div>

          <div className="acc-policy-item">
            <h3>3. Chính sách thanh toán &amp; VNPAY</h3>
            <p>
              Hỗ trợ thanh toán khi nhận hàng (COD), thanh toán tại cửa hàng và thanh
              toán trực tuyến qua cổng VNPAY (VNPay-QR, thẻ ATM nội địa, Visa/MasterCard/JCB).
            </p>
          </div>
        </div>
      </div>

      <div className="acc-section-card">
        <div className="acc-section-head">
          <h2>Thông tin cửa hàng &amp; Liên hệ</h2>
        </div>
        <div className="acc-store-info">
          <p>
            <strong>Cửa hàng PTechStore Hà Đông:</strong> Trần Phú, Quận Hà Đông, Hà Nội
          </p>
          <p>
            <strong>Tổng đài tư vấn &amp; hỗ trợ:</strong> 1800 0000 (08:00 - 21:30)
          </p>
          <p>
            <strong>Email hỗ trợ:</strong> support@ptechstore.com
          </p>
        </div>
      </div>
    </div>
  );
}
