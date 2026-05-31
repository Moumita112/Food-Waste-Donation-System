package com.foodwaste.donation.controller;

import com.foodwaste.donation.dto.DonationTaskRequest;
import com.foodwaste.donation.entity.DonationTask;
import com.foodwaste.donation.entity.FoodListing;
import com.foodwaste.donation.entity.User;
import com.foodwaste.donation.service.AuthService;
import com.foodwaste.donation.service.DonationTaskService;
import com.foodwaste.donation.service.FoodListingService;
import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/ngo")
@CrossOrigin(origins = "*", maxAge = 3600)
public class NgoController {

    @Autowired
    private FoodListingService foodListingService;

    @Autowired
    private DonationTaskService donationTaskService;

    @Autowired
    private AuthService authService;

    @GetMapping("/food/available-nearby")
    @PreAuthorize("hasRole('NGO')")
    public ResponseEntity<List<FoodListing>> getAvailableFoodNearby(
            @RequestParam(required = false) Double latitude,
            @RequestParam(required = false) Double longitude,
            @RequestParam(defaultValue = "10.0") Double radiusKm) {
        User currentUser = authService.getCurrentUser();
        // Use provided coordinates; fall back to user's stored location
        Double lat = (latitude != null) ? latitude : currentUser.getLatitude();
        Double lon = (longitude != null) ? longitude : currentUser.getLongitude();
        if (lat == null || lon == null) {
            return ResponseEntity.badRequest().build();
        }
        List<FoodListing> foodListings = foodListingService.getAvailableFoodListingsNearby(lat, lon, radiusKm);
        return ResponseEntity.ok(foodListings);
    }

    @PostMapping("/food/claim/{id}")
    @PreAuthorize("hasRole('NGO')")
    public ResponseEntity<DonationTask> claimFood(
            @PathVariable Long id, 
            @Valid @RequestBody DonationTaskRequest request) {
        User currentUser = authService.getCurrentUser();
        DonationTask donationTask = donationTaskService.claimFoodListing(id, currentUser, request);
        return ResponseEntity.ok(donationTask);
    }

    @GetMapping("/donations/my-tasks")
    @PreAuthorize("hasRole('NGO')")
    public ResponseEntity<List<DonationTask>> getMyDonationTasks() {
        User currentUser = authService.getCurrentUser();
        List<DonationTask> donationTasks = donationTaskService.getDonationTasksByNgo(currentUser);
        return ResponseEntity.ok(donationTasks);
    }

    @GetMapping("/donations/{id}")
    @PreAuthorize("hasRole('NGO')")
    public ResponseEntity<DonationTask> getDonationTaskById(@PathVariable Long id) {
        User currentUser = authService.getCurrentUser();
        
        return donationTaskService.getDonationTaskById(id)
                .map(task -> {
                    if (!task.getNgo().getId().equals(currentUser.getId())) {
                        throw new RuntimeException("You can only view your own donation tasks");
                    }
                    return ResponseEntity.ok(task);
                })
                .orElse(ResponseEntity.notFound().build());
    }

    @PutMapping("/donations/{id}")
    @PreAuthorize("hasRole('NGO')")
    public ResponseEntity<DonationTask> updateDonationTask(
            @PathVariable Long id, 
            @Valid @RequestBody DonationTaskRequest request) {
        User currentUser = authService.getCurrentUser();
        
        return donationTaskService.getDonationTaskById(id)
                .map(task -> {
                    if (!task.getNgo().getId().equals(currentUser.getId())) {
                        throw new RuntimeException("You can only update your own donation tasks");
                    }
                    DonationTask updatedTask = donationTaskService.updateDonationTask(id, request);
                    return ResponseEntity.ok(updatedTask);
                })
                .orElse(ResponseEntity.notFound().build());
    }

    @PostMapping("/donations/{id}/confirm")
    @PreAuthorize("hasRole('NGO')")
    public ResponseEntity<DonationTask> confirmDonation(@PathVariable Long id) {
        User currentUser = authService.getCurrentUser();
        
        return donationTaskService.getDonationTaskById(id)
                .map(task -> {
                    if (!task.getNgo().getId().equals(currentUser.getId())) {
                        throw new RuntimeException("You can only confirm your own donation tasks");
                    }
                    DonationTask confirmedTask = donationTaskService.confirmDonationTask(id);
                    return ResponseEntity.ok(confirmedTask);
                })
                .orElse(ResponseEntity.notFound().build());
    }
}