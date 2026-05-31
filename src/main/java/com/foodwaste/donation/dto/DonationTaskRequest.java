package com.foodwaste.donation.dto;

import jakarta.validation.constraints.Future;

import java.time.LocalDateTime;

public class DonationTaskRequest {
    
    @Future
    private LocalDateTime pickupTime;
    
    @Future
    private LocalDateTime pickupEta;
    
    private String pickupNotes;
    
    public DonationTaskRequest() {}
    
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
}