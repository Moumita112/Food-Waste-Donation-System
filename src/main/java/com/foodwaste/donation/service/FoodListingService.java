package com.foodwaste.donation.service;

import com.foodwaste.donation.dto.FoodListingRequest;
import com.foodwaste.donation.entity.FoodListing;
import com.foodwaste.donation.entity.User;
import com.foodwaste.donation.enums.FoodListingStatus;
import com.foodwaste.donation.repository.FoodListingRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

@Service
public class FoodListingService {

    @Autowired
    private FoodListingRepository foodListingRepository;

    @Autowired
    private UserService userService;

    @Autowired
    private NotificationService notificationService;

    public FoodListing createFoodListing(FoodListingRequest request, User restaurant) {
        FoodListing foodListing = new FoodListing();
        foodListing.setRestaurant(restaurant);
        foodListing.setFoodType(request.getFoodType());
        foodListing.setQuantity(request.getQuantity());
        foodListing.setQuantityUnit(request.getQuantityUnit());
        foodListing.setExpiryTime(request.getExpiryTime());
        foodListing.setPickupTime(request.getPickupTime());
        foodListing.setPickupDeadline(request.getPickupDeadline());
        foodListing.setStorageRequirements(request.getStorageRequirements());
        foodListing.setDescription(request.getDescription());
        foodListing.setStatus(FoodListingStatus.AVAILABLE);

        FoodListing savedListing = foodListingRepository.save(foodListing);

        // Find nearby NGOs and send notifications
        List<User> nearbyNgos = userService.findNearbyNgos(
                restaurant.getLatitude(), 
                restaurant.getLongitude(), 
                10.0 // 10km radius
        );

        for (User ngo : nearbyNgos) {
            notificationService.createNotification(
                    ngo,
                    "New food donation available nearby: " + savedListing.getFoodType(),
                    "FOOD_AVAILABLE",
                    savedListing.getId()
            );
        }

        return savedListing;
    }

    public Optional<FoodListing> getFoodListingById(Long id) {
        return foodListingRepository.findById(id);
    }

    public List<FoodListing> getFoodListingsByRestaurant(User restaurant) {
        return foodListingRepository.findByRestaurant(restaurant);
    }

    public List<FoodListing> getAvailableFoodListings() {
        return foodListingRepository.findByStatusAndExpiryTimeAfter(
                FoodListingStatus.AVAILABLE, 
                LocalDateTime.now()
        );
    }

    public List<FoodListing> getAvailableFoodListingsNearby(Double latitude, Double longitude, Double radiusKm) {
        return foodListingRepository.findAvailableNearby(
                latitude, 
                longitude, 
                radiusKm, 
                FoodListingStatus.AVAILABLE,
                LocalDateTime.now()
        );
    }

    public FoodListing updateFoodListingStatus(Long id, FoodListingStatus status) {
        FoodListing foodListing = foodListingRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Food listing not found"));
        
        foodListing.setStatus(status);
        return foodListingRepository.save(foodListing);
    }

    public void deleteFoodListing(Long id) {
        foodListingRepository.deleteById(id);
    }

    public FoodListing saveFoodListing(FoodListing foodListing) {
        return foodListingRepository.save(foodListing);
    }

    public List<FoodListing> getAllFoodListings() {
        return foodListingRepository.findAll();
    }
}