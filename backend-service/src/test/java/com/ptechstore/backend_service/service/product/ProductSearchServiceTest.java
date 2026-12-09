package com.ptechstore.backend_service.service.product;

import co.elastic.clients.elasticsearch.ElasticsearchClient;
import co.elastic.clients.elasticsearch.core.BulkRequest;
import co.elastic.clients.elasticsearch.core.SearchResponse;
import co.elastic.clients.elasticsearch.core.search.Hit;
import co.elastic.clients.elasticsearch.core.search.HitsMetadata;
import co.elastic.clients.elasticsearch.core.search.TotalHits;
import co.elastic.clients.elasticsearch.core.search.TotalHitsRelation;
import co.elastic.clients.elasticsearch.indices.ElasticsearchIndicesClient;
import co.elastic.clients.transport.endpoints.BooleanResponse;
import co.elastic.clients.util.ObjectBuilder;
import com.ptechstore.backend_service.common.type.ProductStatus;
import com.ptechstore.backend_service.document.ProductDocument;
import com.ptechstore.backend_service.model.*;
import com.ptechstore.backend_service.producer.ProductEsSyncProducer;
import com.ptechstore.backend_service.repository.*;
import com.ptechstore.backend_service.service.promotion.IPromotionService;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.Page;

import java.io.IOException;
import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;
import java.util.function.Function;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class ProductSearchServiceTest {

    @Mock ElasticsearchClient elasticsearchClient;
    @Mock ElasticsearchIndicesClient indicesClient;
    @Mock ProductRepository productRepository;
    @Mock ProductVariantRepository productVariantRepository;
    @Mock ProductImageRepository productImageRepository;
    @Mock ProductSpecificationRepository specificationRepository;
    @Mock IPromotionService promotionService;
    @Mock ProductEsSyncProducer productEsSyncProducer;

    @InjectMocks ProductSearchService productSearchService;

    private Product buildActiveProduct() {
        Brand brand = new Brand();
        brand.setId("b-1");
        brand.setName("ASUS");
        brand.setSlug("asus");
        Category cat = new Category();
        cat.setId("c-1");
        cat.setName("Laptop");
        cat.setSlug("laptop");

        Product p = new Product();
        p.setId("p-1");
        p.setName("ASUS Zephyrus");
        p.setDescription("Gaming");
        p.setStatus(ProductStatus.ACTIVE);
        p.setBrand(brand);
        p.setCategory(cat);
        return p;
    }

    private void stubDocumentDeps(Product p) {
        ProductVariant v = new ProductVariant();
        v.setId("v-1");
        v.setPrice(new BigDecimal("30000000"));
        v.setImageUrl("https://img/v1.png");
        when(productVariantRepository.findAllByProduct_Id(p.getId())).thenReturn(List.of(v));
        when(promotionService.calculateDiscountedPrice(v)).thenReturn(new BigDecimal("28000000"));
        when(productImageRepository.findAllByProduct_Id(p.getId())).thenReturn(List.of());

        ProductSpecification spec = new ProductSpecification();
        spec.setName("CPU");
        spec.setValue("Ryzen 9");
        when(specificationRepository.findAllByProduct_Id(p.getId())).thenReturn(List.of(spec));
    }

    @Test
    void indexAndDeleteQuietly_publishCorrectRabbitMqEvents() {
        productSearchService.indexProductQuietly(null);
        productSearchService.deleteProductQuietly(null);
        verifyNoInteractions(productEsSyncProducer);

        Product active = buildActiveProduct();
        productSearchService.indexProductQuietly(active);
        verify(productEsSyncProducer).publishUpsert("p-1");

        active.setStatus(ProductStatus.INACTIVE);
        productSearchService.indexProductQuietly(active);
        productSearchService.deleteProductQuietly("p-1");
        verify(productEsSyncProducer, times(2)).publishDelete("p-1");
    }

    @Test
    @SuppressWarnings("unchecked")
    void reindexAll_whenIndexExistsAndHasProducts_recreatesAndBulks() throws IOException {
        Product p = buildActiveProduct();
        stubDocumentDeps(p);

        when(elasticsearchClient.indices()).thenReturn(indicesClient);
        when(indicesClient.exists(any(Function.class))).thenReturn(new BooleanResponse(true));
        when(productRepository.findAllByStatus(ProductStatus.ACTIVE)).thenReturn(List.of(p));

        long count = productSearchService.reindexAll();

        assertEquals(1L, count);
        verify(indicesClient).delete(any(Function.class));
        verify(indicesClient).create(any(Function.class));
        verify(elasticsearchClient).bulk(any(BulkRequest.class));
    }

    @Test
    @SuppressWarnings("unchecked")
    void reindexAll_emptyProductsAndIoException() throws IOException {
        when(elasticsearchClient.indices()).thenReturn(indicesClient);
        when(indicesClient.exists(any(Function.class))).thenReturn(new BooleanResponse(false));
        when(productRepository.findAllByStatus(ProductStatus.ACTIVE)).thenReturn(List.of());

        assertEquals(0L, productSearchService.reindexAll());

        when(indicesClient.exists(any(Function.class))).thenThrow(new IOException("ES down"));
        assertThrows(RuntimeException.class, () -> productSearchService.reindexAll());
    }

    @Test
    @SuppressWarnings("unchecked")
    void syncProductByIdAndDeleteFromEs_coverActiveInactiveAndErrors() throws IOException {
        productSearchService.syncProductById(null);
        productSearchService.deleteProductFromEs(null);

        Product p = buildActiveProduct();
        stubDocumentDeps(p);
        when(productRepository.findById("p-1")).thenReturn(Optional.of(p));
        when(elasticsearchClient.indices()).thenReturn(indicesClient);
        when(indicesClient.exists(any(Function.class))).thenReturn(new BooleanResponse(false));

        productSearchService.syncProductById("p-1");
        verify(indicesClient).create(any(Function.class));
        verify(elasticsearchClient).index(any(Function.class));

        // Missing product triggers deleteFromEs
        when(productRepository.findById("p-2")).thenReturn(Optional.empty());
        when(indicesClient.exists(any(Function.class))).thenReturn(new BooleanResponse(true));
        productSearchService.syncProductById("p-2");
        verify(elasticsearchClient).delete(any(Function.class));

        // Exception wraps into RuntimeException
        when(indicesClient.exists(any(Function.class))).thenThrow(new IOException("ES timeout"));
        assertThrows(RuntimeException.class, () -> productSearchService.deleteProductFromEs("p-2"));
    }

    @Test
    @SuppressWarnings("unchecked")
    void searchAndSuggest_coverKeywordFiltersEmptyAndIoFallback() throws IOException {
        ProductDocument doc = ProductDocument.builder().id("p-1").name("ASUS Zephyrus").build();
        Hit<ProductDocument> hit = mock(Hit.class);
        when(hit.source()).thenReturn(doc);
        HitsMetadata<ProductDocument> hitsMeta = mock(HitsMetadata.class);
        when(hitsMeta.hits()).thenReturn(List.of(hit));
        when(hitsMeta.total()).thenReturn(TotalHits.of(t -> t.value(1).relation(TotalHitsRelation.Eq)));
        SearchResponse<ProductDocument> searchResponse = mock(SearchResponse.class);
        when(searchResponse.hits()).thenReturn(hitsMeta);

        when(elasticsearchClient.indices()).thenReturn(indicesClient);
        when(indicesClient.exists(any(Function.class))).thenReturn(new BooleanResponse(true));
        when(elasticsearchClient.search(any(Function.class), eq(ProductDocument.class))).thenReturn(searchResponse);

        Page<ProductDocument> page = productSearchService.search(
                "zephyrus", "c-1", "b-1", new BigDecimal("10000000"), new BigDecimal("40000000"), 0, 10);
        assertEquals(1, page.getTotalElements());
        assertEquals("p-1", page.getContent().get(0).getId());

        // Blank keyword -> matchAll
        Page<ProductDocument> allPage = productSearchService.search("  ", null, null, null, null, 0, 10);
        assertEquals(1, allPage.getTotalElements());

        // Suggest valid & blank
        assertTrue(productSearchService.suggest("   ", 5).isEmpty());
        assertEquals(1, productSearchService.suggest("asus", 5).size());

        // IOException returns empty page gracefully
        when(elasticsearchClient.search(any(Function.class), eq(ProductDocument.class)))
                .thenThrow(new IOException("connection refused"));
        Page<ProductDocument> fallback = productSearchService.search("asus", null, null, null, null, 0, 10);
        assertTrue(fallback.isEmpty());
    }
}
