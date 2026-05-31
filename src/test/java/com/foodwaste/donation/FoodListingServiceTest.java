package com.foodwaste.donation;

import com.foodwaste.donation.entity.FoodListing;
import com.foodwaste.donation.entity.User;
import com.foodwaste.donation.enums.FoodListingStatus;
import com.foodwaste.donation.enums.UserRole;
import com.foodwaste.donation.repository.FoodListingRepository;
import com.foodwaste.donation.service.FoodListingService;
import com.foodwaste.donation.service.NotificationService;
import com.foodwaste.donation.service.UserService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.LocalDateTime;
import java.util.Arrays;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class FoodListingServiceTest {

    @Mock
    private FoodListingRepository foodListingRepository;

    @Mock
    private UserService userService;

    @Mock
    private NotificationService notificationService;

    @InjectMocks
    private FoodListingService foodListingService;

    private User testRestaurant;
    private FoodListing testFoodListing;

    @BeforeEach
    void setUp() {
        testRestaurant = new User();
        testRestaurant.setId(1L);
        testRestaurant.setEmail("restaurant@test.com");
        testRestaurant.setRole(UserRole.RESTAURANT);
        testRestaurant.setOrganizationName("Test Restaurant");
        testRestaurant.setLatitude(40.7128);
        testRestaurant.setLongitude(-74.0060);

        testFoodListing = new FoodListing();
        testFoodListing.setId(1L);
        testFoodListing.setRestaurant(testRestaurant);
        testFoodListing.setFoodType("Fresh Vegetables");
        testFoodListing.setQuantity(10.0);
        testFoodListing.setQuantityUnit("kg");
        testFoodListing.setExpiryTime(LocalDateTime.now().plusDays(1));
        testFoodListing.setPickupDeadline(LocalDateTime.now().plusHours(12));
        testFoodListing.setStatus(FoodListingStatus.AVAILABLE);
    }

    @Test
    void testCreateFoodListing_Success() {
        // Given
        FoodListing savedListing = new FoodListing();
        savedListing.setId(1L);
        savedListing.setRestaurant(testRestaurant);
        savedListing.setFoodType("Fresh Vegetables");
        savedListing.setQuantity(10.0);
        savedListing.setQuantityUnit("kg");
        savedListing.setStatus(FoodListingStatus.AVAILABLE);

        when(foodListingRepository.save(any(FoodListing.class))).thenReturn(savedListing);
        when(userService.findNearbyNgos(anyDouble(), anyDouble(), anyDouble())).thenReturn(Arrays.asList());

        // When
        com.foodwaste.donation.dto.FoodListingRequest request = new com.foodwaste.donation.dto.FoodListingRequest();
        request.setFoodType("Fresh Vegetables");
        request.setQuantity(10.0);
        request.setQuantityUnit("kg");
        request.setExpiryTime(LocalDateTime.now().plusDays(1));
        request.setPickupTime(null);
        request.setPickupDeadline(LocalDateTime.now().plusHours(12));
        request.setStorageRequirements("Refrigerated");
        request.setDescription("Fresh vegetables in good condition");

        FoodListing result = foodListingService.createFoodListing(request, testRestaurant);

        // Then
        assertNotNull(result);
        assertEquals("Fresh Vegetables", result.getFoodType());
        assertEquals(10.0, result.getQuantity());
        assertEquals("kg", result.getQuantityUnit());
        assertEquals(FoodListingStatus.AVAILABLE, result.getStatus());
        verify(foodListingRepository).save(any(FoodListing.class));
    }

    @Test
    void testGetFoodListingById_Success() {
        // Given
        when(foodListingRepository.findById(1L)).thenReturn(Optional.of(testFoodListing));

        // When
        Optional<FoodListing> result = foodListingService.getFoodListingById(1L);

        // Then
        assertTrue(result.isPresent());
        assertEquals(testFoodListing.getId(), result.get().getId());
        verify(foodListingRepository).findById(1L);
    }

    @Test
    void testGetFoodListingById_NotFound() {
        // Given
        when(foodListingRepository.findById(1L)).thenReturn(Optional.empty());

        // When
        Optional<FoodListing> result = foodListingService.getFoodListingById(1L);

        // Then
        assertFalse(result.isPresent());
        verify(foodListingRepository).findById(1L);
    }

    @Test
    void testGetFoodListingsByRestaurant() {
        // Given
        List<FoodListing> listings = Arrays.asList(testFoodListing);
        when(foodListingRepository.findByRestaurant(testRestaurant)).thenReturn(listings);

        // When
        List<FoodListing> result = foodListingService.getFoodListingsByRestaurant(testRestaurant);

        // Then
        assertNotNull(result);
        assertEquals(1, result.size());
        assertEquals(testFoodListing.getId(), result.get(0).getId());
        verify(foodListingRepository).findByRestaurant(testRestaurant);
    }

    @Test
    void testGetAvailableFoodListings() {
        // Given
        List<FoodListing> availableListings = Arrays.asList(testFoodListing);
        when(foodListingRepository.findByStatusAndExpiryTimeAfter(
            eq(FoodListingStatus.AVAILABLE), any(LocalDateTime.class)))
            .thenReturn(availableListings);

        // When
        List<FoodListing> result = foodListingService.getAvailableFoodListings();

        // Then
        assertNotNull(result);
        assertEquals(1, result.size());
        assertEquals(FoodListingStatus.AVAILABLE, result.get(0).getStatus());
        verify(foodListingRepository).findByStatusAndExpiryTimeAfter(
            eq(FoodListingStatus.AVAILABLE), any(LocalDateTime.class));
    }

    @Test
    void testGetAvailableFoodListingsNearby() {
        // Given
        List<FoodListing> nearbyListings = Arrays.asList(testFoodListing);
        when(foodListingRepository.findAvailableNearby(
            eq(40.7580), eq(-73.9855), eq(10.0),
            eq(FoodListingStatus.AVAILABLE), any(LocalDateTime.class)))
            .thenReturn(nearbyListings);

        // When
        List<FoodListing> result = foodListingService.getAvailableFoodListingsNearby(
            40.7580, -73.9855, 10.0);

        // Then
        assertNotNull(result);
        assertEquals(1, result.size());
        verify(foodListingRepository).findAvailableNearby(
            eq(40.7580), eq(-73.9855), eq(10.0),
            eq(FoodListingStatus.AVAILABLE), any(LocalDateTime.class));
    }

    @Test
    void testUpdateFoodListingStatus() {
        // Given
        when(foodListingRepository.findById(1L)).thenReturn(Optional.of(testFoodListing));
        when(foodListingRepository.save(any(FoodListing.class))).thenReturn(testFoodListing);

        // When
        FoodListing result = foodListingService.updateFoodListingStatus(1L, FoodListingStatus.CLAIMED);

        // Then
        assertNotNull(result);
        assertEquals(FoodListingStatus.CLAIMED, result.getStatus());
        verify(foodListingRepository).findById(1L);
        verify(foodListingRepository).save(testFoodListing);
    }

    @Test
    void testDeleteFoodListing() {
        // When
        foodListingService.deleteFoodListing(1L);

        // Then
        verify(foodListingRepository).deleteById(1L);
    }

    @Test
    void testCreateFoodListing_WithNotifications() {
        // Given
        User nearbyNgo = new User();
        nearbyNgo.setId(2L);
        nearbyNgo.setEmail("ngo@test.com");
        nearbyNgo.setRole(UserRole.NGO);

        List<User> nearbyNgos = Arrays.asList(nearbyNgo);
        
        when(foodListingRepository.save(any(FoodListing.class))).thenReturn(testFoodListing);
        when(userService.findNearbyNgos(anyDouble(), anyDouble(), anyDouble())).thenReturn(nearbyNgos);

        // When
        com.foodwaste.donation.dto.FoodListingRequest request = new com.foodwaste.donation.dto.FoodListingRequest();
        request.setFoodType("Fresh Vegetables");
        request.setQuantity(10.0);
        request.setQuantityUnit("kg");
        request.setExpiryTime(LocalDateTime.now().plusDays(1));
        request.setPickupTime(null);
        request.setPickupDeadline(LocalDateTime.now().plusHours(12));
        request.setStorageRequirements("Refrigerated");
        request.setDescription("Fresh vegetables");

        foodListingService.createFoodListing(request, testRestaurant);

        // Then
        verify(notificationService).createNotification(
            eq(nearbyNgo),
            contains("New food donation available"),
            eq("FOOD_AVAILABLE"),
            eq(testFoodListing.getId())
        );
    }
}