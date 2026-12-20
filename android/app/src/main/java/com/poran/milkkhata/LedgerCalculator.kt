package com.poran.milkkhata

import kotlin.math.roundToLong

enum class EntryType {
    INCOME,
    EXPENSE,
    RECEIVED,
    OUTSTANDING
}

data class LedgerEntry(
    val type: EntryType,
    val amount: Double
)

data class LedgerSummary(
    val income: Double,
    val expense: Double,
    val received: Double,
    val outstanding: Double,
    val netBalance: Double
)

object LedgerCalculator {
    private fun round2(value: Double): Double = (value * 100.0).roundToLong() / 100.0

    fun calculate(entries: List<LedgerEntry>): LedgerSummary {
        var income = 0.0
        var expense = 0.0
        var received = 0.0
        var outstanding = 0.0

        for (entry in entries) {
            if (!entry.amount.isFinite() || entry.amount <= 0.0) continue
            when (entry.type) {
                EntryType.INCOME -> income += entry.amount
                EntryType.EXPENSE -> expense += entry.amount
                EntryType.RECEIVED -> received += entry.amount
                EntryType.OUTSTANDING -> outstanding += entry.amount
            }
        }

        return LedgerSummary(
            income = round2(income),
            expense = round2(expense),
            received = round2(received),
            outstanding = round2(outstanding),
            netBalance = round2(income + received - expense)
        )
    }

    fun isValidGroupId(groupId: String): Boolean {
        return Regex("^[A-Z0-9_-]{3,64}$").matches(groupId.trim().uppercase())
    }

    fun isValidPassword(password: String): Boolean {
        return password.length in 6..128
    }
}
