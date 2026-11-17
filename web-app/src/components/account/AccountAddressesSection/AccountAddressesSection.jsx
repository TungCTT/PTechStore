import { useState } from "react";

const EMPTY_FORM = {
  recipientName: "",
  phone: "",
  province: "",
  district: "",
  ward: "",
  detailAddress: "",
  isDefault: false,
};

export default function AccountAddressesSection({
  addresses = [],
  defaultRecipientName = "",
  defaultPhone = "",
  onCreateAddress,
  onUpdateAddress,
  onDeleteAddress,
}) {
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [formError, setFormError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const openCreateForm = () => {
    setEditingId(null);
    setForm({
      ...EMPTY_FORM,
      recipientName: defaultRecipientName || "",
      phone: defaultPhone || "",
      isDefault: addresses.length === 0,
    });
    setFormError("");
    setFormOpen(true);
  };

  const openEditForm = (addr) => {
    setEditingId(addr.id);
    setForm({
      recipientName: addr.recipientName || "",
      phone: addr.phone || "",
      province: addr.province || "",
      district: addr.district || "",
      ward: addr.ward || "",
      detailAddress: addr.detailAddress || "",
      isDefault: Boolean(addr.default),
    });
    setFormError("");
    setFormOpen(true);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (
      !form.recipientName.trim() ||
      !form.phone.trim() ||
      !form.province.trim() ||
      !form.district.trim() ||
      !form.ward.trim() ||
      !form.detailAddress.trim()
    ) {
      setFormError("Vui lòng nhập đầy đủ thông tin địa chỉ.");
      return;
    }

    if (!/^\d{9,11}$/.test(form.phone.trim())) {
      setFormError("Số điện thoại phải gồm 9 đến 11 chữ số.");
      return;
    }

    setSubmitting(true);
    setFormError("");
    try {
      const payload = {
        recipientName: form.recipientName.trim(),
        phone: form.phone.trim(),
        province: form.province.trim(),
        district: form.district.trim(),
        ward: form.ward.trim(),
        detailAddress: form.detailAddress.trim(),
        isDefault: Boolean(form.isDefault),
      };
      if (editingId) {
        await onUpdateAddress?.(editingId, payload);
      } else {
        await onCreateAddress?.(payload);
      }
      setFormOpen(false);
      setEditingId(null);
    } catch (err) {
      setFormError(err?.message || "Không thể lưu địa chỉ.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleSetDefault = async (addr) => {
    await onUpdateAddress?.(addr.id, {
      recipientName: addr.recipientName,
      phone: addr.phone,
      province: addr.province,
      district: addr.district,
      ward: addr.ward,
      detailAddress: addr.detailAddress,
      isDefault: true,
    });
  };

  return (
    <div className="acc-section-card">
      <div className="acc-section-head">
        <h2>Sổ địa chỉ</h2>
        <button
          type="button"
          className="acc-btn acc-btn--primary"
          onClick={openCreateForm}
        >
          + Thêm địa chỉ mới
        </button>
      </div>

      {formOpen && (
        <form className="acc-address-form" onSubmit={handleSubmit}>
          <h3>{editingId ? "Cập nhật địa chỉ" : "Thêm địa chỉ giao hàng mới"}</h3>
          <div className="acc-form-grid">
            <div className="acc-field">
              <label htmlFor="addr-name">Họ tên người nhận</label>
              <input
                id="addr-name"
                type="text"
                value={form.recipientName}
                onChange={(e) => setForm({ ...form, recipientName: e.target.value })}
                placeholder="Nguyễn Văn A"
              />
            </div>
            <div className="acc-field">
              <label htmlFor="addr-phone">Số điện thoại</label>
              <input
                id="addr-phone"
                type="tel"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                placeholder="0912345678"
              />
            </div>
            <div className="acc-field">
              <label htmlFor="addr-province">Tỉnh/Thành phố</label>
              <input
                id="addr-province"
                type="text"
                value={form.province}
                onChange={(e) => setForm({ ...form, province: e.target.value })}
                placeholder="VD: Hà Nội"
              />
            </div>
            <div className="acc-field">
              <label htmlFor="addr-district">Quận/Huyện</label>
              <input
                id="addr-district"
                type="text"
                value={form.district}
                onChange={(e) => setForm({ ...form, district: e.target.value })}
                placeholder="VD: Hà Đông"
              />
            </div>
            <div className="acc-field">
              <label htmlFor="addr-ward">Phường/Xã</label>
              <input
                id="addr-ward"
                type="text"
                value={form.ward}
                onChange={(e) => setForm({ ...form, ward: e.target.value })}
                placeholder="VD: Phường Mộ Lao"
              />
            </div>
            <div className="acc-field">
              <label htmlFor="addr-detail">Địa chỉ chi tiết</label>
              <input
                id="addr-detail"
                type="text"
                value={form.detailAddress}
                onChange={(e) => setForm({ ...form, detailAddress: e.target.value })}
                placeholder="Số nhà, tên đường..."
              />
            </div>
          </div>

          <label className="acc-checkbox-row">
            <input
              type="checkbox"
              checked={form.isDefault}
              onChange={(e) => setForm({ ...form, isDefault: e.target.checked })}
            />
            <span>Đặt làm địa chỉ giao hàng mặc định</span>
          </label>

          {formError && <p className="acc-form-error">{formError}</p>}

          <div className="acc-form-actions">
            <button
              type="submit"
              className="acc-btn acc-btn--primary"
              disabled={submitting}
            >
              {submitting ? "Đang lưu..." : editingId ? "Lưu thay đổi" : "Thêm địa chỉ"}
            </button>
            <button
              type="button"
              className="acc-btn acc-btn--ghost"
              onClick={() => {
                setFormOpen(false);
                setEditingId(null);
              }}
            >
              Hủy
            </button>
          </div>
        </form>
      )}

      {addresses.length === 0 ? (
        <div className="acc-empty-box">
          <p>Bạn chưa lưu địa chỉ giao hàng nào.</p>
        </div>
      ) : (
        <div className="acc-address-list">
          {addresses.map((addr) => (
            <div
              key={addr.id}
              className={`acc-address-card ${addr.default ? "is-default" : ""}`}
            >
              <div className="acc-address-info">
                <div className="acc-address-title">
                  <strong>{addr.recipientName}</strong>
                  <span>| {addr.phone}</span>
                  {addr.default && (
                    <span className="acc-badge acc-badge--primary-red">Mặc định</span>
                  )}
                </div>
                <p>
                  {addr.detailAddress}, {addr.ward}, {addr.district}, {addr.province}
                </p>
              </div>
              <div className="acc-address-actions">
                {!addr.default && (
                  <button
                    type="button"
                    className="acc-btn acc-btn--ghost"
                    onClick={() => handleSetDefault(addr)}
                  >
                    Đặt mặc định
                  </button>
                )}
                <button
                  type="button"
                  className="acc-btn acc-btn--ghost"
                  onClick={() => openEditForm(addr)}
                >
                  Sửa
                </button>
                <button
                  type="button"
                  className="acc-btn acc-btn--outline-danger"
                  onClick={() => onDeleteAddress?.(addr.id)}
                >
                  Xóa
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
