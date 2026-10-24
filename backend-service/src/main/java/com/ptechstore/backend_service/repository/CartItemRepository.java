package com.ptechstore.backend_service.repository;

import com.ptechstore.backend_service.model.CartItem;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

@Repository
public interface CartItemRepository extends JpaRepository<CartItem, String> {
    List<CartItem> findAllByCart_Id(String cartId);
    Optional<CartItem> findByCart_IdAndVariant_Id(String cartId, String variantId);
    List<CartItem> findAllByCart_IdAndVariant_IdIn(String cartId, Collection<String> variantIds);
}
