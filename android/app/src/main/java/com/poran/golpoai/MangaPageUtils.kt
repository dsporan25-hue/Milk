package com.poran.golpoai

/**
 * Pure Kotlin helper utilities tested via JUnit in CI.
 */
object MangaPageUtils {
    private val BENGALI_DIGITS = charArrayOf('০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯')

    fun toBengaliDigits(number: Int): String {
        return number.toString().map { ch ->
            if (ch in '0'..'9') BENGALI_DIGITS[ch - '0'] else ch
        }.joinToString("")
    }

    fun sanitizeFileName(raw: String): String {
        val cleaned = raw
            .trim()
            .replace(Regex("[<>:\"/\\\\|?*\\x00-\\x1F]"), "")
            .replace(Regex("\\s+"), "-")
            .take(48)
        return cleaned.ifBlank { "poran-golpo-manga" }
    }

    fun resolveMimeType(path: String): String {
        val ext = path.substringAfterLast('.', "").lowercase()
        return when (ext) {
            "html", "htm" -> "text/html"
            "js", "mjs" -> "text/javascript"
            "css" -> "text/css"
            "json" -> "application/json"
            "webmanifest" -> "application/manifest+json"
            "svg" -> "image/svg+xml"
            "png" -> "image/png"
            "jpg", "jpeg" -> "image/jpeg"
            "webp" -> "image/webp"
            "woff2" -> "font/woff2"
            "woff" -> "font/woff"
            else -> "application/octet-stream"
        }
    }
}
