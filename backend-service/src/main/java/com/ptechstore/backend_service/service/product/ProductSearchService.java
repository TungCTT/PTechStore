package com.ptechstore.backend_service.service.product;

import co.elastic.clients.elasticsearch.ElasticsearchClient;
import co.elastic.clients.elasticsearch._types.Refresh;
import co.elastic.clients.elasticsearch._types.query_dsl.BoolQuery;
import co.elastic.clients.elasticsearch._types.query_dsl.MultiMatchQuery;
import co.elastic.clients.elasticsearch._types.query_dsl.NumberRangeQuery;
import co.elastic.clients.elasticsearch._types.query_dsl.Operator;
import co.elastic.clients.elasticsearch._types.query_dsl.Query;
import co.elastic.clients.elasticsearch._types.query_dsl.TermQuery;
import co.elastic.clients.elasticsearch.core.BulkRequest;
import co.elastic.clients.elasticsearch.core.SearchResponse;
import co.elastic.clients.elasticsearch.core.search.Hit;
import com.ptechstore.backend_service.common.type.ProductStatus;
import com.ptechstore.backend_service.document.ProductDocument;
import com.ptechstore.backend_service.model.Product;
import com.ptechstore.backend_service.model.ProductImage;
import com.ptechstore.backend_service.model.ProductSpecification;
import com.ptechstore.backend_service.model.ProductVariant;
import com.ptechstore.backend_service.producer.ProductEsSyncProducer;
import com.ptechstore.backend_service.repository.ProductImageRepository;
import com.ptechstore.backend_service.repository.ProductRepository;
import com.ptechstore.backend_service.repository.ProductSpecificationRepository;
import com.ptechstore.backend_service.repository.ProductVariantRepository;
import com.ptechstore.backend_service.service.promotion.IPromotionService;
import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.io.IOException;
import java.io.StringReader;
import java.math.BigDecimal;
import java.util.List;
import java.util.Objects;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
public class ProductSearchService {

    static final String INDEX_NAME = "products";

    static final String INDEX_DEFINITION_JSON = """
            {
              "settings": {
                "analysis": {
                  "analyzer": {
                    "vietnamese_analyzer": {
                      "type": "custom",
                      "tokenizer": "standard",
                      "filter": ["lowercase", "asciifolding"]
                    }
                  }
                }
              },
              "mappings": {
                "properties": {
                  "id": { "type": "keyword" },
                  "name": { "type": "text", "analyzer": "vietnamese_analyzer", "search_analyzer": "vietnamese_analyzer" },
                  "description": { "type": "text", "analyzer": "vietnamese_analyzer", "search_analyzer": "vietnamese_analyzer" },
                  "categoryId": { "type": "keyword" },
                  "categoryName": { "type": "text", "analyzer": "vietnamese_analyzer", "search_analyzer": "vietnamese_analyzer" },
                  "categorySlug": { "type": "keyword" },
                  "brandId": { "type": "keyword" },
                  "brandName": { "type": "text", "analyzer": "vietnamese_analyzer", "search_analyzer": "vietnamese_analyzer" },
                  "brandSlug": { "type": "keyword" },
                  "minPrice": { "type": "double" },
                  "maxPrice": { "type": "double" },
                  "thumbnailUrl": { "type": "keyword", "index": false },
                  "searchText": { "type": "text", "analyzer": "vietnamese_analyzer", "search_analyzer": "vietnamese_analyzer" }
                }
              }
            }
            """;

    ElasticsearchClient elasticsearchClient;
    ProductRepository productRepository;
    ProductVariantRepository productVariantRepository;
    ProductImageRepository productImageRepository;
    ProductSpecificationRepository specificationRepository;
    IPromotionService promotionService;
    ProductEsSyncProducer productEsSyncProducer;

