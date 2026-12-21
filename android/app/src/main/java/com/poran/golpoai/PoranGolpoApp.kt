package com.poran.golpoai

import android.app.Application
import android.content.Context
import android.content.Intent
import android.os.Build
import java.io.PrintWriter
import java.io.StringWriter
import kotlin.system.exitProcess

/**
 * Pure zero-AndroidX Application class for PORAN GOLPO AI V1.0.
 * Captures uncaught startup or runtime exceptions and opens CrashActivity
 * so user data remains protected and errors are diagnosable.
 */
class PoranGolpoApp : Application() {
    companion object {
        private const val PREFS = "poran_golpo_startup"
        private const val KEY_CRASH = "last_crash_trace"

        fun saveCrashTrace(context: Context, trace: String) {
            try {
                context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
                    .edit()
                    .putString(KEY_CRASH, trace.take(4000))
                    .commit()
            } catch (_: Throwable) {
            }
        }

        fun readCrashTrace(context: Context): String? {
            return try {
                context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
                    .getString(KEY_CRASH, null)
            } catch (_: Throwable) {
                null
            }
        }

        fun clearCrashTrace(context: Context) {
            try {
                context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
                    .edit()
                    .remove(KEY_CRASH)
                    .commit()
            } catch (_: Throwable) {
            }
        }
    }

    override fun onCreate() {
        super.onCreate()
        val previousHandler = Thread.getDefaultUncaughtExceptionHandler()
        Thread.setDefaultUncaughtExceptionHandler { thread, throwable ->
            val sw = StringWriter()
            throwable.printStackTrace(PrintWriter(sw))
            val trace = buildString {
                append("PORAN GOLPO AI ${BuildConfig.VERSION_NAME} (${BuildConfig.VERSION_CODE})\n")
                append("Android ${Build.VERSION.RELEASE} (SDK ${Build.VERSION.SDK_INT})\n")
                append("Device: ${Build.MANUFACTURER} ${Build.MODEL}\n")
                append("Thread: ${thread.name}\n\n")
                append(sw.toString())
            }
            saveCrashTrace(applicationContext, trace)
            try {
                val intent = Intent(applicationContext, CrashActivity::class.java).apply {
                    addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TASK)
                    putExtra(CrashActivity.EXTRA_TRACE, trace.take(3500))
                }
                startActivity(intent)
                Thread.sleep(250)
            } catch (_: Throwable) {
                previousHandler?.uncaughtException(thread, throwable)
            }
            exitProcess(1)
        }
    }
}
