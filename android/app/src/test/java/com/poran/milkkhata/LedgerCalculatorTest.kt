package com.poran.milkkhata

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class LedgerCalculatorTest {
    @Test
    fun calculatesAllTotalsAccurately() {
        val entries = listOf(
            LedgerEntry(EntryType.INCOME, 1200.50),
            LedgerEntry(EntryType.RECEIVED, 800.25),
            LedgerEntry(EntryType.EXPENSE, 350.00),
            LedgerEntry(EntryType.OUTSTANDING, 400.00),
            LedgerEntry(EntryType.INCOME, -50.0) // ignored invalid negative entry
        )
        val result = LedgerCalculator.calculate(entries)
        assertEquals(1200.50, result.income, 0.001)
        assertEquals(800.25, result.received, 0.001)
        assertEquals(350.00, result.expense, 0.001)
        assertEquals(400.00, result.outstanding, 0.001)
        assertEquals(1650.75, result.netBalance, 0.001)
    }

    @Test
    fun validatesGroupIdAndPasswords() {
        assertTrue(LedgerCalculator.isValidGroupId("MK-7X4K2P"))
        assertFalse(LedgerCalculator.isValidGroupId("../bad"))
        assertFalse(LedgerCalculator.isValidGroupId("a"))
        assertTrue(LedgerCalculator.isValidPassword("secret123"))
        assertFalse(LedgerCalculator.isValidPassword("123"))
    }
}
