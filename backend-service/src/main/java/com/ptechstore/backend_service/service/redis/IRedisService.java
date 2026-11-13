package com.ptechstore.backend_service.service.redis;

import java.time.Duration;
import java.util.Set;

public interface IRedisService {
    void set(String key, Object value);

    void set(String key, Object value, Duration ttl);

    Object get(String key);

    boolean exists(String key);

    boolean delete(String key);

    void deleteByPrefix(String prefix);

    boolean expire(String key, Duration ttl);

    Long getTtlSeconds(String key);

    Set<String> keys(String pattern);
}

