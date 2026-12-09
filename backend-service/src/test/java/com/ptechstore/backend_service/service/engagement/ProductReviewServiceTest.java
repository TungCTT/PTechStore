package com.ptechstore.backend_service.service.engagement;

import com.ptechstore.backend_service.common.type.ModerationStatus;
import com.ptechstore.backend_service.common.type.OrderStatus;
import com.ptechstore.backend_service.dto.request.ModerationUpdateRequest;
import com.ptechstore.backend_service.dto.request.ProductReviewCreationRequest;
import com.ptechstore.backend_service.dto.response.ProductReviewResponse;
import com.ptechstore.backend_service.dto.response.ProductReviewSummaryResponse;
import com.ptechstore.backend_service.dto.response.ReviewEligibilityResponse;
import com.ptechstore.backend_service.exception.AppException;
import com.ptechstore.backend_service.exception.ErrorCode;
import com.ptechstore.backend_service.model.Order;
import com.ptechstore.backend_service.model.OrderItem;
import com.ptechstore.backend_service.model.Product;
import com.ptechstore.backend_service.model.ProductReview;
import com.ptechstore.backend_service.model.ProductVariant;
import com.ptechstore.backend_service.model.User;
import com.ptechstore.backend_service.repository.OrderItemRepository;
import com.ptechstore.backend_service.repository.ProductImageRepository;
import com.ptechstore.backend_service.repository.ProductRepository;
import com.ptechstore.backend_service.repository.ProductReviewRepository;
import com.ptechstore.backend_service.repository.UserRepository;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;

