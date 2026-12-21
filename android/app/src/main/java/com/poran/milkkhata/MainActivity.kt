package com.poran.milkkhata

import android.annotation.SuppressLint
import android.annotation.TargetApi
import android.app.Activity
import android.app.Dialog
import android.content.Intent
import android.graphics.Color
import android.graphics.Typeface
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.os.Message
import android.view.Gravity
import android.view.View
import android.view.ViewGroup
import android.view.WindowInsets
import android.webkit.CookieManager
import android.webkit.JavascriptInterface
import android.webkit.RenderProcessGoneDetail
import android.webkit.WebChromeClient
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
import java.io.ByteArrayInputStream
import java.util.Locale

/**
 * Pure zero-AndroidX host activity for Milk Khata (com.poran.milkkhata).
 * Serves bundled assets over https://modified-slice-t83b3.firebaseapp.com/ (the project's
 * authorized Firebase authDomain) while routing /__/auth/ endpoints to Firebase's live servers.
 */
class MainActivity : Activity() {
    companion object {
        // Uses the project's Firebase authDomain (authorized by default in Firebase Authentication)
        // while keeping /__/auth/* routed to Firebase's live servers for Google Sign-In.
        private const val APP_HOST = "modified-slice-t83b3.firebaseapp.com"
        private const val START_URL = "https://$APP_HOST/index.html"
    }

    private var webView: WebView? = null
    private var popupDialog: Dialog? = null
    private var popupWebView: WebView? = null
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

