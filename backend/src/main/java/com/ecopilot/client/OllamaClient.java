package com.ecopilot.client;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;

@Slf4j
@Component
public class OllamaClient {

    @Value("${ecopilot.ollama.base-url}")
    private String baseUrl;

    @Value("${ecopilot.ollama.model}")
    private String model;

    @Value("${ecopilot.ollama.connect-timeout-ms:5000}")
    private int connectTimeoutMs;

    @Value("${ecopilot.ollama.read-timeout-ms:30000}")
    private int readTimeoutMs;

    private final ObjectMapper objectMapper = new ObjectMapper();

    public String generateChatResponse(String prompt) throws Exception {
        String chatEndpoint = baseUrl + "/api/chat";
        log.info("Sending chat request to Ollama endpoint: {} with model: {}", chatEndpoint, model);

        String requestBody = objectMapper.writeValueAsString(
                new ChatRequest(model, new Message[]{new Message("user", prompt)}, false)
        );

        HttpClient client = HttpClient.newBuilder()
                .connectTimeout(Duration.ofMillis(connectTimeoutMs))
                .build();

        HttpRequest request = HttpRequest.newBuilder()
                .uri(URI.create(chatEndpoint))
                .header("Content-Type", "application/json")
                .timeout(Duration.ofMillis(readTimeoutMs))
                .POST(HttpRequest.BodyPublishers.ofString(requestBody))
                .build();

        HttpResponse<String> response = client.send(request, HttpResponse.BodyHandlers.ofString());

        if (response.statusCode() == 200) {
            JsonNode rootNode = objectMapper.readTree(response.body());
            JsonNode contentNode = rootNode.path("message").path("content");
            if (!contentNode.isMissingNode()) {
                return contentNode.asText();
            }
            log.warn("Ollama response missing message.content node: {}", response.body());
            return response.body();
        } else {
            log.error("Ollama HTTP request failed with status code {}: {}", response.statusCode(), response.body());
            throw new RuntimeException("Ollama request failed with HTTP status code " + response.statusCode());
        }
    }

    private static record ChatRequest(String model, Message[] messages, boolean stream) {}
    private static record Message(String role, String content) {}
}
