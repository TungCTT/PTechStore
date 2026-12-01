package com.ptechstore.backend_service.configuration;

import org.springframework.amqp.core.AmqpTemplate;
import org.springframework.amqp.core.Binding;
import org.springframework.amqp.core.BindingBuilder;
import org.springframework.amqp.core.Declarables;
import org.springframework.amqp.core.DirectExchange;
import org.springframework.amqp.core.Queue;
import org.springframework.amqp.core.QueueBuilder;
import org.springframework.amqp.core.TopicExchange;
import org.springframework.amqp.rabbit.connection.ConnectionFactory;
import org.springframework.amqp.rabbit.core.RabbitTemplate;
import org.springframework.amqp.support.converter.JacksonJsonMessageConverter;
import org.springframework.amqp.support.converter.MessageConverter;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class MQConfig {

    public static final String EXCHANGE = "ptech.exchange";
    public static final String DLX_EXCHANGE = "ptech.dlx";

    public static final String EMAIL_QUEUE = "email.send.queue";
    public static final String EMAIL_ROUTING_KEY = "email.send";

    public static final String EMAIL_DLQ = "email.send.dlq";
    public static final String EMAIL_DLQ_ROUTING_KEY = "email.send.dlq";

    public static final String PRODUCT_ES_SYNC_QUEUE = "product.es.sync.queue";
    public static final String PRODUCT_ES_SYNC_ROUTING_KEY = "product.es.sync";

    public static final String PRODUCT_ES_SYNC_DLQ = "product.es.sync.dlq";
    public static final String PRODUCT_ES_SYNC_DLQ_ROUTING_KEY = "product.es.sync.dlq";

    @Bean
    public TopicExchange appExchange() {
        return new TopicExchange(EXCHANGE, true, false);
    }

    @Bean
    public DirectExchange deadLetterExchange() {
        return new DirectExchange(DLX_EXCHANGE, true, false);
    }

    @Bean
    public Queue emailSendQueue() {
        return QueueBuilder.durable(EMAIL_QUEUE)
                .withArgument("x-dead-letter-exchange", DLX_EXCHANGE)
                .withArgument("x-dead-letter-routing-key", EMAIL_DLQ_ROUTING_KEY)
                .build();
    }

    @Bean
    public Queue emailDeadLetterQueue() {
        return QueueBuilder.durable(EMAIL_DLQ).build();
    }

    @Bean
    public Binding bindEmailSend() {
        return BindingBuilder
                .bind(emailSendQueue())
                .to(appExchange())
                .with(EMAIL_ROUTING_KEY);
    }

    @Bean
    public Binding bindEmailDeadLetter() {
        return BindingBuilder
                .bind(emailDeadLetterQueue())
                .to(deadLetterExchange())
                .with(EMAIL_DLQ_ROUTING_KEY);
    }

    @Bean
    public Queue productEsSyncQueue() {
        return QueueBuilder.durable(PRODUCT_ES_SYNC_QUEUE)
                .withArgument("x-dead-letter-exchange", DLX_EXCHANGE)
                .withArgument("x-dead-letter-routing-key", PRODUCT_ES_SYNC_DLQ_ROUTING_KEY)
                .build();
    }

    @Bean
    public Queue productEsSyncDeadLetterQueue() {
        return QueueBuilder.durable(PRODUCT_ES_SYNC_DLQ).build();
    }

    @Bean
    public Binding bindProductEsSync() {
        return BindingBuilder
                .bind(productEsSyncQueue())
                .to(appExchange())
                .with(PRODUCT_ES_SYNC_ROUTING_KEY);
    }

    @Bean
    public Binding bindProductEsSyncDeadLetter() {
        return BindingBuilder
                .bind(productEsSyncDeadLetterQueue())
                .to(deadLetterExchange())
                .with(PRODUCT_ES_SYNC_DLQ_ROUTING_KEY);
    }

    @Bean
    public Declarables declarables() {
        return new Declarables(
                appExchange(),
                deadLetterExchange(),
                emailSendQueue(),
                emailDeadLetterQueue(),
                bindEmailSend(),
                bindEmailDeadLetter(),
                productEsSyncQueue(),
                productEsSyncDeadLetterQueue(),
                bindProductEsSync(),
                bindProductEsSyncDeadLetter()
        );
    }

    @Bean
    public MessageConverter messageConverter() {
        return new JacksonJsonMessageConverter();
    }

    @Bean
    public AmqpTemplate template(ConnectionFactory connectionFactory,
                                 MessageConverter messageConverter) {
        RabbitTemplate template = new RabbitTemplate(connectionFactory);
        template.setMessageConverter(messageConverter);
        return template;
    }
}
