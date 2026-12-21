package com.poran.golpoai

import org.junit.Assert.assertEquals
import org.junit.Test

class MangaPageUtilsTest {
    @Test
    fun convertsAsciiDigitsToBengali() {
        assertEquals("০", MangaPageUtils.toBengaliDigits(0))
        assertEquals("১২", MangaPageUtils.toBengaliDigits(12))
        assertEquals("২০২৬", MangaPageUtils.toBengaliDigits(2026))
    }

    @Test
    fun sanitizesUnsafeFileNames() {
        assertEquals("বর্ষার-রাত-মাঙ্গা", MangaPageUtils.sanitizeFileName("বর্ষার রাত: মাঙ্গা?"))
        assertEquals("poran-golpo-manga", MangaPageUtils.sanitizeFileName("   ///   "))
    }

    @Test
    fun resolvesWebAssetMimeTypes() {
        assertEquals("text/html", MangaPageUtils.resolveMimeType("www/index.html"))
        assertEquals("text/javascript", MangaPageUtils.resolveMimeType("assets/app.js"))
        assertEquals("font/woff2", MangaPageUtils.resolveMimeType("fonts/hind.woff2"))
    }
}
