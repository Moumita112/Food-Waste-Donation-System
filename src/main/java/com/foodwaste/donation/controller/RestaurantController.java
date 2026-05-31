package com.foodwaste.donation.controller;

import com.foodwaste.donation.dto.FoodListingRequest;
import com.foodwaste.donation.entity.FoodListing;
import com.foodwaste.donation.entity.User;
import com.foodwaste.donation.service.AuthService;
import com.foodwaste.donation.service.FoodListingService;
import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/restaurant")
@CrossOrigin(origins = "*", maxAge = 3600)
public class RestaurantController {

    @Autowired
    private FoodListingService foodListingService;

    @Autowired
    private AuthService authService;

    @PostMapping("/food/list")
    @PreAuthorize("hasRole('RESTAURANT')")
    public ResponseEntity<FoodListing> createFoodListing(@Valid @RequestBody FoodListingRequest request) {
        User currentUser = authService.getCurrentUser();
        FoodListing foodListing = foodListingService.createFoodListing(request, currentUser);
        return ResponseEntity.ok(foodListing);
    }

    @GetMapping("/food/my-history")
    @PreAuthorize("hasRole('RESTAURANT')")
    public ResponseEntity<List<FoodListing>> getMyFoodHistory() {
        User currentUser = authService.getCurrentUser();
        List<FoodListing> foodListings = foodListingService.getFoodListingsByRestaurant(currentUser);
        return ResponseEntity.ok(foodListings);
    }

    @GetMapping("/food/{id}")
    @PreAuthorize("hasRole('RESTAURANT')")
    public ResponseEntity<FoodListing> getFoodListingById(@PathVariable Long id) {
        return foodListingService.getFoodListingById(id)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    /**
     * Update a food listing. Only the owning restaurant can update their listing.
     * Bug fix: previously called updateFoodListingStatus() which only saved the status field,
     * losing all other updated fields. Now uses updateFoodListing() which saves the full entity.
     */
    @PutMapping("/food/{id}")
    @PreAuthorize("hasRole('RESTAURANT')")
    public ResponseEntity<FoodListing> updateFoodListing(
            @PathVariable Long id,
            @Valid @RequestBody FoodListingRequest request) {
        User currentUser = authService.getCurrentUser();

        return foodListingService.getFoodListingById(id)
                .map(listing -> {
                    if (!listing.getRestaurant().getId().equals(currentUser.getId())) {
                        throw new RuntimeException("You can only update your own food listings");
                    }
                    // Apply all field updates
                    listing.setFoodType(request.getFoodType());
                    listing.setQuantity(request.getQuantity());
                    listing.setQuantityUnit(request.getQuantityUnit());
                    if (request.getExpiryTime() != null) listing.setExpiryTime(request.getExpiryTime());
                    if (request.getPickupTime() != null) listing.setPickupTime(request.getPickupTime());
                    if (request.getPickupDeadline() != null) listing.setPickupDeadline(request.getPickupDeadline());
                    listing.setStorageRequirements(request.getStorageRequirements());
                    listing.setDescription(request.getDescription());

                    FoodListing updatedListing = foodListingService.saveFoodListing(listing);
                    return ResponseEntity.ok(updatedListing);
                })
                .orElse(ResponseEntity.notFound().build());
    }

    @DeleteMapping("/food/{id}")
    @PreAuthorize("hasRole('RESTAURANT')")
    public ResponseEntity<?> deleteFoodListing(@PathVariable Long id) {
        User currentUser = authService.getCurrentUser();

        return foodListingService.getFoodListingById(id)
                .map(listing -> {
                    if (!listing.getRestaurant().getId().equals(currentUser.getId())) {
                        throw new RuntimeException("You can only delete your own food listings");
                    }
                    foodListingService.deleteFoodListing(id);
                    return ResponseEntity.ok().build();
                })
                .orElse(ResponseEntity.notFound().build());
    }
}