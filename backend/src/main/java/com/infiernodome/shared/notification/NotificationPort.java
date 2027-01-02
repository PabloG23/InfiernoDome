package com.infiernodome.shared.notification;

/**
 * Puerto Hexagonal para notificaciones (WhatsApp Cloud API en producción, Log en desarrollo).
 */
public interface NotificationPort {
    void sendWhatsAppMessage(String phoneWhatsapp, String message);
}
