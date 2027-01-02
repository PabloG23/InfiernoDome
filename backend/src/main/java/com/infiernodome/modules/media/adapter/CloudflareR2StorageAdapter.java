package com.infiernodome.modules.media.adapter;

import com.infiernodome.modules.media.port.MediaStoragePort;
import com.infiernodome.shared.exception.ApiException;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import software.amazon.awssdk.auth.credentials.AwsBasicCredentials;
import software.amazon.awssdk.auth.credentials.StaticCredentialsProvider;
import software.amazon.awssdk.core.sync.RequestBody;
import software.amazon.awssdk.http.urlconnection.UrlConnectionHttpClient;
import software.amazon.awssdk.regions.Region;
import software.amazon.awssdk.services.s3.S3Client;
import software.amazon.awssdk.services.s3.model.GetObjectRequest;
import software.amazon.awssdk.services.s3.model.PutObjectRequest;
import software.amazon.awssdk.services.s3.presigner.S3Presigner;
import software.amazon.awssdk.services.s3.presigner.model.GetObjectPresignRequest;

import java.net.URI;
import java.time.Duration;

/**
 * Adaptador de Cloudflare R2 (compatible S3) usando el bucket infierno-dome-media.
 */
@Slf4j
@Component
public class CloudflareR2StorageAdapter implements MediaStoragePort {

    @Value("${app.r2.account-id:}")
    private String accountId;

    @Value("${app.r2.access-key:}")
    private String accessKey;

    @Value("${app.r2.secret-key:}")
    private String secretKey;

    @Value("${app.r2.bucket:infierno-dome-media}")
    private String bucket;

    @Override
    public String upload(String objectKey, byte[] content, String contentType) {
        ensureConfigured();
        try (S3Client client = buildClient()) {
            client.putObject(
                PutObjectRequest.builder()
                    .bucket(bucket)
                    .key(objectKey)
                    .contentType(contentType)
                    .build(),
                RequestBody.fromBytes(content)
            );
            return objectKey;
        }
    }

    @Override
    public String getSignedUrl(String objectKey, Duration ttl) {
        if (objectKey == null || objectKey.isBlank()) return null;
        if (objectKey.startsWith("http")) return objectKey;
        if (!isConfigured()) return objectKey;

        try (S3Presigner presigner = S3Presigner.builder()
                .endpointOverride(URI.create(endpoint()))
                .region(Region.of("auto"))
                .credentialsProvider(credentials())
                .build()) {
            var req = GetObjectPresignRequest.builder()
                .signatureDuration(ttl)
                .getObjectRequest(GetObjectRequest.builder().bucket(bucket).key(objectKey).build())
                .build();
            return presigner.presignGetObject(req).url().toString();
        }
    }

    private boolean isConfigured() {
        return accountId != null && !accountId.isBlank()
            && accessKey != null && !accessKey.isBlank()
            && secretKey != null && !secretKey.isBlank();
    }

    private void ensureConfigured() {
        if (!isConfigured()) {
            throw new ApiException(HttpStatus.SERVICE_UNAVAILABLE, "Cloudflare R2 no está configurado en las variables de entorno.");
        }
    }

    private String endpoint() {
        return "https://" + accountId + ".r2.cloudflarestorage.com";
    }

    private StaticCredentialsProvider credentials() {
        return StaticCredentialsProvider.create(AwsBasicCredentials.create(accessKey, secretKey));
    }

    private S3Client buildClient() {
        return S3Client.builder()
            .endpointOverride(URI.create(endpoint()))
            .region(Region.of("auto"))
            .credentialsProvider(credentials())
            .httpClientBuilder(UrlConnectionHttpClient.builder())
            .build();
    }
}