import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class ProductReviewServiceTest {

    @Mock
    private ProductReviewRepository productReviewRepository;
    @Mock
    private ProductRepository productRepository;
    @Mock
    private ProductImageRepository productImageRepository;
    @Mock
    private OrderItemRepository orderItemRepository;
    @Mock
    private UserRepository userRepository;

    private ProductReviewService productReviewService;

    @BeforeEach
    void setUp() {
        productReviewService = new ProductReviewService(
                productReviewRepository,
                productRepository,
                productImageRepository,
                orderItemRepository,
                userRepository
        );
        SecurityContextHolder.getContext().setAuthentication(
                new UsernamePasswordAuthenticationToken("customer@ptechstore.com", null, List.of())
        );
    }

    @AfterEach
    void tearDown() {
        SecurityContextHolder.clearContext();
    }

    private User buildUser(String id, String email) {
        User u = new User();
        u.setId(id);
        u.setEmail(email);
        u.setFullName("Nguyen Van A");
        return u;
    }

    private Product buildProduct(String id, String name) {
        Product p = new Product();
        p.setId(id);
        p.setName(name);
        return p;
    }

    @Test
    void create_whenUserHasNotPurchasedAndDelivered_throwsReviewPurchaseRequired() {
        User user = buildUser("user-1", "customer@ptechstore.com");
        Product product = buildProduct("prod-1", "MacBook Air M3");

        when(userRepository.findByEmail(user.getEmail())).thenReturn(Optional.of(user));
        when(productRepository.findById("prod-1")).thenReturn(Optional.of(product));
        when(orderItemRepository.findFirstByOrder_User_IdAndOrder_StatusAndVariant_Product_IdOrderByCreatedAtDesc(
                "user-1", OrderStatus.DELIVERED, "prod-1")).thenReturn(Optional.empty());

        ProductReviewCreationRequest req = ProductReviewCreationRequest.builder()
                .productId("prod-1")
                .rating(5)
                .content("San pham rat tot")
                .build();

        AppException ex = assertThrows(AppException.class, () -> productReviewService.create(req));
        assertEquals(ErrorCode.REVIEW_PURCHASE_REQUIRED, ex.getErrorCode());
        verify(productReviewRepository, never()).save(any());
    }

    @Test
    void create_withInvalidRating_throwsInvalidRating() {
        User user = buildUser("user-1", "customer@ptechstore.com");
        Product product = buildProduct("prod-1", "MacBook Air M3");

        when(userRepository.findByEmail(user.getEmail())).thenReturn(Optional.of(user));
        when(productRepository.findById("prod-1")).thenReturn(Optional.of(product));

        ProductReviewCreationRequest req = ProductReviewCreationRequest.builder()
                .productId("prod-1")
                .rating(6)
                .content("Vuot qua 5 sao")
                .build();

        AppException ex = assertThrows(AppException.class, () -> productReviewService.create(req));
        assertEquals(ErrorCode.INVALID_RATING, ex.getErrorCode());
    }

    @Test
    void create_whenVerifiedDeliveredPurchase_savesPendingReview() {
        User user = buildUser("user-1", "customer@ptechstore.com");
        Product product = buildProduct("prod-1", "MacBook Air M3");

        ProductVariant variant = new ProductVariant();
        variant.setId("var-1");
        variant.setProduct(product);

        Order order = new Order();
        order.setId("ord-1");
        order.setUser(user);
        order.setStatus(OrderStatus.DELIVERED);

        OrderItem orderItem = new OrderItem();
        orderItem.setId("oi-1");
        orderItem.setOrder(order);
        orderItem.setVariant(variant);

        when(userRepository.findByEmail(user.getEmail())).thenReturn(Optional.of(user));
        when(productRepository.findById("prod-1")).thenReturn(Optional.of(product));
        when(orderItemRepository.findFirstByOrder_User_IdAndOrder_StatusAndVariant_Product_IdOrderByCreatedAtDesc(
                "user-1", OrderStatus.DELIVERED, "prod-1")).thenReturn(Optional.of(orderItem));
        when(productReviewRepository.save(any(ProductReview.class))).thenAnswer(inv -> {
            ProductReview r = inv.getArgument(0);
            r.setId("rev-1");
            return r;
        });
        when(productImageRepository.findAllByProduct_Id("prod-1")).thenReturn(List.of());

        ProductReviewCreationRequest req = ProductReviewCreationRequest.builder()
                .productId("prod-1")
                .rating(5)
                .content("  May chay em, pin trau  ")
                .build();

        ProductReviewResponse response = productReviewService.create(req);

        assertEquals("rev-1", response.getId());
        assertEquals(ModerationStatus.PENDING, response.getStatus());
        assertEquals(5, response.getRating());
        assertEquals("May chay em, pin trau", response.getContent());
    }

    @Test
    void checkEligibility_whenNotPurchased_returnsFalseWithReason() {
        User user = buildUser("user-1", "customer@ptechstore.com");
        when(userRepository.findByEmail(user.getEmail())).thenReturn(Optional.of(user));
        when(orderItemRepository.findFirstByOrder_User_IdAndOrder_StatusAndVariant_Product_IdOrderByCreatedAtDesc(
                "user-1", OrderStatus.DELIVERED, "prod-1")).thenReturn(Optional.empty());

        ReviewEligibilityResponse result = productReviewService.checkEligibility("prod-1");

        assertFalse(result.isEligible());
        assertNotNull(result.getReason());
    }

    @Test
    void getApprovedByProduct_computesAverageRatingAndStarCounts() {
        User user = buildUser("user-1", "customer@ptechstore.com");
        Product product = buildProduct("prod-1", "MacBook Air M3");

        ProductReview r1 = ProductReview.builder()
                .id("rev-1").user(user).product(product).rating(5).content("Tot").status(ModerationStatus.APPROVED).build();
        ProductReview r2 = ProductReview.builder()
                .id("rev-2").user(user).product(product).rating(4).content("On").status(ModerationStatus.APPROVED).build();

        when(productReviewRepository.findAllByProduct_IdAndStatusOrderByCreatedAtDesc("prod-1", ModerationStatus.APPROVED))
                .thenReturn(List.of(r1, r2));
        when(productImageRepository.findAllByProduct_IdIn(any())).thenReturn(List.of());

        ProductReviewSummaryResponse summary = productReviewService.getApprovedByProduct("prod-1");

        assertEquals(2, summary.getTotalReviews());
        assertEquals(4.5, summary.getAverageRating());
        assertEquals(1L, summary.getRatingCounts().get(5));
        assertEquals(1L, summary.getRatingCounts().get(4));
        assertEquals(0L, summary.getRatingCounts().get(3));
    }

    @Test
    void moderate_updatesStatusAndAdminReply() {
        User admin = buildUser("admin-1", "customer@ptechstore.com");
        admin.setFullName("Admin PTech");
        Product product = buildProduct("prod-1", "MacBook Air M3");

        ProductReview review = ProductReview.builder()
                .id("rev-1").user(admin).product(product).rating(5).content("Tot").status(ModerationStatus.PENDING).build();

        when(productReviewRepository.findById("rev-1")).thenReturn(Optional.of(review));
        when(userRepository.findByEmail(admin.getEmail())).thenReturn(Optional.of(admin));
        when(productReviewRepository.save(any(ProductReview.class))).thenAnswer(inv -> inv.getArgument(0));
        when(productImageRepository.findAllByProduct_Id("prod-1")).thenReturn(List.of());

        ModerationUpdateRequest req = ModerationUpdateRequest.builder()
                .status(ModerationStatus.APPROVED)
                .adminReply("Cam on ban da tin tuong PTechStore!")
                .build();

        ProductReviewResponse response = productReviewService.moderate("rev-1", req);

        assertEquals(ModerationStatus.APPROVED, response.getStatus());
        assertEquals("Cam on ban da tin tuong PTechStore!", response.getAdminReply());
        assertEquals("Admin PTech", response.getModeratedBy());
    }
}
