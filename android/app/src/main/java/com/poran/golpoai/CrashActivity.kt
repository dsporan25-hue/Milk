package com.poran.golpoai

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
 * Isolated crash recovery activity running in :crash process for PORAN GOLPO AI.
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
            setBackgroundColor(Color.parseColor("#09090B"))
            setPadding(pad, (40 * dp).toInt(), pad, pad)

            addView(TextView(this@CrashActivity).apply {
                text = "PORAN GOLPO AI"
                textSize = 24f
                typeface = Typeface.DEFAULT_BOLD
                setTextColor(Color.parseColor("#EF4444"))
                gravity = Gravity.CENTER
            })
            addView(TextView(this@CrashActivity).apply {
                text = "অ্যাপটি একটি অপ্রত্যাশিত ত্রুটি থেকে পুনরুদ্ধার করেছে। আপনার সংরক্ষিত গল্প ও মাঙ্গা বই নিরাপদ আছে।"
                textSize = 14f
                setTextColor(Color.parseColor("#A1A1AA"))
                gravity = Gravity.CENTER
                setPadding(0, (12 * dp).toInt(), 0, (16 * dp).toInt())
            })
            addView(ScrollView(this@CrashActivity).apply {
                setBackgroundColor(Color.parseColor("#111115"))
                layoutParams = LinearLayout.LayoutParams(
                    ViewGroup.LayoutParams.MATCH_PARENT, 0, 1f
                )
                addView(TextView(this@CrashActivity).apply {
                    text = trace
                    textSize = 11f
                    typeface = Typeface.MONOSPACE
                    setTextColor(Color.parseColor("#E4E4E7"))
                    setPadding((14 * dp).toInt(), (14 * dp).toInt(), (14 * dp).toInt(), (14 * dp).toInt())
                    setTextIsSelectable(true)
                })
            })
            addView(LinearLayout(this@CrashActivity).apply {
                orientation = LinearLayout.HORIZONTAL
                setPadding(0, (16 * dp).toInt(), 0, 0)
                addView(Button(this@CrashActivity).apply {
                    text = "Copy Details"
                    setBackgroundColor(Color.parseColor("#18181F"))
                    setTextColor(Color.WHITE)
                    layoutParams = LinearLayout.LayoutParams(0, (48 * dp).toInt(), 1f).apply {
                        marginEnd = (8 * dp).toInt()
                    }
                    setOnClickListener {
                        val cm = getSystemService(Context.CLIPBOARD_SERVICE) as? ClipboardManager
                        cm?.setPrimaryClip(ClipData.newPlainText("Poran Golpo AI Error", trace))
                        Toast.makeText(this@CrashActivity, "Error details copied", Toast.LENGTH_SHORT).show()
                    }
                })
                addView(Button(this@CrashActivity).apply {
                    text = "Restart App"
                    setBackgroundColor(Color.parseColor("#EF4444"))
                    setTextColor(Color.WHITE)
                    layoutParams = LinearLayout.LayoutParams(0, (48 * dp).toInt(), 1f).apply {
                        marginStart = (8 * dp).toInt()
                    }
                    setOnClickListener {
                        PoranGolpoApp.clearCrashTrace(this@CrashActivity)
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
