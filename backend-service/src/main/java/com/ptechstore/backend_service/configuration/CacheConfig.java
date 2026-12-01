package com.ptechstore.backend_service.configuration;

import org.springframework.cache.annotation.EnableCaching;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.data.redis.cache.RedisCacheConfiguration;
import org.springframework.data.redis.cache.RedisCacheManager;
import org.springframework.data.redis.connection.RedisConnectionFactory;
import org.springframework.data.redis.serializer.GenericJacksonJsonRedisSerializer;
import org.springframework.data.redis.serializer.RedisSerializationContext;
import org.springframework.data.redis.serializer.StringRedisSerializer;

import java.time.Duration;

@Configuration
@EnableCaching
public class CacheConfig {

    public static final String CATEGORIES = "categories";
    public static final String BRANDS = "brands";
    public static final String PRODUCTS = "products";
    public static final String PRODUCT_FEATURED = "productFeatured";
    public static final String PRODUCT_RELATED = "productRelated";

    @Bean
    public RedisCacheManager cacheManager(RedisConnectionFactory connectionFactory) {
        GenericJacksonJsonRedisSerializer valueSerializer = GenericJacksonJsonRedisSerializer.builder()
                .enableUnsafeDefaultTyping()
                .build();

        RedisCacheConfiguration defaults = RedisCacheConfiguration.defaultCacheConfig()
                .disableCachingNullValues()
                .entryTtl(Duration.ofMinutes(10))
                .serializeKeysWith(RedisSerializationContext.SerializationPair
                        .fromSerializer(new StringRedisSerializer()))
                .serializeValuesWith(RedisSerializationContext.SerializationPair
                        .fromSerializer(valueSerializer));

        return RedisCacheManager.builder(connectionFactory)
                .cacheDefaults(defaults)
                .withCacheConfiguration(CATEGORIES, defaults.entryTtl(Duration.ofHours(1)))
                .withCacheConfiguration(BRANDS, defaults.entryTtl(Duration.ofHours(1)))
                .withCacheConfiguration(PRODUCTS, defaults.entryTtl(Duration.ofMinutes(3)))
                .withCacheConfiguration(PRODUCT_FEATURED, defaults.entryTtl(Duration.ofMinutes(5)))
                .withCacheConfiguration(PRODUCT_RELATED, defaults.entryTtl(Duration.ofMinutes(5)))
                .build();
    }
}

