package com.infiernodome.shared.notification;

import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;

/**
 * Adaptador local de notificaciones. Al configurar Meta WhatsApp Cloud API,
 * se sustituye por MetaWhatsAppCloudAdapter sin tocar BillingService ni ClassesService.
 */
@Slf4j
@Component
public class LogNotificationAdapter implements NotificationPort {

    @Override
    public void sendWhatsAppMessage(String phoneWhatsapp, String message) {
        log.info("[WhatsApp-DRY-RUN] to={} | msg={}", phoneWhatsapp, message);
    }
}
