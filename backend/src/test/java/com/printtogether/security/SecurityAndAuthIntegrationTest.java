package com.printtogether.security;

import com.printtogether.entity.User;
import com.printtogether.entity.UserRole;
import com.printtogether.otp.OtpSender;
import com.printtogether.repository.UserRepository;
import jakarta.servlet.http.Cookie;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.transaction.annotation.Transactional;

import java.util.concurrent.atomic.AtomicReference;

import static org.junit.jupiter.api.Assertions.assertNotEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.doAnswer;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.cookie;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@Transactional
class SecurityAndAuthIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @MockitoBean
    private OtpSender otpSender;

    private Cookie fetchCsrfCookie() throws Exception {
        MvcResult result = mockMvc.perform(get("/api/csrf"))
                .andExpect(status().isNoContent())
                .andExpect(cookie().exists("XSRF-TOKEN"))
                .andReturn();
        Cookie xsrf = result.getResponse().getCookie("XSRF-TOKEN");
        assertNotNull(xsrf);
        return xsrf;
    }

    @Test
    void blocksMissingAndInvalidCsrfTokensAndAllowsValidCsrfFlow() throws Exception {
        Cookie xsrf = fetchCsrfCookie();

        // Missing CSRF -> 403
        mockMvc.perform(post("/api/orders/estimate")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"pageCounts\":[2],\"colorMode\":\"BW\",\"pageSelection\":\"ALL\",\"copies\":1,\"printSides\":\"SINGLE\"}"))
                .andExpect(status().isForbidden());

        // Invalid CSRF -> 403
        mockMvc.perform(post("/api/orders/estimate")
                        .cookie(xsrf)
                        .header("X-XSRF-TOKEN", "tampered-invalid-token")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"pageCounts\":[2],\"colorMode\":\"BW\",\"pageSelection\":\"ALL\",\"copies\":1,\"printSides\":\"SINGLE\"}"))
                .andExpect(status().isForbidden());

        // Valid CSRF -> 200
        mockMvc.perform(post("/api/orders/estimate")
                        .cookie(xsrf)
                        .header("X-XSRF-TOKEN", xsrf.getValue())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"pageCounts\":[2],\"colorMode\":\"BW\",\"pageSelection\":\"ALL\",\"copies\":1,\"printSides\":\"SINGLE\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.finalTotal").value(10.0));
    }

    @Test
    void verifiesCustomerOtpFlowCsrfSessionFixationAndBlocksOperatorEndpoints() throws Exception {
        AtomicReference<String> capturedOtp = new AtomicReference<>();
        doAnswer(inv -> {
            capturedOtp.set(inv.getArgument(1));
            return null;
        }).when(otpSender).sendOtp(anyString(), anyString());

        Cookie xsrf = fetchCsrfCookie();

        mockMvc.perform(post("/api/auth/otp/request")
                        .cookie(xsrf)
                        .header("X-XSRF-TOKEN", xsrf.getValue())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"mobile\":\"9845099887\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.expiresInSeconds").value(300));

        assertNotNull(capturedOtp.get());

        // Start with a pre-existing anonymous session to prove session ID rotates on login
        MockHttpSession preLoginSession = new MockHttpSession();
        String sessionIdBefore = preLoginSession.getId();

        MvcResult verifyResult = mockMvc.perform(post("/api/auth/otp/verify")
                        .session(preLoginSession)
                        .cookie(xsrf)
                        .header("X-XSRF-TOKEN", xsrf.getValue())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"mobile\":\"9845099887\",\"otp\":\"" + capturedOtp.get() + "\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.role").value("CUSTOMER"))
                .andReturn();

        MockHttpSession authSession = (MockHttpSession) verifyResult.getRequest().getSession(false);
        assertNotNull(authSession);
        assertNotEquals(sessionIdBefore, authSession.getId());

        // Customer can access /api/me
        mockMvc.perform(get("/api/me").session(authSession))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.mobile").value("+919845099887"));

        // Customer CANNOT access operator endpoints -> 403
        mockMvc.perform(get("/api/operator/me").session(authSession))
                .andExpect(status().isForbidden());

        // Logout invalidates session
        mockMvc.perform(post("/api/auth/logout")
                        .session(authSession)
                        .cookie(xsrf)
                        .header("X-XSRF-TOKEN", xsrf.getValue()))
                .andExpect(status().isNoContent());

        mockMvc.perform(get("/api/me"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void enforcesOperatorLoginSessionFixationRoleSeparationAndLogout() throws Exception {
        mockMvc.perform(get("/api/me")).andExpect(status().isUnauthorized());
        mockMvc.perform(get("/api/operator/me")).andExpect(status().isUnauthorized());

        User operator = new User();
        operator.setRole(UserRole.OPERATOR);
        operator.setFullName("Test Operator");
        operator.setMobile("+919876500199");
        operator.setPasswordHash(passwordEncoder.encode("StrongTestPass!123"));
        operator.setActive(true);
        userRepository.save(operator);

        Cookie xsrf = fetchCsrfCookie();
        MockHttpSession preLoginSession = new MockHttpSession();
        String sessionIdBefore = preLoginSession.getId();

        MvcResult loginResult = mockMvc.perform(post("/api/operator/auth/login")
                        .session(preLoginSession)
                        .cookie(xsrf)
                        .header("X-XSRF-TOKEN", xsrf.getValue())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"identifier\":\"9876500199\",\"password\":\"StrongTestPass!123\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.role").value("OPERATOR"))
                .andReturn();

        MockHttpSession session = (MockHttpSession) loginResult.getRequest().getSession(false);
        assertNotNull(session);
        assertNotEquals(sessionIdBefore, session.getId());

        // Operator can access /api/operator/me
        mockMvc.perform(get("/api/operator/me").session(session))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.fullName").value("Test Operator"));

        // Operator role CANNOT access customer-only /api/me -> 403
        mockMvc.perform(get("/api/me").session(session))
                .andExpect(status().isForbidden());

        // Logout invalidates the session
        mockMvc.perform(post("/api/operator/auth/logout")
                        .cookie(xsrf)
                        .header("X-XSRF-TOKEN", xsrf.getValue())
                        .session(session))
                .andExpect(status().isNoContent());

        mockMvc.perform(get("/api/operator/me"))
                .andExpect(status().isUnauthorized());
    }
}