    inner class MilkKhataBridge {
        @JavascriptInterface
        fun isAndroidApp(): Boolean = true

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

    private fun resolveMimeAndEncoding(path: String): Pair<String, String?> {
        val ext = path.substringAfterLast('.', "").lowercase(Locale.ROOT)
        return when (ext) {
            "html", "htm" -> "text/html" to "UTF-8"
            "js", "mjs" -> "text/javascript" to "UTF-8"
            "css" -> "text/css" to "UTF-8"
            "json" -> "application/json" to "UTF-8"
            "webmanifest" -> "application/manifest+json" to "UTF-8"
            "svg" -> "image/svg+xml" to "UTF-8"
            "png" -> "image/png" to null
            "jpg", "jpeg" -> "image/jpeg" to null
            "webp" -> "image/webp" to null
            "ico" -> "image/x-icon" to null
            "woff2" -> "font/woff2" to null
            "woff" -> "font/woff" to null
            else -> "application/octet-stream" to null
        }
    }

    private fun openBundledAsset(rawPath: String): WebResourceResponse {
        val clean = rawPath.removePrefix("/").substringBefore('?').substringBefore('#')
        if (clean.contains("..")) {
            return response("text/plain", "UTF-8", 403, "Forbidden", "Forbidden".toByteArray())
        }
        if (clean.startsWith("api/")) {
            val msg = """{"error":"Offline APK mode — configure your deployed server URL or Firebase Cloud Functions."}"""
            return response("application/json", "UTF-8", 404, "Not Found", msg.toByteArray())
        }
        val last = clean.substringAfterLast('/')
        val isSpa = clean.isEmpty() || !last.contains('.')
        val assetPath = if (isSpa) "www/index.html" else "www/$clean"
        return try {
            val stream = assets.open(assetPath)
            val (mime, enc) = resolveMimeAndEncoding(assetPath)
            val headers = mapOf("Cache-Control" to "no-cache")
            WebResourceResponse(mime, enc, 200, "OK", headers, stream)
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

    private fun closePopup() {
        try {
            CookieManager.getInstance().flush()
        } catch (_: Throwable) {
        }
        try {
            popupWebView?.destroy()
        } catch (_: Throwable) {
        }
        popupWebView = null
        try {
            popupDialog?.dismiss()
        } catch (_: Throwable) {
        }
        popupDialog = null
    }

    private fun handleBack(): Boolean {
        if (popupDialog?.isShowing == true) {
            if (popupWebView?.canGoBack() == true) popupWebView?.goBack() else closePopup()
            return true
        }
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
            setBackgroundColor(Color.parseColor("#F5F6FA"))
            setPadding(pad, pad, pad, pad)
            addView(TextView(this@MainActivity).apply {
                text = "Milk Khata"
                textSize = 24f
                typeface = Typeface.DEFAULT_BOLD
                setTextColor(Color.parseColor("#1B2A59"))
                gravity = Gravity.CENTER
            })
            addView(TextView(this@MainActivity).apply {
                text = message
                textSize = 14f
                setTextColor(Color.parseColor("#475372"))
                gravity = Gravity.CENTER
                setPadding(0, (14 * dp).toInt(), 0, (24 * dp).toInt())
            })
            addView(Button(this@MainActivity).apply {
                text = "Retry"
                setBackgroundColor(Color.parseColor("#1B2A59"))
                setTextColor(Color.WHITE)
                setOnClickListener {
                    MilkKhataApp.clearCrashTrace(this@MainActivity)
                    recreate()
                }
            })
        }
    }

    @SuppressLint("SetJavaScriptEnabled")
    @Suppress("DEPRECATION")
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        val previousCrash = MilkKhataApp.readCrashTrace(this)
        if (!previousCrash.isNullOrBlank()) {
            startActivity(Intent(this, CrashActivity::class.java).apply {
                putExtra(CrashActivity.EXTRA_TRACE, previousCrash)
            })
            finish()
            return
        }

        val root = FrameLayout(this).apply {
            setBackgroundColor(Color.parseColor("#F5F6FA"))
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
                setBackgroundColor(Color.parseColor("#F5F6FA"))
                overScrollMode = View.OVER_SCROLL_NEVER
                layoutParams = FrameLayout.LayoutParams(
                    FrameLayout.LayoutParams.MATCH_PARENT,
                    FrameLayout.LayoutParams.MATCH_PARENT
                )
                settings.apply {
                    javaScriptEnabled = true
                    domStorageEnabled = true
                    allowFileAccess = false
                    allowContentAccess = true
                    loadWithOverviewMode = true
                    useWideViewPort = true
                    builtInZoomControls = false
                    displayZoomControls = false
                    cacheMode = WebSettings.LOAD_DEFAULT
                    setSupportMultipleWindows(true)
                    javaScriptCanOpenWindowsAutomatically = true
                }
                try {
                    CookieManager.getInstance().setAcceptCookie(true)
                    CookieManager.getInstance().setAcceptThirdPartyCookies(this, true)
                } catch (_: Throwable) {
                }

                addJavascriptInterface(MilkKhataBridge(), "MilkKhataBridge")

                webViewClient = object : WebViewClient() {
                    override fun shouldInterceptRequest(
                        view: WebView?,
                        request: WebResourceRequest?
                    ): WebResourceResponse? {
                        val uri = request?.url ?: return null
                        val path = uri.path ?: "/"
                        return if (uri.host == APP_HOST && !path.startsWith("/__/")) {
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
                        if (host == APP_HOST ||
                            host.endsWith("firebaseapp.com") ||
                            host.endsWith("googleapis.com") ||
                            host.endsWith("google.com") ||
                            host.endsWith("gstatic.com") ||
                            host.endsWith("googleusercontent.com")
                        ) {
                            return false
                        }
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
                        val path = request?.url?.path ?: "/"
                        if (request?.isForMainFrame == true &&
                            request.url?.host == APP_HOST &&
                            !path.startsWith("/__/")
                        ) {
                            runOnUiThread {
                                setContentView(buildFallbackView("Unable to load Milk Khata assets: ${error?.description}"))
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

                webChromeClient = object : WebChromeClient() {
                    override fun onCreateWindow(
                        view: WebView?,
                        isDialog: Boolean,
                        isUserGesture: Boolean,
                        resultMsg: Message?
                    ): Boolean {
                        val transport = resultMsg?.obj as? WebView.WebViewTransport ?: return false
                        return try {
                            closePopup()
                            val child = WebView(this@MainActivity).apply {
                                settings.javaScriptEnabled = true
                                settings.domStorageEnabled = true
                                settings.javaScriptCanOpenWindowsAutomatically = true
                                settings.setSupportMultipleWindows(false)
                                try {
                                    CookieManager.getInstance().setAcceptCookie(true)
                                    CookieManager.getInstance().setAcceptThirdPartyCookies(this, true)
                                } catch (_: Throwable) {
                                }
                                webViewClient = object : WebViewClient() {
                                    override fun shouldOverrideUrlLoading(
                                        v: WebView?,
                                        req: WebResourceRequest?
                                    ): Boolean {
                                        val url = req?.url ?: return false
                                        val host = url.host ?: ""
                                        val path = url.path ?: "/"
                                        // Allow Firebase Auth /__/auth/handler and Google OAuth pages to complete normally
                                        if (host == APP_HOST && path.startsWith("/__/")) {
                                            return false
                                        }
                                        if (host == APP_HOST) {
                                            closePopup()
                                            return true
                                        }
                                        return false
                                    }

                                    override fun onPageFinished(v: WebView?, url: String?) {
                                        super.onPageFinished(v, url)
                                        try {
                                            CookieManager.getInstance().flush()
                                        } catch (_: Throwable) {
                                        }
                                    }

                                    override fun onRenderProcessGone(
                                        v: WebView?,
                                        detail: RenderProcessGoneDetail?
                                    ): Boolean {
                                        runOnUiThread { closePopup() }
                                        return true
                                    }
                                }
                                webChromeClient = object : WebChromeClient() {
                                    override fun onCloseWindow(window: WebView?) {
                                        runOnUiThread { closePopup() }
                                    }
                                }
                            }
                            val dialog = Dialog(
                                this@MainActivity,
                                android.R.style.Theme_DeviceDefault_Light_NoActionBar
                            ).apply {
                                setContentView(child)
                                setOnCancelListener { closePopup() }
                            }
                            popupWebView = child
                            popupDialog = dialog
                            dialog.show()
                            transport.webView = child
                            resultMsg.sendToTarget()
                            true
                        } catch (_: Throwable) {
                            closePopup()
                            false
                        }
                    }
                }
            }
            webView = wv
            root.addView(wv)
            setContentView(root)
            wv.loadUrl(START_URL)
        } catch (err: Throwable) {
            setContentView(buildFallbackView("Android System WebView is required to launch Milk Khata.\n${err.message ?: ""}"))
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
            CookieManager.getInstance().flush()
        } catch (_: Throwable) {
        }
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
        closePopup()
        try {
            webView?.destroy()
        } catch (_: Throwable) {
        }
        webView = null
        super.onDestroy()
    }
}
