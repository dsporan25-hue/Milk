package com.poran.golpoai

import android.annotation.SuppressLint
import android.annotation.TargetApi
import android.app.Activity
import android.content.ContentValues
import android.content.Intent
import android.graphics.Color
import android.graphics.Typeface
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.os.Environment
import android.provider.MediaStore
import android.util.Base64
import android.view.Gravity
import android.view.View
import android.view.ViewGroup
import android.view.WindowInsets
import android.webkit.CookieManager
import android.webkit.JavascriptInterface
import android.webkit.RenderProcessGoneDetail
import android.webkit.WebResourceError
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.Button
import android.widget.FrameLayout
import android.widget.LinearLayout
import android.widget.TextView
import android.widget.Toast
import java.io.ByteArrayInputStream
import java.io.File
import java.io.FileOutputStream

/**
 * Pure zero-AndroidX host activity for PORAN GOLPO AI V1.0 (com.poran.golpoai).
 * Serves bundled web assets over https://porangolpo.androidplatform.net/ so IndexedDB
 * offline storage and Bengali Unicode fonts/rendering work reliably on Android 8-15.
 */
class MainActivity : Activity() {
    companion object {
        private const val APP_HOST = "porangolpo.androidplatform.net"
        private const val START_URL = "https://$APP_HOST/index.html"
    }

    private var webView: WebView? = null
    private var backCallback: Any? = null

    @TargetApi(Build.VERSION_CODES.TIRAMISU)
    private object Api33BackHelper {
        fun register(activity: Activity, onBack: () -> Unit): Any {
            val cb = android.window.OnBackInvokedCallback { onBack() }
            activity.onBackInvokedDispatcher.registerOnBackInvokedCallback(
                android.window.OnBackInvokedDispatcher.PRIORITY_DEFAULT,
                cb
            )
            return cb
        }

        fun unregister(activity: Activity, handle: Any?) {
            val cb = handle as? android.window.OnBackInvokedCallback ?: return
            activity.onBackInvokedDispatcher.unregisterOnBackInvokedCallback(cb)
        }
    }

