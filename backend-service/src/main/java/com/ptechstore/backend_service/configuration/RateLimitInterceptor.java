package com.ptechstore.backend_service.configuration;

import com.ptechstore.backend_service.common.annotation.RateLimit;
import com.ptechstore.backend_service.common.type.RateLimitType;
import com.ptechstore.backend_service.exception.AppException;
import com.ptechstore.backend_service.exception.ErrorCode;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.data.redis.core.script.DefaultRedisScript;
import org.springframework.security.authentication.AnonymousAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import org.springframework.web.method.HandlerMethod;
import org.springframework.web.servlet.HandlerInterceptor;
import org.springframework.web.servlet.HandlerMapping;

import java.util.Collections;
import java.util.concurrent.TimeUnit;

@Component
@RequiredArgsConstructor
@Slf4j
public class RateLimitInterceptor implements HandlerInterceptor {

    private static final String REDIS_KEY_PREFIX = "rate_limit:";
    private static final DefaultRedisScript<Long> INCREMENT_WITH_TTL_SCRIPT = new DefaultRedisScript<>(
            "local current = redis.call('INCR', KEYS[1]) " +
            "if current == 1 then " +
            "  redis.call('EXPIRE', KEYS[1], tonumber(ARGV[1])) " +
            "end " +
            "return current",
            Long.class
    );

    private final StringRedisTemplate stringRedisTemplate;

    @Override
    public boolean preHandle(HttpServletRequest request, HttpServletResponse response, Object handler) {
        if (!(handler instanceof HandlerMethod handlerMethod)) {
            return true;
        }

        RateLimit rateLimit = handlerMethod.getMethodAnnotation(RateLimit.class);
        if (rateLimit == null) {
            return true;
        }

        String identifier = resolveIdentifier(request, rateLimit.type());
        String routePattern = (String) request.getAttribute(HandlerMapping.BEST_MATCHING_PATTERN_ATTRIBUTE);
        String routeKey = (routePattern != null && !routePattern.isBlank()) ? routePattern : request.getRequestURI();
        String redisKey = REDIS_KEY_PREFIX + request.getMethod() + ":" + routeKey + ":" + identifier;

        int maxRequests = rateLimit.requests();
        long durationSeconds = rateLimit.duration();

        Long currentCount;
        try {
            currentCount = stringRedisTemplate.execute(
                    INCREMENT_WITH_TTL_SCRIPT,
                    Collections.singletonList(redisKey),
                    String.valueOf(durationSeconds)
            );
        } catch (Exception ex) {
            log.warn("Rate limit check skipped due to Redis error: {}", ex.getMessage());
            return true;
        }

        long count = currentCount != null ? currentCount : 1L;
        long remaining = Math.max(0L, maxRequests - count);

        response.setHeader("X-RateLimit-Limit", String.valueOf(maxRequests));
        response.setHeader("X-RateLimit-Remaining", String.valueOf(remaining));

        if (count > maxRequests) {
            Long ttl = stringRedisTemplate.getExpire(redisKey, TimeUnit.SECONDS);
            if (ttl != null && ttl > 0) {
                response.setHeader("Retry-After", String.valueOf(ttl));
            }
            throw new AppException(ErrorCode.TOO_MANY_REQUESTS);
        }

        return true;
    }

    private String resolveIdentifier(HttpServletRequest request, RateLimitType type) {
        if (type == RateLimitType.USER) {
            Authentication auth = SecurityContextHolder.getContext().getAuthentication();
            if (auth != null
                    && auth.isAuthenticated()
                    && !(auth instanceof AnonymousAuthenticationToken)
                    && auth.getName() != null
                    && !auth.getName().isBlank()) {
                return auth.getName();
            }
        }
        return resolveClientIp(request);
    }

    private String resolveClientIp(HttpServletRequest request) {
        String forwardedFor = request.getHeader("X-Forwarded-For");
        String ip;
        if (forwardedFor != null && !forwardedFor.isBlank()) {
            ip = forwardedFor.split(",")[0].trim();
        } else {
            ip = request.getRemoteAddr();
        }
        if ("0:0:0:0:0:0:0:1".equals(ip) || "::1".equals(ip) || ip == null || ip.isBlank()) {
            return "127.0.0.1";
        }
        return ip;
    }
}
