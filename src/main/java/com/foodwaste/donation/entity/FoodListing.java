package com.foodwaste.donation.entity;

import com.foodwaste.donation.enums.FoodListingStatus;
import jakarta.persistence.*;

import java.time.LocalDateTime;

@Entity
@Table(name = "food_listings")
public class FoodListing {
    
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "restaurant_id", nullable = false)
    private User restaurant;
    
    @Column(name = "food_type", nullable = false)
    private String foodType;
    
    @Column(nullable = false)
    private Double quantity;
    
    @Column(name = "quantity_unit", nullable = false)
    private String quantityUnit;
    
    @Column(name = "expiry_time", nullable = false)
    private LocalDateTime expiryTime;
    
    @Column(name = "pickup_time")
    private LocalDateTime pickupTime;
    
    @Column(name = "pickup_deadline")
    private LocalDateTime pickupDeadline;
    
    @Column(name = "storage_requirements")
    private String storageRequirements;
    
    @Column(name = "description")
    private String description;
    
    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private FoodListingStatus status;
    
    @Column(name = "created_at")
    private LocalDateTime createdAt;
    
    @Column(name = "updated_at")
    private LocalDateTime updatedAt;
    
    @PrePersist
    protected void onCreate() {
        createdAt = LocalDateTime.now();
        updatedAt = LocalDateTime.now();
        if (status == null) {
            status = FoodListingStatus.AVAILABLE;
        }
    }
    
    @PreUpdate
    protected void onUpdate() {
        updatedAt = LocalDateTime.now();
    }
    
    // Constructors
    public FoodListing() {}
    
    public FoodListing(User restaurant, String foodType, Double quantity, String quantityUnit,
                      LocalDateTime expiryTime, LocalDateTime pickupTime, LocalDateTime pickupDeadline,
                      String storageRequirements, String description) {
        this.restaurant = restaurant;
        this.foodType = foodType;
        this.quantity = quantity;
        this.quantityUnit = quantityUnit;
        this.expiryTime = expiryTime;
        this.pickupTime = pickupTime;
        this.pickupDeadline = pickupDeadline;
        this.storageRequirements = storageRequirements;
        this.description = description;
        this.status = FoodListingStatus.AVAILABLE;
    }
    
    // Getters and Setters
    public Long getId() {
        return id;
    }
    
    public void setId(Long id) {
        this.id = id;
    }
    
    public User getRestaurant() {
        return restaurant;
    }
    
    public void setRestaurant(User restaurant) {
        this.restaurant = restaurant;
    }
    
    public String getFoodType() {
        return foodType;
    }
    
    public void setFoodType(String foodType) {
        this.foodType = foodType;
    }
    
    public Double getQuantity() {
        return quantity;
    }
    
    public void setQuantity(Double quantity) {
        this.quantity = quantity;
    }
    
    public String getQuantityUnit() {
        return quantityUnit;
    }
    
    public void setQuantityUnit(String quantityUnit) {
        this.quantityUnit = quantityUnit;
    }
    
    public LocalDateTime getExpiryTime() {
        return expiryTime;
    }
    
    public void setExpiryTime(LocalDateTime expiryTime) {
        this.expiryTime = expiryTime;
    }
    
    public LocalDateTime getPickupTime() {
        return pickupTime;
    }
    
    public void setPickupTime(LocalDateTime pickupTime) {
        this.pickupTime = pickupTime;
    }
    
    public LocalDateTime getPickupDeadline() {
        return pickupDeadline;
    }
    
    public void setPickupDeadline(LocalDateTime pickupDeadline) {
        this.pickupDeadline = pickupDeadline;
    }
    
    public String getStorageRequirements() {
        return storageRequirements;
    }
    
    public void setStorageRequirements(String storageRequirements) {
        this.storageRequirements = storageRequirements;
    }
    
    public String getDescription() {
        return description;
    }
    
    public void setDescription(String description) {
        this.description = description;
    }
    
    public FoodListingStatus getStatus() {
        return status;
    }
    
    public void setStatus(FoodListingStatus status) {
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