    inner class PoranGolpoBridge {
        @JavascriptInterface
        fun isAndroidApp(): Boolean = true

        @JavascriptInterface
        fun saveBase64File(base64Data: String, rawFileName: String, mimeType: String): Boolean {
            return try {
                val cleanName = MangaPageUtils.sanitizeFileName(rawFileName.substringBeforeLast('.'))
                val ext = rawFileName.substringAfterLast('.', "pdf").lowercase()
                    .takeIf { it in setOf("pdf", "png", "jpg", "json") } ?: "pdf"
                val finalName = "$cleanName.$ext"
                val bytes = Base64.decode(base64Data, Base64.DEFAULT)

                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                    val values = ContentValues().apply {
                        put(MediaStore.Downloads.DISPLAY_NAME, finalName)
                        put(MediaStore.Downloads.MIME_TYPE, mimeType)
                        put(MediaStore.Downloads.RELATIVE_PATH, "${Environment.DIRECTORY_DOWNLOADS}/PoranGolpoAI")
                    }
                    val uri = contentResolver.insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, values)
                        ?: return false
                    contentResolver.openOutputStream(uri)?.use { it.write(bytes) } ?: return false
                } else {
                    val dir = File(
                        getExternalFilesDir(Environment.DIRECTORY_DOWNLOADS),
                        "PoranGolpoAI"
                    )
                    if (!dir.exists()) dir.mkdirs()
                    FileOutputStream(File(dir, finalName)).use { it.write(bytes) }
                }

                runOnUiThread {
                    Toast.makeText(
                        this@MainActivity,
                        "সংরক্ষিত হয়েছে: Downloads/PoranGolpoAI/$finalName",
                        Toast.LENGTH_LONG
                    ).show()
                }
                true
            } catch (err: Throwable) {
                runOnUiThread {
                    Toast.makeText(
                        this@MainActivity,
                        "ফাইল সংরক্ষণ ব্যর্থ: ${err.message ?: "অজানা ত্রুটি"}",
                        Toast.LENGTH_LONG
                    ).show()
                }
                false
            }
        }

        @JavascriptInterface
        fun openExternalUrl(url: String) {
            if (url.startsWith("https://")) {
                runOnUiThread {
                    try {
                        startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(url)))
                    } catch (_: Throwable) {
                    }
                }
            }
        }
    }

    private fun openBundledAsset(rawPath: String): WebResourceResponse {
        val clean = rawPath.removePrefix("/").substringBefore('?').substringBefore('#')
        if (clean.contains("..")) {
            return response("text/plain", "UTF-8", 403, "Forbidden", "Forbidden".toByteArray())
        }
        if (clean.startsWith("api/")) {
            val msg = """{"error":"স্বতন্ত্র APK মোডে AI ব্যবহার করতে Settings-এ আপনার হোস্ট করা ব্যাকএন্ড সার্ভার URL দিন।"}"""
            return response("application/json", "UTF-8", 503, "Service Unavailable", msg.toByteArray())
        }
        val last = clean.substringAfterLast('/')
        val isSpa = clean.isEmpty() || !last.contains('.')
        val assetPath = if (isSpa) "www/index.html" else "www/$clean"
        return try {
            val stream = assets.open(assetPath)
            val mime = MangaPageUtils.resolveMimeType(assetPath)
            val enc = if (mime.startsWith("text/") || mime == "application/json" || mime == "image/svg+xml" || mime == "application/manifest+json") "UTF-8" else null
            WebResourceResponse(mime, enc, 200, "OK", mapOf("Cache-Control" to "no-cache"), stream)
        } catch (_: Exception) {
            response("text/plain", "UTF-8", 404, "Not Found", "Not found: $assetPath".toByteArray())
        }
    }

    private fun response(mime: String, enc: String?, code: Int, reason: String, bytes: ByteArray): WebResourceResponse {
        return WebResourceResponse(
            mime,
            enc,
            code,
            reason,
            mapOf("Cache-Control" to "no-cache"),
            ByteArrayInputStream(bytes)
        )
    }

    private fun handleBack(): Boolean {
        val wv = webView
        if (wv != null && wv.canGoBack()) {
            wv.goBack()
            return true
        }
        return false
    }

    private fun buildFallbackView(message: String): View {
        val dp = resources.displayMetrics.density
        val pad = (24 * dp).toInt()
        return LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            gravity = Gravity.CENTER
            setBackgroundColor(Color.parseColor("#09090B"))
            setPadding(pad, pad, pad, pad)
            addView(TextView(this@MainActivity).apply {
                text = "PORAN GOLPO AI"
                textSize = 24f
                typeface = Typeface.DEFAULT_BOLD
                setTextColor(Color.parseColor("#EF4444"))
                gravity = Gravity.CENTER
            })
            addView(TextView(this@MainActivity).apply {
                text = message
                textSize = 14f
                setTextColor(Color.parseColor("#A1A1AA"))
                gravity = Gravity.CENTER
                setPadding(0, (14 * dp).toInt(), 0, (24 * dp).toInt())
            })
            addView(Button(this@MainActivity).apply {
                text = "Retry"
                setBackgroundColor(Color.parseColor("#EF4444"))
                setTextColor(Color.WHITE)
                setOnClickListener {
                    PoranGolpoApp.clearCrashTrace(this@MainActivity)
                    recreate()
                }
            })
        }
    }

    @SuppressLint("SetJavaScriptEnabled")
    @Suppress("DEPRECATION")
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        val previousCrash = PoranGolpoApp.readCrashTrace(this)
        if (!previousCrash.isNullOrBlank()) {
            startActivity(Intent(this, CrashActivity::class.java).apply {
                putExtra(CrashActivity.EXTRA_TRACE, previousCrash)
            })
            finish()
            return
        }

        val root = FrameLayout(this).apply {
            setBackgroundColor(Color.parseColor("#09090B"))
            layoutParams = ViewGroup.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT,
                ViewGroup.LayoutParams.MATCH_PARENT
            )
        }

        try {
            root.setOnApplyWindowInsetsListener { view, insets ->
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
                    val bars = insets.getInsets(
                        WindowInsets.Type.systemBars() or WindowInsets.Type.displayCutout() or WindowInsets.Type.ime()
                    )
                    view.setPadding(bars.left, bars.top, bars.right, bars.bottom)
                    WindowInsets.CONSUMED
                } else {
                    view.setPadding(
                        insets.systemWindowInsetLeft,
                        insets.systemWindowInsetTop,
                        insets.systemWindowInsetRight,
                        insets.systemWindowInsetBottom
                    )
                    insets.consumeSystemWindowInsets()
                }
            }
        } catch (_: Throwable) {
        }

        try {
            val wv = WebView(this).apply {
                setBackgroundColor(Color.parseColor("#09090B"))
                overScrollMode = View.OVER_SCROLL_NEVER
                layoutParams = FrameLayout.LayoutParams(
                    FrameLayout.LayoutParams.MATCH_PARENT,
                    FrameLayout.LayoutParams.MATCH_PARENT
                )
                settings.apply {
                    javaScriptEnabled = true
                    domStorageEnabled = true
                    databaseEnabled = true
                    allowFileAccess = false
                    allowContentAccess = true
                    loadWithOverviewMode = true
                    useWideViewPort = true
                    builtInZoomControls = false
                    displayZoomControls = false
                    cacheMode = WebSettings.LOAD_DEFAULT
                    mixedContentMode = WebSettings.MIXED_CONTENT_NEVER_ALLOW
                }
                try {
                    CookieManager.getInstance().setAcceptCookie(true)
                } catch (_: Throwable) {
                }

                addJavascriptInterface(PoranGolpoBridge(), "PoranGolpoBridge")

                webViewClient = object : WebViewClient() {
                    override fun shouldInterceptRequest(
                        view: WebView?,
                        request: WebResourceRequest?
                    ): WebResourceResponse? {
                        val uri = request?.url ?: return null
                        val path = uri.path ?: "/"
                        return if (uri.host == APP_HOST) {
                            openBundledAsset(path)
                        } else {
                            super.shouldInterceptRequest(view, request)
                        }
                    }

                    override fun shouldOverrideUrlLoading(
                        view: WebView?,
                        request: WebResourceRequest?
                    ): Boolean {
                        val url = request?.url ?: return false
                        val host = url.host ?: ""
                        if (host == APP_HOST) return false
                        return try {
                            startActivity(Intent(Intent.ACTION_VIEW, url))
                            true
                        } catch (_: Throwable) {
                            false
                        }
                    }

                    override fun onReceivedError(
                        view: WebView?,
                        request: WebResourceRequest?,
                        error: WebResourceError?
                    ) {
                        super.onReceivedError(view, request, error)
                        if (request?.isForMainFrame == true && request.url?.host == APP_HOST) {
                            runOnUiThread {
                                setContentView(buildFallbackView("Unable to load PORAN GOLPO AI assets: ${error?.description}"))
                            }
                        }
                    }

                    override fun onRenderProcessGone(
                        view: WebView?,
                        detail: RenderProcessGoneDetail?
                    ): Boolean {
                        runOnUiThread {
                            try {
                                view?.let {
                                    (it.parent as? ViewGroup)?.removeView(it)
                                    it.destroy()
                                }
                                webView = null
                                recreate()
                            } catch (_: Throwable) {
                            }
                        }
                        return true
                    }
                }
            }
            webView = wv
            root.addView(wv)
            setContentView(root)
            wv.loadUrl(START_URL)
        } catch (err: Throwable) {
            setContentView(buildFallbackView("Android System WebView is required to launch PORAN GOLPO AI.\n${err.message ?: ""}"))
            return
        }

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            try {
                backCallback = Api33BackHelper.register(this) {
                    if (!handleBack()) finish()
                }
            } catch (_: Throwable) {
            }
        }
    }

    @Deprecated("Deprecated in Java")
    override fun onBackPressed() {
        if (!handleBack()) {
            @Suppress("DEPRECATION")
            super.onBackPressed()
        }
    }

    override fun onResume() {
        super.onResume()
        try {
            webView?.onResume()
        } catch (_: Throwable) {
        }
    }

    override fun onPause() {
        try {
            webView?.onPause()
        } catch (_: Throwable) {
        }
        super.onPause()
    }

    override fun onDestroy() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            try {
                Api33BackHelper.unregister(this, backCallback)
            } catch (_: Throwable) {
            }
        }
        try {
            webView?.destroy()
        } catch (_: Throwable) {
        }
        webView = null
        super.onDestroy()
    }
}
