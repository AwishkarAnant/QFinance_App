package com.hotfood.banking.entity;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import org.hibernate.annotations.CreationTimestamp;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(name = "cards")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Card {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @Column(name = "card_number_masked", nullable = false, length = 25)
    private String cardNumberMasked;

    @Column(name = "card_type", nullable = false, length = 20)
    private String cardType;

    @Column(name = "card_variant", nullable = false, length = 30)
    private String cardVariant;

    @Column(name = "credit_limit", nullable = false, precision = 16, scale = 2)
    private BigDecimal creditLimit;

    @Column(nullable = false, precision = 16, scale = 2)
    private BigDecimal outstanding;

    @Column(name = "minimum_due", nullable = false, precision = 16, scale = 2)
    private BigDecimal minimumDue;

    @Column(name = "bill_due_date")
    private LocalDate billDueDate;

    @Column(name = "reward_points", nullable = false)
    private Integer rewardPoints;

    @Column(nullable = false, length = 20)
    private String status;

    @Column(name = "expiry_date")
    private LocalDate expiryDate;

    @CreationTimestamp
    @Column(name = "created_at", updatable = false)
    private LocalDateTime createdAt;
}
