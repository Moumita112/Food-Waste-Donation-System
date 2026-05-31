package com.foodwaste.donation.controller;

import com.foodwaste.donation.entity.FoodListing;
import com.foodwaste.donation.service.FoodListingService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/food")
@CrossOrigin(origins = "*", maxAge = 3600)
public class FoodController {

    @Autowired
    private FoodListingService foodListingService;

    @GetMapping("/available-nearby")
    public ResponseEntity<List<FoodListing>> getAvailableFoodNearby(
            @RequestParam Double latitude,
            @RequestParam Double longitude,
            @RequestParam(defaultValue = "10.0") Double radiusKm) {
        List<FoodListing> foodListings = foodListingService.getAvailableFoodListingsNearby(
                latitude, 
                longitude, 
                radiusKm
        );
        return ResponseEntity.ok(foodListings);
    }

    @GetMapping("/available")
    public ResponseEntity<List<FoodListing>> getAllAvailableFood() {
        List<FoodListing> foodListings = foodListingService.getAvailableFoodListings();
        return ResponseEntity.ok(foodListings);
    }

    @GetMapping("/{id}")
    public ResponseEntity<FoodListing> getFoodListingById(@PathVariable Long id) {
        return foodListingService.getFoodListingById(id)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }
}