package com.foodwaste.donation.dto;

import jakarta.validation.constraints.*;

import java.time.LocalDateTime;

public class FoodListingRequest {
    
    @NotBlank
    private String foodType;
    
    @NotNull
    @Positive
    private Double quantity;
    
    @NotBlank
    private String quantityUnit;
    
    @NotNull
    @Future
    private LocalDateTime expiryTime;
    
    private LocalDateTime pickupTime;
    
    @NotNull
    @Future
    private LocalDateTime pickupDeadline;
    
    private String storageRequirements;
    
    @Size(max = 500)
    private String description;
    
    public FoodListingRequest() {}
    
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
}