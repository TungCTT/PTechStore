package com.ptechstore.backend_service.configuration;

import com.ptechstore.backend_service.common.type.OrderStatus;
import com.ptechstore.backend_service.common.type.PredefinedRole;
import com.ptechstore.backend_service.common.type.ShipmentStatus;
import com.ptechstore.backend_service.model.Order;
import com.ptechstore.backend_service.model.Role;
import com.ptechstore.backend_service.model.Shipment;
import com.ptechstore.backend_service.model.Tier;
import com.ptechstore.backend_service.model.User;
import com.ptechstore.backend_service.repository.OrderRepository;
import com.ptechstore.backend_service.repository.RoleRepository;
import com.ptechstore.backend_service.repository.ShipmentRepository;
import com.ptechstore.backend_service.repository.TierRepository;
import com.ptechstore.backend_service.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.ApplicationRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.Date;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;

@Configuration
@RequiredArgsConstructor
@Slf4j
public class ApplicationInitConfig {

    private static final String ADMIN_EMAIL = "admin@ptechstore.com";
    private static final String ADMIN_PASSWORD = "admin12345";

    private final PasswordEncoder passwordEncoder;

    @Bean
    ApplicationRunner applicationRunner(
            UserRepository userRepository,
            RoleRepository roleRepository,
            OrderRepository orderRepository,
            ShipmentRepository shipmentRepository,
            TierRepository tierRepository
    ) {
        return args -> {
            findOrCreateRole(roleRepository, PredefinedRole.USER_ROLE);
            Role adminRole = findOrCreateRole(roleRepository, PredefinedRole.ADMIN_ROLE);

            if (!userRepository.existsByEmail(ADMIN_EMAIL)) {
                User admin = new User();
                admin.setFullName("Administrator");
                admin.setEmail(ADMIN_EMAIL);
                admin.setPassword(passwordEncoder.encode(ADMIN_PASSWORD));

                var roles = new HashSet<Role>();
                roles.add(adminRole);
                admin.setRoles(roles);

                userRepository.save(admin);
                log.info("Admin user created: {} / {} - please change the password", ADMIN_EMAIL, ADMIN_PASSWORD);
            }

            seedDefaultTiersIfEmpty(tierRepository);
            backfillMissingShipments(orderRepository, shipmentRepository);
        };
    }

    private void seedDefaultTiersIfEmpty(TierRepository tierRepository) {
        if (tierRepository.count() > 0) {
            return;
        }
        List<Tier> defaults = List.of(
                createTier("Bronze", 0, new BigDecimal("0"), "Hạng mặc định"),
                createTier("Silver", 500, new BigDecimal("2"), "Giảm 2%"),
                createTier("Gold", 2000, new BigDecimal("5"), "Giảm 5%"),
                createTier("Platinum", 5000, new BigDecimal("8"), "Giảm 8%")
        );
        tierRepository.saveAll(defaults);
        log.info("Seeded {} default membership tier(s)", defaults.size());
    }

    private Tier createTier(String name, int minPoints, BigDecimal discountRate, String description) {
        Tier tier = new Tier();
        tier.setTierName(name);
        tier.setMinPoints(minPoints);
        tier.setDiscountRate(discountRate);
        tier.setDescription(description);
        return tier;
    }

    private void backfillMissingShipments(OrderRepository orderRepository, ShipmentRepository shipmentRepository) {
        List<Order> completedOrders = new ArrayList<>();
        completedOrders.addAll(orderRepository.findAllByStatusOrderByCreatedAtDesc(OrderStatus.DELIVERED));
        completedOrders.addAll(orderRepository.findAllByStatusOrderByCreatedAtDesc(OrderStatus.RETURNED));

        List<Shipment> missingShipments = new ArrayList<>();
        for (Order order : completedOrders) {
            if (shipmentRepository.existsByOrder_Id(order.getId())) {
                continue;
            }
            LocalDateTime fallbackTime = toLocalDateTime(
                    order.getUpdatedAt() != null ? order.getUpdatedAt() : order.getCreatedAt()
            );
            boolean isPickup = order.getShippingAddress() != null
                    && order.getShippingAddress().trim().toLowerCase(Locale.ROOT).startsWith("nhận tại cửa hàng");

            Shipment shipment = new Shipment();
            shipment.setOrder(order);
            shipment.setCarrier(isPickup ? "STORE_PICKUP" : "STANDARD_DELIVERY");
            shipment.setStatus(order.getStatus() == OrderStatus.RETURNED
                    ? ShipmentStatus.RETURNED
                    : ShipmentStatus.DELIVERED);
            shipment.setShippedAt(fallbackTime);
            shipment.setDeliveredAt(fallbackTime);
            missingShipments.add(shipment);
        }

        if (!missingShipments.isEmpty()) {
            shipmentRepository.saveAll(missingShipments);
            log.info("Backfilled {} missing shipment record(s) for DELIVERED/RETURNED orders", missingShipments.size());
        }
    }

    private LocalDateTime toLocalDateTime(Date date) {
        if (date == null) {
            return LocalDateTime.now();
        }
        return Instant.ofEpochMilli(date.getTime())
                .atZone(ZoneId.systemDefault())
                .toLocalDateTime();
    }

    private Role findOrCreateRole(RoleRepository roleRepository, String name) {
        return roleRepository.findByName(name).orElseGet(() -> {
            Role role = new Role();
            role.setName(name);
            return roleRepository.save(role);
        });
    }
}
