package com.ptechstore.backend_service.model;

import com.ptechstore.backend_service.common.type.SenderType;
import jakarta.persistence.*;
import lombok.*;
import lombok.experimental.FieldDefaults;

@Entity
@Table(name = "message")
@Getter
@Setter
@AllArgsConstructor
@NoArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE)
public class Message extends BaseEntity {
    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    String id;

    @ManyToOne
    @JoinColumn(name = "conversation_id")
    Conversation conversation;

    @Column(name = "sender_type")
    @Enumerated(EnumType.STRING)
    SenderType sender_type;

    String content;
}
