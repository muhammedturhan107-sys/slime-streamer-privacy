# SLIME MC — SFTP Panel

Render üzerinde çalışan, oturum açma korumalı özel SFTP paneli.

## Özellikler
- Yönetici hesabı: `mami` (parola Render ortam değişkeninde tutulur).
- SFTP sırları yalnızca sunucu tarafındaki environment variables içinden okunur.
- SFTP bilgileri, doğrulanmış yönetici oturumu ve tetikleyici olayı sonrasında gösterilir.
- Tetikleme API'si `POST /api/trigger` ile hazırdır.
- Sağlık kontrolü: `GET /healthz`.

## Önemli Minecraft sınırı
Paper sunucusunun standart sunucu-durum sorgusu sohbet mesajlarını dışarıya aktarmaz. Bu nedenle `sftp bilgilerii` mesajını otomatik algılamak için sunucu tarafında veya yetkili bir istemcide çalışan bir sohbet köprüsü gerekir. Bu depoda Paper eklentisi yoktur ve sunucuya kendi kendine bağlanıp sohbet okuyormuş gibi davranmaz.

Köprü, şu isteği göndermelidir:
- URL: `POST https://<render-domain>/api/trigger`
- Header: `Authorization: Bearer <TRIGGER_TOKEN>`
- JSON: `{"player":"mami","message":"sftp bilgilerii"}`

Webhook yalnızca doğru token, oyuncu adı ve tam cümle eşleşirse olayı kabul eder. Oyuncu adı tek başına kimlik doğrulaması değildir; token güvenilir köprüde gizli tutulmalıdır.

## Render kurulumu
1. Bu dalı Blueprint olarak Render'a bağla.
2. `ADMIN_PASSWORD` için uzun ve benzersiz bir parola belirle.
3. `SFTP_HOST`, `SFTP_USERNAME` ve `SFTP_PASSWORD` değerlerini Render Environment bölümüne gir.
4. `SESSION_SECRET` ve `TRIGGER_TOKEN` Render tarafından oluşturulur.
5. Deploy tamamlanınca `/healthz` adresi `{"ok":true}` döndürmelidir.

SFTP kimlik bilgilerini GitHub dosyalarına, sohbet mesajlarına veya herkese açık kayıtlara yazma.
