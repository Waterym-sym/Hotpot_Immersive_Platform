package com.hotpot.culture.controller;

import com.hotpot.culture.config.JwtTokenProvider;
import com.hotpot.culture.dto.ApiResponse;
import com.hotpot.culture.dto.JwtResponse;
import com.hotpot.culture.dto.LoginRequest;
import com.hotpot.culture.dto.RegisterRequest;
import com.hotpot.culture.entity.jpa.UserEntity;
import com.hotpot.culture.repository.jpa.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/auth")
@RequiredArgsConstructor
public class AuthController {

    private final AuthenticationManager authenticationManager;
    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtTokenProvider tokenProvider;

    @PostMapping("/login")
    public ApiResponse<JwtResponse> authenticateUser(@RequestBody LoginRequest loginRequest) {
        Authentication authentication = authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(
                        loginRequest.getUsername(),
                        loginRequest.getPassword()
                )
        );

        SecurityContextHolder.getContext().setAuthentication(authentication);
        String jwt = tokenProvider.generateToken(authentication);
        
        UserEntity user = userRepository.findByUsername(loginRequest.getUsername()).get();
        
        return ApiResponse.success(new JwtResponse(jwt, user.getUsername(), user.getNickname()));
    }

    @PostMapping("/register")
    public ApiResponse<String> registerUser(@RequestBody RegisterRequest registerRequest) {
        if (userRepository.existsByUsername(registerRequest.getUsername())) {
            return ApiResponse.error(400, "Username is already taken!");
        }

        UserEntity user = UserEntity.builder()
                .username(registerRequest.getUsername())
                .passwordHash(passwordEncoder.encode(registerRequest.getPassword()))
                .nickname(registerRequest.getNickname())
                .phoneNumber(registerRequest.getPhoneNumber())
                .level(1)
                .exp(0)
                .build();

        userRepository.save(user);

        return ApiResponse.success("User registered successfully");
    }
}
