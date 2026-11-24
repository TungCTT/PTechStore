package com.ptechstore.backend_service.common.annotation;

import com.ptechstore.backend_service.common.type.RateLimitType;

import java.lang.annotation.ElementType;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;

@Target(ElementType.METHOD)
@Retention(RetentionPolicy.RUNTIME)
public @interface RateLimit {
    int requests() default 60;

    long duration() default 60;

    RateLimitType type() default RateLimitType.IP;
}
