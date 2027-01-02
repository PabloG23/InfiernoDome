package com.infiernodome.modules.media.port;

import java.time.Duration;

/**
 * Puerto Hexagonal para almacenamiento de archivos/fotos (Cloudflare R2 en producción).
 */
public interface MediaStoragePort {
    String upload(String objectKey, byte[] content, String contentType);
    String getSignedUrl(String objectKey, Duration ttl);
}
