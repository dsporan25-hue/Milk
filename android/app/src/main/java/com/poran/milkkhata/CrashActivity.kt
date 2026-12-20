package com.poran.milkkhata

import android.app.Activity
import android.content.ClipData
import android.content.ClipboardManager
import android.content.Context
import android.content.Intent
import android.graphics.Color
import android.graphics.Typeface
import android.os.Bundle
import android.view.Gravity
import android.view.ViewGroup
import android.widget.Button
import android.widget.LinearLayout
import android.widget.ScrollView
import android.widget.TextView
import android.widget.Toast

/**
 * Isolated crash recovery activity running in :crash process.
 */
class CrashActivity : Activity() {
    companion object {
        const val EXTRA_TRACE = "extra_crash_trace"
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        val trace = intent.getStringExtra(EXTRA_TRACE) ?: "No crash details recorded."
        val dp = resources.displayMetrics.density
        val pad = (20 * dp).toInt()

        val root = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setBackgroundColor(Color.parseColor("#F6F9F7"))
            setPadding(pad, (40 * dp).toInt(), pad, pad)

            addView(TextView(this@CrashActivity).apply {
                text = "Milk Khata"
                textSize = 24f
                typeface = Typeface.DEFAULT_BOLD
                setTextColor(Color.parseColor("#0B5E42"))
                gravity = Gravity.CENTER
            })
            addView(TextView(this@CrashActivity).apply {
                text = "The app recovered from an unexpected error. Your saved entries remain safe on this device."
                textSize = 14f
                setTextColor(Color.parseColor("#354A40"))
                gravity = Gravity.CENTER
                setPadding(0, (12 * dp).toInt(), 0, (16 * dp).toInt())
            })
            addView(ScrollView(this@CrashActivity).apply {
                setBackgroundColor(Color.WHITE)
                layoutParams = LinearLayout.LayoutParams(
                    ViewGroup.LayoutParams.MATCH_PARENT, 0, 1f
                )
                addView(TextView(this@CrashActivity).apply {
                    text = trace
                    textSize = 11f
                    typeface = Typeface.MONOSPACE
                    setTextColor(Color.parseColor("#111D18"))
                    setPadding((14 * dp).toInt(), (14 * dp).toInt(), (14 * dp).toInt(), (14 * dp).toInt())
                    setTextIsSelectable(true)
                })
            })
            addView(LinearLayout(this@CrashActivity).apply {
                orientation = LinearLayout.HORIZONTAL
                setPadding(0, (16 * dp).toInt(), 0, 0)
                addView(Button(this@CrashActivity).apply {
                    text = "Copy Details"
                    setBackgroundColor(Color.parseColor("#E0E8E3"))
                    setTextColor(Color.parseColor("#111D18"))
                    layoutParams = LinearLayout.LayoutParams(0, (48 * dp).toInt(), 1f).apply {
                        marginEnd = (8 * dp).toInt()
                    }
                    setOnClickListener {
                        val cm = getSystemService(Context.CLIPBOARD_SERVICE) as? ClipboardManager
                        cm?.setPrimaryClip(ClipData.newPlainText("Milk Khata Error", trace))
                        Toast.makeText(this@CrashActivity, "Error details copied", Toast.LENGTH_SHORT).show()
                    }
                })
                addView(Button(this@CrashActivity).apply {
                    text = "Restart App"
                    setBackgroundColor(Color.parseColor("#0B5E42"))
                    setTextColor(Color.WHITE)
                    layoutParams = LinearLayout.LayoutParams(0, (48 * dp).toInt(), 1f).apply {
                        marginStart = (8 * dp).toInt()
                    }
                    setOnClickListener {
                        MilkKhataApp.clearCrashTrace(this@CrashActivity)
                        startActivity(Intent(this@CrashActivity, MainActivity::class.java).apply {
                            addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TASK)
                        })
                        finish()
                    }
                })
            })
        }
        setContentView(root)
    }
}
