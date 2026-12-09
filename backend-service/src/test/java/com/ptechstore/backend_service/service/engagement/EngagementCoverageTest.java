package com.ptechstore.backend_service.service.engagement;

import com.ptechstore.backend_service.common.type.ModerationStatus;
import com.ptechstore.backend_service.common.type.OrderStatus;
import com.ptechstore.backend_service.common.type.PredefinedRole;
import com.ptechstore.backend_service.dto.request.ModerationUpdateRequest;
import com.ptechstore.backend_service.exception.AppException;
import com.ptechstore.backend_service.exception.ErrorCode;
import com.ptechstore.backend_service.model.*;
import com.ptechstore.backend_service.repository.*;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;

import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anySet;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class EngagementCoverageTest {

    @Mock ProductReviewRepository productReviewRepository;
    @Mock ProductCommentRepository productCommentRepository;
    @Mock ProductRepository productRepository;
    @Mock ProductImageRepository productImageRepository;
    @Mock OrderItemRepository orderItemRepository;
    @Mock UserRepository userRepository;

    @InjectMocks ProductReviewService reviewService;
    @InjectMocks ProductCommentService commentService;

    @AfterEach
    void tearDown() {
        SecurityContextHolder.clearContext();
    }

    private void mockAuth(String email, boolean admin) {
        var auths = admin
                ? List.of(new SimpleGrantedAuthority("ROLE_" + PredefinedRole.ADMIN_ROLE))
                : List.of(new SimpleGrantedAuthority("ROLE_" + PredefinedRole.USER_ROLE));
        SecurityContextHolder.getContext().setAuthentication(
                new UsernamePasswordAuthenticationToken(email, null, auths));
    }

    @Test
    void productReviewService_queriesEligibilityAndDelete() {
        User owner = new User();
        owner.setId("u-1");
        owner.setEmail("owner@ptech.vn");
        owner.setFullName("Owner");

        User other = new User();
        other.setId("u-2");
        other.setEmail("other@ptech.vn");

        Product product = new Product();
        product.setId("p-1");
        product.setName("Laptop");

        ProductImage img = new ProductImage();
        img.setProduct(product);
        img.setUrl("https://img/p1.png");

        ProductReview review = ProductReview.builder()
                .id("rev-1").user(owner).product(product).rating(5).content("Great").status(ModerationStatus.APPROVED).build();

        mockAuth("owner@ptech.vn", false);
        when(userRepository.findByEmail("owner@ptech.vn")).thenReturn(Optional.of(owner));

        // checkEligibility false then true
        when(orderItemRepository.findFirstByOrder_User_IdAndOrder_StatusAndVariant_Product_IdOrderByCreatedAtDesc(
                "u-1", OrderStatus.DELIVERED, "p-1")).thenReturn(Optional.empty());
        assertFalse(reviewService.checkEligibility("p-1").isEligible());

        OrderItem oi = new OrderItem();
        oi.setId("oi-1");
        when(orderItemRepository.findFirstByOrder_User_IdAndOrder_StatusAndVariant_Product_IdOrderByCreatedAtDesc(
                "u-1", OrderStatus.DELIVERED, "p-1")).thenReturn(Optional.of(oi));
        assertTrue(reviewService.checkEligibility("p-1").isEligible());

        // getMyReviews & getAllForAdmin
        when(productReviewRepository.findAllByUser_IdOrderByCreatedAtDesc("u-1")).thenReturn(List.of(review));
        when(productReviewRepository.findAllByOrderByCreatedAtDesc()).thenReturn(List.of(review));
        when(productReviewRepository.findAllByStatusOrderByCreatedAtDesc(ModerationStatus.PENDING)).thenReturn(List.of());
        when(productImageRepository.findAllByProduct_IdIn(anySet())).thenReturn(List.of(img));

        assertEquals(1, reviewService.getMyReviews().size());
        assertEquals(1, reviewService.getAllForAdmin(null).size());
        assertTrue(reviewService.getAllForAdmin(ModerationStatus.PENDING).isEmpty());

        // delete: unauthorized other, owner ok, admin ok
        when(productReviewRepository.findById("rev-1")).thenReturn(Optional.of(review));
        mockAuth("other@ptech.vn", false);
        when(userRepository.findByEmail("other@ptech.vn")).thenReturn(Optional.of(other));
        assertEquals(ErrorCode.UNAUTHORIZED,
                assertThrows(AppException.class, () -> reviewService.delete("rev-1")).getErrorCode());

        mockAuth("owner@ptech.vn", false);
        reviewService.delete("rev-1");
        verify(productReviewRepository).delete(review);

        mockAuth("admin@ptech.vn", true);
        reviewService.delete("rev-1");
        verify(productReviewRepository, times(2)).delete(review);
    }

    @Test
    void productCommentService_queriesModerateClearReplyAndDelete() {
        User owner = new User();
        owner.setId("u-1");
        owner.setEmail("owner@ptech.vn");
        owner.setFullName("Owner");

        User other = new User();
        other.setId("u-2");
        other.setEmail("other@ptech.vn");

        Product product = new Product();
        product.setId("p-1");
        product.setName("Laptop");

        ProductImage img = new ProductImage();
        img.setProduct(product);
        img.setUrl("https://img/p1.png");

        ProductComment comment = ProductComment.builder()
                .id("c-1").user(owner).targetId("p-1").content("Question").status(ModerationStatus.APPROVED).build();

        mockAuth("owner@ptech.vn", false);
        when(userRepository.findByEmail("owner@ptech.vn")).thenReturn(Optional.of(owner));
        when(productCommentRepository.findAllByTargetIdAndStatusOrderByCreatedAtDesc("p-1", ModerationStatus.APPROVED))
                .thenReturn(List.of(comment));
        when(productCommentRepository.findAllByUser_IdOrderByCreatedAtDesc("u-1")).thenReturn(List.of(comment));
        when(productCommentRepository.findAllByOrderByCreatedAtDesc()).thenReturn(List.of(comment));
        when(productCommentRepository.findAllByStatusOrderByCreatedAtDesc(ModerationStatus.PENDING)).thenReturn(List.of());
        when(productRepository.findAllById(anySet())).thenReturn(List.of(product));
        when(productImageRepository.findAllByProduct_IdIn(anySet())).thenReturn(List.of(img));

        assertEquals(1, commentService.getApprovedByProduct("p-1").size());
        assertEquals(1, commentService.getMyComments().size());
        assertEquals(1, commentService.getAllForAdmin(null).size());
        assertTrue(commentService.getAllForAdmin(ModerationStatus.PENDING).isEmpty());

        // moderate with blank reply clears adminReply
        when(productCommentRepository.findById("c-1")).thenReturn(Optional.of(comment));
        when(productCommentRepository.save(any(ProductComment.class))).thenAnswer(inv -> inv.getArgument(0));
        when(productRepository.findById("p-1")).thenReturn(Optional.of(product));
        when(productImageRepository.findAllByProduct_Id("p-1")).thenReturn(List.of(img));

        var moderated = commentService.moderate("c-1",
                ModerationUpdateRequest.builder().status(ModerationStatus.REJECTED).adminReply("  ").adminNote("spam").build());
        assertNull(moderated.getAdminReply());
        assertEquals("spam", moderated.getAdminNote());

        // delete: unauthorized other, owner ok
        mockAuth("other@ptech.vn", false);
        when(userRepository.findByEmail("other@ptech.vn")).thenReturn(Optional.of(other));
        assertEquals(ErrorCode.UNAUTHORIZED,
                assertThrows(AppException.class, () -> commentService.delete("c-1")).getErrorCode());

        mockAuth("owner@ptech.vn", false);
        commentService.delete("c-1");
        verify(productCommentRepository).deleteAllByParentComment_Id("c-1");
        verify(productCommentRepository).delete(comment);
    }
}
