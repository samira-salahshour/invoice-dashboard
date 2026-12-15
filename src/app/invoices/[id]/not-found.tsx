import { NotFoundMessage } from "@/features/shell/components/NotFoundMessage";
import { INVOICES_PATH } from "@/features/invoices/lib/filters";

export default function InvoiceNotFound() {
  return (
    <NotFoundMessage
      title="Invoice not found"
      description="There's no invoice at this address. It may have been removed, or the link may be wrong."
      backHref={INVOICES_PATH}
      backLabel="Back to invoices"
    />
  );
}
