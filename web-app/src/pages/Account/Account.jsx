import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import AccountAddressesSection from "../../components/account/AccountAddressesSection/AccountAddressesSection";
import AccountOrdersSection from "../../components/account/AccountOrdersSection/AccountOrdersSection";
import AccountPoliciesSection from "../../components/account/AccountPoliciesSection/AccountPoliciesSection";
import AccountProfileSection from "../../components/account/AccountProfileSection/AccountProfileSection";
import AccountReviewsCommentsSection from "../../components/account/AccountReviewsCommentsSection/AccountReviewsCommentsSection";
import AccountTiersSection from "../../components/account/AccountTiersSection/AccountTiersSection";
import AccountVouchersSection from "../../components/account/AccountVouchersSection/AccountVouchersSection";
import {
  ORDER_STATUS_META,
  formatDateVN,
  getNextTierInfo,
  maskPhone,
} from "../../components/account/accountHelpers";
import { formatVND } from "../../components/category/categoryData";
import {
  CartIcon,
  EyeIcon,
  EyeOffIcon,
  LogoutIcon,
  MapPinIcon,
  PackageIcon,
  ShieldCheckIcon,
  StarIcon,
  TagIcon,
  UserIcon,
} from "../../components/common/Icons/Icons";
import UserAvatar from "../../components/common/UserAvatar/UserAvatar";
import useAuth from "../../hooks/useAuth";
import useNotification from "../../hooks/useNotification";
import { useAppDispatch } from "../../redux/hooks";
import {
  createPassword,
  fetchCurrentUser,
  logoutUser,
  updateProfile,
} from "../../redux/slices/authSlice";
import {
  createAddress,
  deleteAddress,
  getAddressesByUser,
  updateAddress,
} from "../../services/addressService";
import { uploadSingleFile } from "../../services/fileService";
import { cancelMyOrder, getMyOrders } from "../../services/orderService";
import { createVnpayPayment } from "../../services/paymentService";
import {
  deleteMyComment,
  deleteMyReview,
  getMyComments,
  getMyReviews,
} from "../../services/reviewCommentService";
import { getAllTiers, getMyPointHistory } from "../../services/tierService";
import {
  collectVoucher,
  getAvailableVouchers,
  getMyVouchers,
} from "../../services/voucherService";
import "./Account.css";

const SIDEBAR_ITEMS = [
  { key: "overview", label: "Tổng quan", icon: UserIcon },
  { key: "orders", label: "Lịch sử mua hàng", icon: PackageIcon },
  { key: "addresses", label: "Sổ địa chỉ", icon: MapPinIcon },
  { key: "tiers", label: "Hạng thành viên & Ưu đãi", icon: StarIcon },
  { key: "vouchers", label: "Mã giảm giá", icon: TagIcon },
  { key: "reviews", label: "Đánh giá & Bình luận", icon: StarIcon },
  { key: "profile", label: "Thông tin tài khoản", icon: UserIcon },
  { key: "policies", label: "Chính sách & Cửa hàng", icon: ShieldCheckIcon },
];

const QUICK_SHORTCUTS = [
  { key: "tiers", label: "Hạng thành viên", icon: StarIcon },
  { key: "vouchers", label: "Mã giảm giá", icon: TagIcon },
  { key: "reviews", label: "Đánh giá & Bình luận", icon: StarIcon },
  { key: "orders", label: "Lịch sử mua hàng", icon: PackageIcon },
  { key: "addresses", label: "Sổ địa chỉ", icon: MapPinIcon },
  { key: "profile", label: "Thông tin tài khoản", icon: UserIcon },
];

const VALID_TABS = new Set(SIDEBAR_ITEMS.map((item) => item.key));

