import { db } from "@/server/db";
import { getBalance, recordTransaction } from "./khataService";
import { ServiceError } from "./shared";

export const cancelSale = async (id: number, reason: string) =>
  db.$transaction(async (tx) => {
    const bill = await tx.saleBill.findUnique({
      where: { id },
      include: { lines: { include: { returns: true } } },
    });
    if (!bill) throw new ServiceError("Sale bill not found", 404);
    if (bill.cancelled) throw new ServiceError("Sale bill is already cancelled");
    for (const line of bill.lines) {
      const alreadyReturned = line.returns.reduce((sum, entry) => sum + entry.qtyReturnedInBaseUnit, 0);
      const qtyToRestore = Math.max(0, line.qtyInBaseUnit - alreadyReturned);
      if (qtyToRestore <= 0) continue;
      const item = await tx.item.update({
        where: { id: line.itemId },
        data: { qtyInBaseUnit: { increment: qtyToRestore } },
      });
      await tx.inventoryMovement.create({
        data: {
          itemId: line.itemId,
          type: "REVERSAL",
          deltaInBaseUnit: qtyToRestore,
          newQtyInBaseUnit: item.qtyInBaseUnit,
          referenceType: "sale_bill",
          referenceId: bill.id,
          referenceUuid: bill.uuid,
          reason,
          costSnapshot: line.costSnapshot,
        },
      });
    }
    if (bill.customerId && bill.outstandingAmount > 0) {
      const refundedAmount = bill.lines
        .flatMap((line) => line.returns)
        .reduce((sum, entry) => sum + entry.refundAmount, 0);
      const remainingAmount = Math.max(0, bill.outstandingAmount - refundedAmount);
      if (remainingAmount > 0) {
      await recordTransaction(tx, {
        partyType: "customer",
        partyId: bill.customerId,
        transactionType: "payment_received",
        amount: remainingAmount,
        relatedSaleBillId: bill.id,
        note: `Sale cancellation: ${reason}`,
      });
      }
      await tx.customer.update({
        where: { id: bill.customerId },
        data: { khataBalance: await getBalance("customer", bill.customerId, tx) },
      });
    }
    const updated = await tx.saleBill.update({
      where: { id },
      data: { cancelled: true, cancelReason: reason },
      include: { lines: true },
    });
    await tx.auditLog.create({
      data: {
        action: "cancellation",
        entityType: "sale_bill",
        entityId: id,
        details: JSON.stringify({ reason }),
        reason,
      },
    });
    return updated;
  });
