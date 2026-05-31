package com.foodwaste.donation.repository;

import com.foodwaste.donation.entity.FoodListing;
import com.foodwaste.donation.entity.User;
import com.foodwaste.donation.enums.FoodListingStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;

@Repository
public interface FoodListingRepository extends JpaRepository<FoodListing, Long> {
    
    List<FoodListing> findByRestaurant(User restaurant);
    
    List<FoodListing> findByRestaurantAndStatus(User restaurant, FoodListingStatus status);
    
    List<FoodListing> findByStatus(FoodListingStatus status);
    
    @Query("SELECT f FROM FoodListing f WHERE f.status = :status AND f.expiryTime > :currentTime")
    List<FoodListing> findByStatusAndExpiryTimeAfter(@Param("status") FoodListingStatus status, 
                                                     @Param("currentTime") LocalDateTime currentTime);
    
    @Query("SELECT f FROM FoodListing f WHERE f.status = :status AND f.expiryTime > :currentTime AND " +
           "(6371 * acos(cos(radians(:latitude)) * cos(radians(f.restaurant.latitude)) * " +
           "cos(radians(f.restaurant.longitude) - radians(:longitude)) + " +
           "sin(radians(:latitude)) * sin(radians(f.restaurant.latitude)))) < :radiusKm")
    List<FoodListing> findAvailableNearby(@Param("latitude") Double latitude, 
                                         @Param("longitude") Double longitude, 
                                         @Param("radiusKm") Double radiusKm, 
                                         @Param("status") FoodListingStatus status,
                                         @Param("currentTime") LocalDateTime currentTime);
}