    @Transactional(readOnly = true)
    public long reindexAll() {
        try {
            boolean exists = elasticsearchClient.indices().exists(e -> e.index(INDEX_NAME)).value();
            if (exists) {
                elasticsearchClient.indices().delete(d -> d.index(INDEX_NAME));
            }
            createIndexWithVietnameseAnalyzer();

            List<Product> activeProducts = productRepository.findAllByStatus(ProductStatus.ACTIVE);
            if (activeProducts.isEmpty()) {
                return 0;
            }

            BulkRequest.Builder bulk = new BulkRequest.Builder().refresh(Refresh.True);
            for (Product product : activeProducts) {
                ProductDocument doc = toDocument(product);
                bulk.operations(op -> op.index(idx -> idx
                        .index(INDEX_NAME)
                        .id(doc.getId())
                        .document(doc)
                ));
            }

            elasticsearchClient.bulk(bulk.build());
            log.info("[Elasticsearch] Reindexed {} active product(s) into index '{}'", activeProducts.size(), INDEX_NAME);
            return activeProducts.size();
        } catch (IOException ex) {
            log.error("[Elasticsearch] Failed to reindex products: {}", ex.getMessage(), ex);
            throw new RuntimeException("Failed to reindex products to Elasticsearch", ex);
        }
    }

    public void indexProductQuietly(Product product) {
        if (product == null || product.getId() == null) {
            return;
        }
        if (product.getStatus() != ProductStatus.ACTIVE) {
            productEsSyncProducer.publishDelete(product.getId());
            return;
        }
        productEsSyncProducer.publishUpsert(product.getId());
    }

    public void deleteProductQuietly(String productId) {
        if (productId == null) {
            return;
        }
        productEsSyncProducer.publishDelete(productId);
    }

    @Transactional(readOnly = true)
    public void syncProductById(String productId) {
        if (productId == null) {
            return;
        }
        Product product = productRepository.findById(productId).orElse(null);
        if (product == null || product.getStatus() != ProductStatus.ACTIVE) {
            deleteProductFromEs(productId);
            return;
        }
        try {
            ensureIndexExists();
            ProductDocument doc = toDocument(product);
            elasticsearchClient.index(i -> i
                    .index(INDEX_NAME)
                    .id(doc.getId())
                    .document(doc)
                    .refresh(Refresh.True)
            );
        } catch (Exception ex) {
            throw new RuntimeException("Failed to index product " + productId + " to Elasticsearch", ex);
        }
    }

    public void deleteProductFromEs(String productId) {
        if (productId == null) {
            return;
        }
        try {
            boolean exists = elasticsearchClient.indices().exists(e -> e.index(INDEX_NAME)).value();
            if (!exists) {
                return;
            }
            elasticsearchClient.delete(d -> d.index(INDEX_NAME).id(productId));
        } catch (Exception ex) {
            throw new RuntimeException("Failed to delete product " + productId + " from Elasticsearch", ex);
        }
    }

    public Page<ProductDocument> search(String keyword,
                                        String categoryId,
                                        String brandId,
                                        BigDecimal minPrice,
                                        BigDecimal maxPrice,
                                        int page,
                                        int size) {
        Pageable pageable = PageRequest.of(Math.max(page, 0), Math.max(size, 1));
        try {
            ensureIndexExists();
            BoolQuery.Builder boolBuilder = new BoolQuery.Builder();

            if (keyword != null && !keyword.isBlank()) {
                String trimmed = keyword.trim();
                Query multiMatch = MultiMatchQuery.of(m -> m
                        .query(trimmed)
                        .fields("name^3", "brandName^2", "categoryName^2", "searchText^1", "description^0.5")
                        .operator(Operator.And)
                        .fuzziness("AUTO")
                )._toQuery();
                boolBuilder.must(multiMatch);
            } else {
                boolBuilder.must(Query.of(q -> q.matchAll(m -> m)));
            }

            if (categoryId != null && !categoryId.isBlank()) {
                boolBuilder.filter(TermQuery.of(t -> t.field("categoryId").value(categoryId.trim()))._toQuery());
            }
            if (brandId != null && !brandId.isBlank()) {
                boolBuilder.filter(TermQuery.of(t -> t.field("brandId").value(brandId.trim()))._toQuery());
            }
            if (minPrice != null || maxPrice != null) {
                NumberRangeQuery.Builder range = new NumberRangeQuery.Builder().field("minPrice");
                if (minPrice != null) range.gte(minPrice.doubleValue());
                if (maxPrice != null) range.lte(maxPrice.doubleValue());
                boolBuilder.filter(range.build()._toRangeQuery()._toQuery());
            }

            SearchResponse<ProductDocument> response = elasticsearchClient.search(s -> s
                            .index(INDEX_NAME)
                            .query(boolBuilder.build()._toQuery())
                            .from((int) pageable.getOffset())
                            .size(pageable.getPageSize()),
                    ProductDocument.class
            );

            List<ProductDocument> content = response.hits().hits().stream()
                    .map(Hit::source)
                    .filter(Objects::nonNull)
                    .toList();

            long total = response.hits().total() != null ? response.hits().total().value() : content.size();
            return new PageImpl<>(content, pageable, total);
        } catch (IOException ex) {
            log.error("[Elasticsearch] Search failed: {}", ex.getMessage(), ex);
            return new PageImpl<>(List.of(), pageable, 0);
        }
    }

