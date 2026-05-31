package com.foodwaste.donation.entity;

import com.foodwaste.donation.enums.DonationTaskStatus;
import jakarta.persistence.*;

import java.time.LocalDateTime;

@Entity
@Table(name = "donation_tasks")
public class DonationTask {
    
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "listing_id", nullable = false)
    private FoodListing listing;
    
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "ngo_id", nullable = false)
    private User ngo;
    
    @Column(name = "pickup_time")
    private LocalDateTime pickupTime;
    
    @Column(name = "pickup_eta")
    private LocalDateTime pickupEta;
    
    @Column(name = "pickup_notes")
    private String pickupNotes;
    
    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private DonationTaskStatus status;
    
    @Column(name = "created_at")
    private LocalDateTime createdAt;
    
    @Column(name = "updated_at")
    private LocalDateTime updatedAt;
    
    @PrePersist
    protected void onCreate() {
        createdAt = LocalDateTime.now();
        updatedAt = LocalDateTime.now();
        if (status == null) {
            status = DonationTaskStatus.PENDING;
        }
    }
    
    @PreUpdate
    protected void onUpdate() {
        updatedAt = LocalDateTime.now();
    }
    
    // Constructors
    public DonationTask() {}
    
    public DonationTask(FoodListing listing, User ngo, LocalDateTime pickupTime,
                        LocalDateTime pickupEta, String pickupNotes) {
        this.listing = listing;
        this.ngo = ngo;
        this.pickupTime = pickupTime;
        this.pickupEta = pickupEta;
        this.pickupNotes = pickupNotes;
        this.status = DonationTaskStatus.PENDING;
    }
    
    // Getters and Setters
    public Long getId() {
        return id;
    }
    
    public void setId(Long id) {
        this.id = id;
    }
    
    public FoodListing getListing() {
        return listing;
    }
    
    public void setListing(FoodListing listing) {
        this.listing = listing;
    }
    
    public User getNgo() {
        return ngo;
    }
    
    public void setNgo(User ngo) {
        this.ngo = ngo;
    }
    
    public LocalDateTime getPickupTime() {
        return pickupTime;
    }
    
    public void setPickupTime(LocalDateTime pickupTime) {
        this.pickupTime = pickupTime;
    }
    
    public LocalDateTime getPickupEta() {
        return pickupEta;
    }
    
    public void setPickupEta(LocalDateTime pickupEta) {
        this.pickupEta = pickupEta;
    }
    
    public String getPickupNotes() {
        return pickupNotes;
    }
    
    public void setPickupNotes(String pickupNotes) {
        this.pickupNotes = pickupNotes;
    }
    
    public DonationTaskStatus getStatus() {
        return status;
    }
    
    public void setStatus(DonationTaskStatus status) {
        this.status = status;
    }
    
    public LocalDateTime getCreatedAt() {
        return createdAt;
    }
    
    public void setCreatedAt(LocalDateTime createdAt) {
        this.createdAt = createdAt;
    }
    
    public LocalDateTime getUpdatedAt() {
        return updatedAt;
    }
    
    public void setUpdatedAt(LocalDateTime updatedAt) {
        this.updatedAt = updatedAt;
    }
}