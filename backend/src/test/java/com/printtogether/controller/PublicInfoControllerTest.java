package com.printtogether.controller;

import com.printtogether.config.CorsConfig;
import com.printtogether.entity.BusinessSettings;
import com.printtogether.repository.BusinessSettingsRepository;
import com.printtogether.security.SecurityConfig;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import java.math.BigDecimal;
import java.util.Optional;

import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(PublicInfoController.class)
@Import({SecurityConfig.class, CorsConfig.class})
@ActiveProfiles("test")
class PublicInfoControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private BusinessSettingsRepository settingsRepository;

    @Test
    void returnsPublicMetadataWithoutPrivatePickupAddress() throws Exception {
        BusinessSettings settings = new BusinessSettings();
        settings.setBusinessName("PrintTogether");
        settings.setPublicPickupArea("Home pickup available in Tambaram West.");
        settings.setPrivatePickupAddress("SECRET HOUSE 42");
        settings.setPrivatePickupInstructions("SECRET GATE CODE 9999");
        settings.setBusinessHours("6:00 AM - 12:00 Midnight (Daily)");
        settings.setBwRatePerSide(new BigDecimal("3.00"));
        settings.setColorRatePerSide(new BigDecimal("10.00"));
        settings.setMinimumOrderAmount(new BigDecimal("10.00"));
        settings.setAcceptingOrders(true);

        when(settingsRepository.findById(BusinessSettings.SINGLETON_ID))
                .thenReturn(Optional.of(settings));

        mockMvc.perform(get("/api/public/info"))
                .andExpect(status().isOk())
                .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_JSON))
                .andExpect(jsonPath("$.businessName").value("PrintTogether"))
                .andExpect(jsonPath("$.publicPickupArea").value("Home pickup available in Tambaram West."))
                .andExpect(jsonPath("$.bwRatePerSide").value(3.00))
                .andExpect(jsonPath("$.colorRatePerSide").value(10.00))
                .andExpect(jsonPath("$.minimumOrderAmount").value(10.00))
                .andExpect(jsonPath("$.acceptingOrders").value(true))
                .andExpect(jsonPath("$.privatePickupAddress").doesNotExist())
                .andExpect(jsonPath("$.privatePickupInstructions").doesNotExist());
    }
}