export default function Account() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { user } = useAuth();
  const { showError, showSuccess } = useNotification();

  const rawTab = searchParams.get("tab") || "overview";
  const activeTab = VALID_TABS.has(rawTab) ? rawTab : "overview";

  const [showFullPhone, setShowFullPhone] = useState(false);
  const [orders, setOrders] = useState([]);
  const [loadingOrders, setLoadingOrders] = useState(true);
  const [addresses, setAddresses] = useState([]);
  const [tiers, setTiers] = useState([]);
  const [pointHistory, setPointHistory] = useState([]);
  const [vouchers, setVouchers] = useState([]);
  const [collectedVoucherCodes, setCollectedVoucherCodes] = useState([]);
  const [myReviews, setMyReviews] = useState([]);
  const [myComments, setMyComments] = useState([]);

  const handleCollectVoucher = async (code) => {
    if (!user?.id) return;
    try {
      const normalized = String(code || "").trim().toUpperCase();
      await collectVoucher(normalized);
      setCollectedVoucherCodes((prev) =>
        prev.includes(normalized) ? prev : [normalized, ...prev]
      );
      showSuccess(`Đã thu thập mã "${normalized}" vào kho voucher của bạn!`);
    } catch (err) {
      showError(err?.message || "Không thể thu thập mã giảm giá này.");
    }
  };

  const setActiveTab = (tabKey) => {
    if (tabKey === "overview") {
      setSearchParams({});
    } else {
      setSearchParams({ tab: tabKey });
    }
    window.scrollTo(0, 0);
  };

  const loadAccountData = useCallback(async () => {
    if (!user?.id) return;
    setLoadingOrders(true);
    const [
      ordersRes,
      addrRes,
      tiersRes,
      pointHistoryRes,
      vouchersRes,
      myVouchersRes,
      myReviewsRes,
      myCommentsRes,
    ] = await Promise.allSettled([
      getMyOrders(),
      getAddressesByUser(user.id),
      getAllTiers(),
      getMyPointHistory(),
      getAvailableVouchers(),
      getMyVouchers(),
      getMyReviews(),
      getMyComments(),
      dispatch(fetchCurrentUser()),
    ]);

    if (ordersRes.status === "fulfilled") {
      setOrders(Array.isArray(ordersRes.value) ? ordersRes.value : []);
    }
    if (addrRes.status === "fulfilled") {
      setAddresses(Array.isArray(addrRes.value) ? addrRes.value : []);
    }
    if (tiersRes.status === "fulfilled") {
      setTiers(Array.isArray(tiersRes.value) ? tiersRes.value : []);
    }
    if (pointHistoryRes.status === "fulfilled") {
      setPointHistory(Array.isArray(pointHistoryRes.value) ? pointHistoryRes.value : []);
    }
    if (vouchersRes.status === "fulfilled") {
      setVouchers(Array.isArray(vouchersRes.value) ? vouchersRes.value : []);
    }
    if (myVouchersRes.status === "fulfilled") {
      const myCodes = (
        Array.isArray(myVouchersRes.value) ? myVouchersRes.value : []
      ).map((v) => String(v.code || "").trim().toUpperCase());
      setCollectedVoucherCodes(myCodes);
    }
    if (myReviewsRes.status === "fulfilled") {
      setMyReviews(Array.isArray(myReviewsRes.value) ? myReviewsRes.value : []);
    }
    if (myCommentsRes.status === "fulfilled") {
      setMyComments(Array.isArray(myCommentsRes.value) ? myCommentsRes.value : []);
    }
    setLoadingOrders(false);
  }, [dispatch, user?.id]);

  useEffect(() => {
    loadAccountData();
  }, [loadAccountData]);

  const stats = useMemo(() => {
    const validOrders = orders.filter(
      (o) => o.status !== "CANCELLED" && o.status !== "RETURNED"
    );
    const totalSpent = validOrders.reduce(
      (sum, o) => sum + (Number(o.totalAmount) || 0),
      0
    );
    const activeOrdersCount = orders.filter(
      (o) => o.status === "PENDING" || o.status === "CONFIRMED" || o.status === "SHIPPED"
    ).length;

    return {
      totalOrders: orders.length,
      totalSpent,
      activeOrdersCount,
    };
  }, [orders]);

  const tierInfo = useMemo(
    () => getNextTierInfo(tiers, user?.points ?? 0, user?.tierName),
    [tiers, user?.points, user?.tierName]
  );

  const defaultAddress = useMemo(
    () => addresses.find((a) => a.default) || addresses[0] || null,
    [addresses]
  );

  const handleCancelOrder = async (orderId) => {
    try {
      const updated = await cancelMyOrder(orderId);
      setOrders((prev) =>
        prev.map((o) => (o.id === orderId ? updated || { ...o, status: "CANCELLED" } : o))
      );
      showSuccess("Đã hủy đơn hàng thành công!");
    } catch (err) {
      showError(err?.message || "Không thể hủy đơn hàng.");
    }
  };

  const handleRetryVnpay = async (orderId) => {
    try {
      const res = await createVnpayPayment({ userId: user.id, orderId });
      if (res?.paymentUrl) {
        window.location.href = res.paymentUrl;
        return;
      }
      showError("Không tạo được liên kết thanh toán VNPAY.");
    } catch (err) {
      showError(err?.message || "Không thể khởi tạo thanh toán VNPAY.");
    }
  };

  const refreshAddresses = async () => {
    if (!user?.id) return;
    const list = await getAddressesByUser(user.id);
    setAddresses(Array.isArray(list) ? list : []);
  };

  const handleCreateAddress = async (payload) => {
    await createAddress({ userId: user.id, ...payload });
    await refreshAddresses();
    showSuccess("Đã thêm địa chỉ mới!");
  };

  const handleUpdateAddress = async (addressId, payload) => {
    await updateAddress(addressId, payload);
    await refreshAddresses();
    showSuccess("Đã cập nhật địa chỉ!");
  };

  const handleDeleteAddress = async (addressId) => {
    try {
      await deleteAddress(addressId);
      await refreshAddresses();
      showSuccess("Đã xóa địa chỉ!");
    } catch (err) {
      showError(err?.message || "Không thể xóa địa chỉ.");
    }
  };

  const handleUpdateProfile = async (payload) => {
    await dispatch(updateProfile(payload)).unwrap();
    showSuccess(
      payload.password
        ? "Đã cập nhật mật khẩu mới!"
        : "Đã cập nhật thông tin tài khoản!"
    );
  };

  const handleUploadAvatar = async (file) => {
    const uploaded = await uploadSingleFile(file, `avatar-${user.id}`);
    if (!uploaded?.fileUrl) {
      throw new Error("Không nhận được đường dẫn ảnh từ máy chủ.");
    }
    await dispatch(updateProfile({ avatarUrl: uploaded.fileUrl })).unwrap();
    showSuccess("Đã cập nhật ảnh đại diện!");
  };

  const handleCreatePassword = async (password) => {
    try {
      await dispatch(createPassword(password)).unwrap();
      showSuccess("Đã tạo mật khẩu, bạn có thể dùng email và mật khẩu để đăng nhập.");
    } catch (error) {
      showError(error.message);
    }
  };

  const handleCopyVoucher = async (code) => {
    try {
      await navigator.clipboard.writeText(code);
      showSuccess(`Đã sao chép mã ${code}!`);
    } catch {
      showSuccess(`Mã khuyến mãi của bạn: ${code}`);
    }
  };

  const handleDeleteMyReview = async (id) => {
    try {
      await deleteMyReview(id);
      setMyReviews((prev) => prev.filter((r) => r.id !== id));
      showSuccess("Đã xóa đánh giá của bạn!");
    } catch (err) {
      showError(err?.message || "Không thể xóa đánh giá.");
    }
  };

  const handleDeleteMyComment = async (id) => {
    try {
      await deleteMyComment(id);
      setMyComments((prev) => prev.filter((c) => c.id !== id));
      showSuccess("Đã xóa bình luận của bạn!");
    } catch (err) {
      showError(err?.message || "Không thể xóa bình luận.");
    }
  };

  const handleLogout = async () => {
    await dispatch(logoutUser());
    navigate("/");
  };

  return (
    <div className="account-page">
      <div className="container account-container">
        {/* ---------- TOP SUMMARY BANNER ---------- */}
        <section className="acc-banner">
          <div className="acc-banner-profile">
            <UserAvatar user={user} size="lg" />
            <div className="acc-banner-user-meta">
              <div className="acc-banner-name-row">
                <h1>{user.fullName}</h1>
                <span className="acc-banner-tier-pill">
                  {user.tierName || "Thành viên"}
                </span>
              </div>

              <div className="acc-banner-phone-row">
                <span>
                  {user.phone
                    ? showFullPhone
                      ? user.phone
                      : maskPhone(user.phone)
                    : user.email}
                </span>
                {user.phone && (
                  <button
                    type="button"
                    className="acc-eye-btn"
                    onClick={() => setShowFullPhone((prev) => !prev)}
                    aria-label={showFullPhone ? "Ẩn số điện thoại" : "Hiện số điện thoại"}
                  >
                    {showFullPhone ? <EyeOffIcon size={15} /> : <EyeIcon size={15} />}
                  </button>
                )}
              </div>

              {user.createdAt && (
                <span className="acc-banner-since">
                  Thành viên từ {formatDateVN(user.createdAt)}
                </span>
              )}
            </div>
          </div>

          <div className="acc-banner-divider" aria-hidden="true" />

          <div className="acc-banner-stat">
            <div className="acc-stat-icon acc-stat-icon--red" aria-hidden="true">
              <CartIcon size={22} />
            </div>
            <div className="acc-stat-content">
              <strong>{stats.totalOrders}</strong>
              <span>Tổng số đơn hàng đã đặt</span>
              {stats.activeOrdersCount > 0 && (
                <small>{stats.activeOrdersCount} đơn đang xử lý</small>
              )}
            </div>
          </div>

          <div className="acc-banner-divider" aria-hidden="true" />

          <div className="acc-banner-stat">
            <div className="acc-stat-icon acc-stat-icon--amber" aria-hidden="true">
              <StarIcon size={22} />
            </div>
            <div className="acc-stat-content">
              <strong>{formatVND(stats.totalSpent)}</strong>
              <span>
                Tổng tiền tích lũy ·{" "}
                <b>{(user.points ?? 0).toLocaleString("vi-VN")} điểm</b>
              </span>
              {tierInfo.nextTier ? (
                <small>
                  Cần thêm <b>{tierInfo.pointsNeeded.toLocaleString("vi-VN")} điểm</b>{" "}
                  để lên hạng <b>{tierInfo.nextTier.tierName}</b>
                </small>
              ) : (
                <small>Tích lũy đơn hàng tại PTechStore</small>
              )}
            </div>
          </div>
        </section>

        {/* ---------- QUICK SHORTCUTS BAR ---------- */}
        <nav className="acc-shortcuts" aria-label="Truy cập nhanh tài khoản">
          {QUICK_SHORTCUTS.map(({ key, label, icon: Icon }) => (
            <button
              key={key}
              type="button"
              className={`acc-shortcut-btn ${activeTab === key ? "is-active" : ""}`}
              onClick={() => setActiveTab(key)}
            >
              <span className="acc-shortcut-icon">
                <Icon size={17} />
              </span>
              <span>{label}</span>
            </button>
          ))}
        </nav>

        {/* ---------- MAIN 2-COLUMN BODY ---------- */}
        <div className="acc-body-grid">
          <aside className="acc-sidebar">
            {SIDEBAR_ITEMS.map(({ key, label, icon: Icon }) => (
              <button
                key={key}
                type="button"
                className={`acc-nav-item ${activeTab === key ? "is-active" : ""}`}
                onClick={() => setActiveTab(key)}
              >
                <Icon size={18} />
                <span>{label}</span>
              </button>
            ))}
            <div className="acc-nav-sep" />
            <button
              type="button"
              className="acc-nav-item is-logout"
              onClick={handleLogout}
            >
              <LogoutIcon size={18} />
              <span>Đăng xuất</span>
            </button>
          </aside>

          <div className="acc-main-content">
            {activeTab === "overview" && (
              <div className="acc-overview">
                <div className="acc-overview-top-grid">
                  {/* Đơn hàng gần đây */}
                  <div className="acc-section-card">
                    <div className="acc-section-head">
                      <h2>Đơn hàng gần đây</h2>
                      {orders.length > 0 && (
                        <button
                          type="button"
                          className="acc-text-link"
                          onClick={() => setActiveTab("orders")}
                        >
                          Xem tất cả ›
                        </button>
                      )}
                    </div>

                    {loadingOrders ? (
                      <div className="acc-empty-box">Đang tải đơn hàng...</div>
                    ) : orders.length === 0 ? (
                      <div className="acc-empty-box">
                        <p>
                          Bạn chưa có đơn hàng nào gần đây. Hãy bắt đầu mua sắm ngay
                          nào!
                        </p>
                        <Link to="/" className="acc-link-cta">
                          Mua sắm ngay
                        </Link>
                      </div>
                    ) : (
                      <div className="acc-mini-orders">
                        {orders.slice(0, 3).map((order) => {
                          const statusMeta = ORDER_STATUS_META[order.status] || {
                            label: order.status,
                            className: "acc-badge--muted",
                          };
                          return (
                            <div key={order.id} className="acc-mini-order-row">
                              <div className="acc-mini-order-left">
                                <strong>#{order.orderCode}</strong>
                                <span>
                                  {order.items?.length || 0} sản phẩm ·{" "}
                                  {formatDateVN(order.createdAt)}
                                </span>
                              </div>
                              <div className="acc-mini-order-right">
                                <span className={`acc-badge ${statusMeta.className}`}>
                                  {statusMeta.label}
                                </span>
                                <strong>{formatVND(order.totalAmount)}</strong>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  {/* Ưu đãi của bạn */}
                  <div className="acc-section-card">
                    <div className="acc-section-head">
                      <h2>Ưu đãi của bạn</h2>
                      {vouchers.length > 0 && (
                        <button
                          type="button"
                          className="acc-text-link"
                          onClick={() => setActiveTab("vouchers")}
                        >
                          Xem tất cả ›
                        </button>
                      )}
                    </div>

                    {vouchers.length === 0 ? (
                      <div className="acc-empty-box">
                        <p>Bạn chưa có ưu đãi nào khả dụng.</p>
                        <Link to="/" className="acc-link-cta">
                          Xem sản phẩm
                        </Link>
                      </div>
                    ) : (
                      <div className="acc-mini-vouchers">
                        {vouchers.slice(0, 3).map((v) => (
                          <div key={v.id || v.code} className="acc-mini-voucher-row">
                            <div>
                              <span className="acc-voucher-code">{v.code}</span>
                              <p>
                                {v.type === "PERCENTAGE"
                                  ? `Giảm ${v.value}%`
                                  : `Giảm ${formatVND(v.value)}`}
                                {Number(v.minOrderValue) > 0
                                  ? ` · Đơn từ ${formatVND(v.minOrderValue)}`
                                  : ""}
                              </p>
                            </div>
                            <button
                              type="button"
                              className="acc-btn acc-btn--outline-red"
                              onClick={() => handleCopyVoucher(v.code)}
                            >
                              Sao chép
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                {/* Địa chỉ mặc định */}
                <div className="acc-section-card">
                  <div className="acc-section-head">
                    <h2>Địa chỉ giao hàng mặc định</h2>
                    <button
                      type="button"
                      className="acc-text-link"
                      onClick={() => setActiveTab("addresses")}
                    >
                      Quản lý sổ địa chỉ ›
                    </button>
                  </div>

                  {defaultAddress ? (
                    <div className="acc-default-addr">
                      <strong>
                        {defaultAddress.recipientName} | {defaultAddress.phone}
                      </strong>
                      <p>
                        {defaultAddress.detailAddress}, {defaultAddress.ward},{" "}
                        {defaultAddress.district}, {defaultAddress.province}
                      </p>
                    </div>
                  ) : (
                    <div className="acc-empty-box acc-empty-box--compact">
                      <p>Bạn chưa thiết lập địa chỉ giao hàng.</p>
                      <button
                        type="button"
                        className="acc-link-cta-btn"
                        onClick={() => setActiveTab("addresses")}
                      >
                        Thêm địa chỉ ngay
                      </button>
                    </div>
                  )}
                </div>
              </div>
            )}

            {activeTab === "orders" && (
              <AccountOrdersSection
                orders={orders}
                loading={loadingOrders}
                onCancelOrder={handleCancelOrder}
                onRetryVnpay={handleRetryVnpay}
              />
            )}

            {activeTab === "addresses" && (
              <AccountAddressesSection
                addresses={addresses}
                defaultRecipientName={user.fullName}
                defaultPhone={user.phone}
                onCreateAddress={handleCreateAddress}
                onUpdateAddress={handleUpdateAddress}
                onDeleteAddress={handleDeleteAddress}
              />
            )}

            {activeTab === "tiers" && (
              <AccountTiersSection
                tiers={tiers}
                currentTierName={user.tierName}
                points={user.points}
                pointHistory={pointHistory}
              />
            )}

            {activeTab === "vouchers" && (
              <AccountVouchersSection
                vouchers={vouchers}
                collectedCodes={collectedVoucherCodes}
                onCollectCode={handleCollectVoucher}
                onCopyCode={handleCopyVoucher}
              />
            )}

            {activeTab === "reviews" && (
              <AccountReviewsCommentsSection
                reviews={myReviews}
                comments={myComments}
                loading={loadingOrders}
                onDeleteReview={handleDeleteMyReview}
                onDeleteComment={handleDeleteMyComment}
              />
            )}

            {activeTab === "profile" && (
              <AccountProfileSection
                user={user}
                onUpdateProfile={handleUpdateProfile}
                onUploadAvatar={handleUploadAvatar}
                onCreatePassword={handleCreatePassword}
              />
            )}

            {activeTab === "policies" && <AccountPoliciesSection />}
          </div>
        </div>
      </div>
    </div>
  );
}
