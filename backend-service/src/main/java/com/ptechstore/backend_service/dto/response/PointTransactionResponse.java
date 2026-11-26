package com.ptechstore.backend_service.dto.response;

import com.ptechstore.backend_service.common.type.PointTransactionType;
import lombok.*;
import lombok.experimental.FieldDefaults;

import java.util.Date;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
@FieldDefaults(level = AccessLevel.PRIVATE)
public class PointTransactionResponse {
    String id;
    String orderId;
    String orderCode;
    String refundRequestId;
    String refundTicketCode;
    PointTransactionType type;
    Integer pointsDelta;
    Integer balanceBefore;
    Integer balanceAfter;
    String tierBefore;
    String tierAfter;
    String note;
    Date createdAt;
}
