package com.foodwaste.donation.service;

import com.foodwaste.donation.dto.DonationTaskRequest;
import com.foodwaste.donation.entity.DonationTask;
import com.foodwaste.donation.entity.FoodListing;
import com.foodwaste.donation.entity.User;
import com.foodwaste.donation.enums.DonationTaskStatus;
import com.foodwaste.donation.enums.FoodListingStatus;
import com.foodwaste.donation.repository.DonationTaskRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

@Service
public class DonationTaskService {

    @Autowired
    private DonationTaskRepository donationTaskRepository;

    @Autowired
    private FoodListingService foodListingService;

    @Autowired
    private NotificationService notificationService;

    @Transactional
    public DonationTask claimFoodListing(Long foodListingId, User ngo, DonationTaskRequest request) {
        FoodListing foodListing = foodListingService.getFoodListingById(foodListingId)
                .orElseThrow(() -> new RuntimeException("Food listing not found"));

        if (foodListing.getStatus() != FoodListingStatus.AVAILABLE) {
            throw new RuntimeException("Food listing is not available");
        }

        // Check if already claimed
        Optional<DonationTask> existingTask = donationTaskRepository.findByListingAndStatus(
                foodListing, DonationTaskStatus.PENDING);
        if (existingTask.isPresent()) {
            throw new RuntimeException("Food listing already claimed");
        }

        // Create donation task
        DonationTask donationTask = new DonationTask();
        donationTask.setListing(foodListing);
        donationTask.setNgo(ngo);
        donationTask.setPickupTime(request.getPickupTime());
        donationTask.setPickupEta(request.getPickupEta());
        donationTask.setPickupNotes(request.getPickupNotes());
        donationTask.setStatus(DonationTaskStatus.PENDING);

        DonationTask savedTask = donationTaskRepository.save(donationTask);

        // Update food listing status
        foodListingService.updateFoodListingStatus(foodListingId, FoodListingStatus.CLAIMED);

        // Notify restaurant
        notificationService.createNotification(
                foodListing.getRestaurant(),
                "Your food donation has been claimed by " + ngo.getOrganizationName(),
                "FOOD_CLAIMED",
                savedTask.getId()
        );

        return savedTask;
    }

    public Optional<DonationTask> getDonationTaskById(Long id) {
        return donationTaskRepository.findById(id);
    }

    public List<DonationTask> getDonationTasksByNgo(User ngo) {
        return donationTaskRepository.findByNgo(ngo);
    }

    public List<DonationTask> getDonationTasksByStatus(DonationTaskStatus status) {
        return donationTaskRepository.findByStatus(status);
    }

    @Transactional
    public DonationTask confirmDonationTask(Long taskId) {
        DonationTask donationTask = donationTaskRepository.findById(taskId)
                .orElseThrow(() -> new RuntimeException("Donation task not found"));

        donationTask.setStatus(DonationTaskStatus.COMPLETED);
        DonationTask savedTask = donationTaskRepository.save(donationTask);

        // Update food listing status to DELIVERED
        foodListingService.updateFoodListingStatus(
                donationTask.getListing().getId(),
                FoodListingStatus.DELIVERED
        );

        // Notify NGO that pickup is confirmed
        notificationService.createNotification(
                donationTask.getNgo(),
                "Pickup confirmed for " + donationTask.getListing().getFoodType() + ". Thank you for making a difference! 🌱",
                "DONATION_COMPLETED",
                savedTask.getId()
        );

        // Notify restaurant that food was picked up
        notificationService.createNotification(
                donationTask.getListing().getRestaurant(),
                "Your food donation (" + donationTask.getListing().getFoodType() + ") was successfully picked up by " + donationTask.getNgo().getOrganizationName() + " 🎉",
                "DONATION_COMPLETED",
                savedTask.getId()
        );

        return savedTask;
    }

    public DonationTask updateDonationTask(Long id, DonationTaskRequest request) {
        DonationTask donationTask = donationTaskRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Donation task not found"));

        donationTask.setPickupTime(request.getPickupTime());
        donationTask.setPickupEta(request.getPickupEta());
        donationTask.setPickupNotes(request.getPickupNotes());

        return donationTaskRepository.save(donationTask);
    }

    public void deleteDonationTask(Long id) {
        donationTaskRepository.deleteById(id);
    }

    public List<DonationTask> getAllDonationTasks() {
        return donationTaskRepository.findAll();
    }
}