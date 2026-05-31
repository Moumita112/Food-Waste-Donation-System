package com.foodwaste.donation;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.foodwaste.donation.dto.FoodListingRequest;
import com.foodwaste.donation.dto.RegisterRequest;
import com.foodwaste.donation.enums.UserRole;
import com.foodwaste.donation.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureWebMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.Map;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureWebMvc
@ActiveProfiles("test")
@Transactional
class IntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Autowired
    private ObjectMapper objectMapper;

    private String restaurantToken;
    private String ngoToken;
    private Long restaurantId;
    private Long ngoId;

    @BeforeEach
    void setUp() throws Exception {
        // Register and login restaurant
        RegisterRequest restaurantRequest = createRegisterRequest(
                "restaurant@test.com", "password", UserRole.RESTAURANT,
                "Test Restaurant", "123 Restaurant St", 40.7128, -74.0060);

        mockMvc.perform(post("/api/auth/register")
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(restaurantRequest)))
                .andExpect(status().isOk());

        MvcResult loginResult = mockMvc.perform(post("/api/auth/login")
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(
                        new com.foodwaste.donation.dto.AuthRequest("restaurant@test.com", "password"))))
                .andExpect(status().isOk())
                .andReturn();

        restaurantToken = extractToken(loginResult);
        restaurantId = getUserIdByEmail("restaurant@test.com");

        // Register and login NGO
        RegisterRequest ngoRequest = createRegisterRequest(
                "ngo@test.com", "password", UserRole.NGO,
                "Test NGO", "456 NGO Ave", 40.7580, -73.9855);

        mockMvc.perform(post("/api/auth/register")
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(ngoRequest)))
                .andExpect(status().isOk());

        MvcResult ngoLoginResult = mockMvc.perform(post("/api/auth/login")
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(
                        new com.foodwaste.donation.dto.AuthRequest("ngo@test.com", "password"))))
                .andExpect(status().isOk())
                .andReturn();

        ngoToken = extractToken(ngoLoginResult);
        ngoId = getUserIdByEmail("ngo@test.com");
    }

    @Test
    void testCompleteFoodDonationFlow() throws Exception {
        // 1. Restaurant creates food listing
        FoodListingRequest foodRequest = new FoodListingRequest();
        foodRequest.setFoodType("Fresh Vegetables");
        foodRequest.setQuantity(10.0);  // Double — matches entity type
        foodRequest.setQuantityUnit("kg");
        foodRequest.setExpiryTime(LocalDateTime.now().plusDays(1));
        foodRequest.setPickupDeadline(LocalDateTime.now().plusHours(12));
        foodRequest.setDescription("Fresh vegetables in good condition");

        MvcResult createResult = mockMvc.perform(post("/api/restaurant/food/list")
                        .header("Authorization", "Bearer " + restaurantToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(foodRequest)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.foodType").value("Fresh Vegetables"))
                .andExpect(jsonPath("$.quantity").value(10.0))
                .andExpect(jsonPath("$.status").value("AVAILABLE"))
                .andReturn();

        String foodListingId = extractIdFromResult(createResult);

        // 2. NGO finds available food nearby
        mockMvc.perform(get("/api/ngo/food/available-nearby")
                        .header("Authorization", "Bearer " + ngoToken)
                        .param("latitude", "40.7580")
                        .param("longitude", "-73.9855")
                        .param("radiusKm", "10"))
                .andExpect(status().isOk());

        // 3. NGO claims the food — use a map to build request (no all-args constructor)
        Map<String, Object> claimBody = new HashMap<>();
        claimBody.put("pickupTime", LocalDateTime.now().plusHours(2).toString());
        claimBody.put("pickupNotes", "Will pickup on time");

        MvcResult claimResult = mockMvc.perform(post("/api/ngo/food/claim/" + foodListingId)
                        .header("Authorization", "Bearer " + ngoToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(claimBody)))
                .andExpect(status().isOk())
                .andReturn();

        String taskId = extractIdFromResult(claimResult);

        // 4. Verify food listing status changed to CLAIMED
        mockMvc.perform(get("/api/restaurant/food/" + foodListingId)
                        .header("Authorization", "Bearer " + restaurantToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("CLAIMED"));

        // 5. NGO confirms pickup — status becomes COMPLETED (not CONFIRMED)
        mockMvc.perform(post("/api/ngo/donations/" + taskId + "/confirm")
                        .header("Authorization", "Bearer " + ngoToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("COMPLETED"));

        // 6. Verify food listing is now DELIVERED
        mockMvc.perform(get("/api/restaurant/food/" + foodListingId)
                        .header("Authorization", "Bearer " + restaurantToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("DELIVERED"));
    }

    @Test
    void testUnauthorizedAccess() throws Exception {
        mockMvc.perform(get("/api/restaurant/food/my-history"))
                .andExpect(status().isUnauthorized());

        mockMvc.perform(get("/api/ngo/food/available-nearby"))
                .andExpect(status().isUnauthorized());

        mockMvc.perform(get("/api/admin/stats"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void testRoleBasedAccess() throws Exception {
        // NGO trying to access restaurant endpoint
        mockMvc.perform(post("/api/restaurant/food/list")
                        .header("Authorization", "Bearer " + ngoToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{}"))
                .andExpect(status().isForbidden());

        // Restaurant trying to access NGO endpoint
        mockMvc.perform(post("/api/ngo/food/claim/1")
                        .header("Authorization", "Bearer " + restaurantToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{}"))
                .andExpect(status().isForbidden());
    }

    // ── Helpers ─────────────────────────────────────────────────────────────

    private RegisterRequest createRegisterRequest(String email, String password, UserRole role,
                                                  String organizationName, String address,
                                                  double latitude, double longitude) {
        RegisterRequest request = new RegisterRequest();
        request.setEmail(email);
        request.setPassword(password);
        request.setRole(role);
        request.setOrganizationName(organizationName);
        request.setAddress(address);
        request.setLatitude(latitude);
        request.setLongitude(longitude);
        request.setPhoneNumber("1234567890");
        return request;
    }

    private String extractToken(MvcResult result) throws Exception {
        return objectMapper.readTree(result.getResponse().getContentAsString()).get("token").asText();
    }

    private String extractIdFromResult(MvcResult result) throws Exception {
        return objectMapper.readTree(result.getResponse().getContentAsString()).get("id").asText();
    }

    private Long getUserIdByEmail(String email) {
        return userRepository.findByEmail(email).orElseThrow().getId();
    }
}