    public List<ProductDocument> suggest(String keyword, int limit) {
        if (keyword == null || keyword.isBlank()) {
            return List.of();
        }
        int safeLimit = Math.min(Math.max(limit, 1), 20);
        return search(keyword, null, null, null, null, 0, safeLimit).getContent();
    }

    private void ensureIndexExists() throws IOException {
        boolean exists = elasticsearchClient.indices().exists(e -> e.index(INDEX_NAME)).value();
        if (!exists) {
            createIndexWithVietnameseAnalyzer();
        }
    }

    private void createIndexWithVietnameseAnalyzer() throws IOException {
        elasticsearchClient.indices().create(c -> c
                .index(INDEX_NAME)
                .withJson(new StringReader(INDEX_DEFINITION_JSON))
        );
    }

    private ProductDocument toDocument(Product product) {
        List<ProductVariant> variants = productVariantRepository.findAllByProduct_Id(product.getId());
        List<BigDecimal> effectivePrices = variants.stream()
                .map(promotionService::calculateDiscountedPrice)
                .filter(Objects::nonNull)
                .toList();

        BigDecimal minPrice = effectivePrices.stream().min(BigDecimal::compareTo).orElse(BigDecimal.ZERO);
        BigDecimal maxPrice = effectivePrices.stream().max(BigDecimal::compareTo).orElse(minPrice);

        List<ProductImage> images = productImageRepository.findAllByProduct_Id(product.getId());
        String thumbnailUrl = images.stream()
                .map(ProductImage::getUrl)
                .filter(Objects::nonNull)
                .findFirst()
                .orElseGet(() -> variants.stream()
                        .map(ProductVariant::getImageUrl)
                        .filter(Objects::nonNull)
                        .findFirst()
                        .orElse(null));

        List<ProductSpecification> specs = specificationRepository.findAllByProduct_Id(product.getId());
        String specsText = specs.stream()
                .map(s -> (s.getName() != null ? s.getName() : "") + " " + (s.getValue() != null ? s.getValue() : ""))
                .collect(Collectors.joining(" "));

        String categoryName = product.getCategory() != null ? product.getCategory().getName() : "";
        String brandName = product.getBrand() != null ? product.getBrand().getName() : "";
        String searchText = String.join(" ",
                product.getName() != null ? product.getName() : "",
                brandName,
                categoryName,
                specsText
        ).trim();

        return ProductDocument.builder()
                .id(product.getId())
                .name(product.getName())
                .description(product.getDescription())
                .categoryId(product.getCategory() != null ? product.getCategory().getId() : null)
                .categoryName(categoryName)
                .categorySlug(product.getCategory() != null ? product.getCategory().getSlug() : null)
                .brandId(product.getBrand() != null ? product.getBrand().getId() : null)
                .brandName(brandName)
                .brandSlug(product.getBrand() != null ? product.getBrand().getSlug() : null)
                .minPrice(minPrice)
                .maxPrice(maxPrice)
                .thumbnailUrl(thumbnailUrl)
                .searchText(searchText)
                .build();
    }
}
