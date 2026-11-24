package com.ptechstore.backend_service.exception;

import lombok.Getter;
import org.springframework.http.HttpStatus;
import org.springframework.http.HttpStatusCode;

@Getter
public enum ErrorCode {
    UNCATEGORIZED_EXCEPTION(9999, "Uncategorized error", HttpStatus.INTERNAL_SERVER_ERROR),
    INVALID_KEY(1001, "Uncategorized error", HttpStatus.BAD_REQUEST),
    USER_EXISTED(1002, "User existed", HttpStatus.BAD_REQUEST),
    USERNAME_INVALID(1003, "Username must be at least 3 characters", HttpStatus.BAD_REQUEST),
    INVALID_PASSWORD(1004, "Password must be at least 8 characters", HttpStatus.BAD_REQUEST),
    USER_NOT_EXISTED(1005, "User not existed", HttpStatus.NOT_FOUND),
    UNAUTHENTICATED(1006, "Unauthenticated", HttpStatus.UNAUTHORIZED),
    UNAUTHORIZED(1007, "You do not have permission", HttpStatus.FORBIDDEN),
    EMAIL_INVALID(1008, "Email invalid", HttpStatus.BAD_REQUEST),
    PHONE_INVALID(1009, "Phone invalid", HttpStatus.BAD_REQUEST),
    FULLNAME_INVALID(1010, "Full name must not be blank", HttpStatus.BAD_REQUEST),
    ROLE_EXISTED(1011, "Role existed", HttpStatus.BAD_REQUEST),
    ROLE_NOT_EXISTED(1012, "Role not existed", HttpStatus.NOT_FOUND),
    PERMISSION_EXISTED(1013, "Permission existed", HttpStatus.BAD_REQUEST),
    PERMISSION_NOT_EXISTED(1014, "Permission not existed", HttpStatus.NOT_FOUND),
    TIER_EXISTED(1015, "Tier existed", HttpStatus.BAD_REQUEST),
    TIER_NOT_EXISTED(1016, "Tier not existed", HttpStatus.NOT_FOUND),
    USER_TIER_EXISTED(1017, "User already has a tier", HttpStatus.BAD_REQUEST),
    USER_TIER_NOT_EXISTED(1018, "User tier not existed", HttpStatus.NOT_FOUND),
    ADDRESS_NOT_EXISTED(1019, "Address not existed", HttpStatus.NOT_FOUND),
    INVALID_POINTS(1020, "Points must be greater than 0", HttpStatus.BAD_REQUEST),
    PHONE_EXISTED(1021, "Phone existed", HttpStatus.BAD_REQUEST),
    PASSWORD_EXISTED(1022,"User already has a password", HttpStatus.BAD_REQUEST),
    BRAND_EXISTED(1023, "Brand existed", HttpStatus.BAD_REQUEST),
    BRAND_NOT_EXISTED(1024, "Brand not existed", HttpStatus.NOT_FOUND),
    CATEGORY_EXISTED(1025, "Category existed", HttpStatus.BAD_REQUEST),
    CATEGORY_NOT_EXISTED(1026, "Category not existed", HttpStatus.NOT_FOUND),
    PRODUCT_EXISTED(1027, "Product existed", HttpStatus.BAD_REQUEST),
    PRODUCT_NOT_EXISTED(1028, "Product not existed", HttpStatus.NOT_FOUND),
    PRODUCT_VARIANT_EXISTED(1029, "Product variant existed", HttpStatus.BAD_REQUEST),
    PRODUCT_VARIANT_NOT_EXISTED(1030, "Product variant not existed", HttpStatus.NOT_FOUND),
    PRODUCT_IMAGE_NOT_EXISTED(1031, "Product image not existed", HttpStatus.NOT_FOUND),
    INVALID_STOCK(1032, "Stock must be greater than or equal to 0", HttpStatus.BAD_REQUEST),
    BRAND_IN_USE(1033, "Brand is being used by a product", HttpStatus.BAD_REQUEST),
    CATEGORY_IN_USE(1034, "Category is being used by a product", HttpStatus.BAD_REQUEST),
    PRODUCT_SPECIFICATION_NOT_EXISTED(1035, "Product specification not existed", HttpStatus.NOT_FOUND),
    VARIANT_ATTRIBUTE_NOT_EXISTED(1036, "Variant attribute not existed", HttpStatus.NOT_FOUND),
    SUPPLIER_EXISTED(1037, "Supplier existed", HttpStatus.BAD_REQUEST),
    SUPPLIER_NOT_EXISTED(1038, "Supplier not existed", HttpStatus.NOT_FOUND),
    SUPPLIER_IN_USE(1039, "Supplier is being used by a stock entry", HttpStatus.BAD_REQUEST),
    STOCK_ENTRY_NOT_EXISTED(1040, "Stock entry not existed", HttpStatus.NOT_FOUND),
    STOCK_ENTRY_ITEM_NOT_EXISTED(1041, "Stock entry item not existed", HttpStatus.NOT_FOUND),
    STOCK_ENTRY_ITEMS_EMPTY(1042, "Stock entry must contain at least one item", HttpStatus.BAD_REQUEST),
    INVALID_STOCK_QUANTITY(1043, "Stock quantity must be greater than 0", HttpStatus.BAD_REQUEST),
    INSUFFICIENT_STOCK_FOR_ROLLBACK(1044, "Insufficient variant stock to rollback stock entry", HttpStatus.BAD_REQUEST),
    CART_NOT_EXISTED(1045, "Cart not existed", HttpStatus.NOT_FOUND),
    CART_ITEM_NOT_EXISTED(1046, "Cart item not existed", HttpStatus.NOT_FOUND),
    INVALID_CART_QUANTITY(1047, "Cart item quantity must be greater than 0", HttpStatus.BAD_REQUEST),
    ORDER_NOT_EXISTED(1048, "Order not existed", HttpStatus.NOT_FOUND),
    ORDER_ITEMS_EMPTY(1049, "Order must contain at least one item", HttpStatus.BAD_REQUEST),
    INVALID_ORDER_QUANTITY(1050, "Order item quantity must be greater than 0", HttpStatus.BAD_REQUEST),
    OUT_OF_STOCK(1051, "Product variant is out of stock or insufficient quantity", HttpStatus.BAD_REQUEST),
    INVALID_ORDER_STATUS_TRANSITION(1052, "Invalid order status transition", HttpStatus.BAD_REQUEST),
    ORDER_CANNOT_BE_CANCELLED(1053, "Order can only be cancelled when in PENDING status", HttpStatus.BAD_REQUEST),
    ORDER_CANNOT_BE_RETURNED(1071, "Order can only be returned when in DELIVERED status", HttpStatus.BAD_REQUEST),
    PROMOTION_EXISTED(1054, "Promotion existed", HttpStatus.BAD_REQUEST),
    PROMOTION_NOT_EXISTED(1055, "Promotion not existed", HttpStatus.NOT_FOUND),
    PROMOTION_ITEMS_EMPTY(1056, "Promotion must contain at least one item", HttpStatus.BAD_REQUEST),
    INVALID_DATE_RANGE(1057, "End date must not be before start date", HttpStatus.BAD_REQUEST),
    INVALID_DISCOUNT_VALUE(1058, "Invalid discount value", HttpStatus.BAD_REQUEST),
    VOUCHER_EXISTED(1059, "Voucher existed", HttpStatus.BAD_REQUEST),
    VOUCHER_NOT_EXISTED(1060, "Voucher not existed", HttpStatus.NOT_FOUND),
    VOUCHER_IN_USE(1061, "Voucher has already been used in an order", HttpStatus.BAD_REQUEST),
    VOUCHER_INACTIVE(1062, "Voucher is inactive", HttpStatus.BAD_REQUEST),
    VOUCHER_EXPIRED_OR_NOT_STARTED(1063, "Voucher is expired or has not started yet", HttpStatus.BAD_REQUEST),
    VOUCHER_USAGE_LIMIT_EXCEEDED(1064, "Voucher usage limit has been reached", HttpStatus.BAD_REQUEST),
    VOUCHER_ALREADY_USED_BY_USER(1065, "You have already used this voucher", HttpStatus.BAD_REQUEST),
    VOUCHER_MIN_ORDER_NOT_MET(1066, "Order subtotal does not meet voucher minimum order value", HttpStatus.BAD_REQUEST),
    INVALID_PAYMENT(1067, "Payment cannot process", HttpStatus.BAD_REQUEST),
    FILE_EMPTY(1068, "File must not be empty", HttpStatus.BAD_REQUEST),
    FILE_UPLOAD_FAILED(1069, "Failed to upload file to S3", HttpStatus.INTERNAL_SERVER_ERROR),
    FILE_NOT_EXISTED(1070, "File not existed", HttpStatus.NOT_FOUND),
    REFUND_REQUEST_NOT_EXISTED(1072, "Refund request not existed", HttpStatus.NOT_FOUND),
    REFUND_ORDER_NOT_ELIGIBLE(1073, "Only delivered and paid orders are eligible for refund", HttpStatus.BAD_REQUEST),
    REFUND_WINDOW_EXPIRED(1074, "Refund request period has expired since delivery date", HttpStatus.BAD_REQUEST),
    REFUND_REQUEST_ALREADY_EXISTS(1075, "An active refund request already exists for this order", HttpStatus.BAD_REQUEST),
    REFUND_REASON_REQUIRED(1076, "Refund reason must not be blank", HttpStatus.BAD_REQUEST),
    REFUND_DELIVERY_DATE_MISSING(1077, "Delivery date is not recorded for this order", HttpStatus.BAD_REQUEST),
    INVALID_REFUND_STATUS_TRANSITION(1078, "Invalid refund status transition", HttpStatus.BAD_REQUEST),
    REFUND_ORDER_ALREADY_REFUNDED(1079, "Order has already been refunded", HttpStatus.BAD_REQUEST),
    TOO_MANY_REQUESTS(1071, "Too many requests, please try again later", HttpStatus.TOO_MANY_REQUESTS),
    ;

    ErrorCode(int code, String message, HttpStatusCode statusCode) {
        this.code = code;
        this.message = message;
        this.statusCode = statusCode;
    }

    private int code;
    private String message;
    private HttpStatusCode statusCode;
}
