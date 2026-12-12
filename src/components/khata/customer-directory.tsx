"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  ChevronRight,
  Phone,
  Search,
  Users,
  CalendarDays,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { AddCustomerDialog } from "@/components/khata/add-customer-dialog";
import {
  formatCurrency,
  formatDate,
  getInitials,
  toNumericAmount,
} from "@/lib/format";
import type { CustomerRecord, CustomerType } from "@/types/khata";

interface CustomerDirectoryProps {
  customers: CustomerRecord[];
  onAddCustomer: (input: {
    name: string;
    phone: string;
    type: CustomerType;
  }) => Promise<void> | void;
  headerActions?: React.ReactNode;
}

type FilterTab = "ALL" | "CUSTOMER" | "SUPPLIER";

export function CustomerDirectory({
  customers,
  onAddCustomer,
  headerActions,
}: CustomerDirectoryProps) {
  const [search, setSearch] = useState("");
  const [tab, setTab] = useState<FilterTab>("ALL");

  const counts = useMemo(() => {
    let customerCount = 0;
    let supplierCount = 0;
    for (const c of customers) {
      if (c.type === "CUSTOMER") customerCount++;
      else supplierCount++;
    }
    return {
      all: customers.length,
      customers: customerCount,
      suppliers: supplierCount,
    };
  }, [customers]);

  const filteredCustomers = useMemo(() => {
    const query = search.trim().toLowerCase();
    return customers.filter((c) => {
      if (tab !== "ALL" && c.type !== tab) return false;
      if (!query) return true;
      return (
        c.name.toLowerCase().includes(query) ||
        c.phone.toLowerCase().includes(query)
      );
    });
  }, [customers, search, tab]);

  return (
    <section aria-label="Customer and Supplier Directory" className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-lg font-semibold tracking-tight text-slate-900 dark:text-slate-50">
            Contacts Directory
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Select a customer or supplier to view entries and send reminders.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {headerActions}
          <AddCustomerDialog onAddCustomer={onAddCustomer} />
        </div>
      </div>

      <Card className="border-slate-200/90 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <CardContent className="p-4 space-y-4">
          {/* Search + Tabs */}
          <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            <div className="relative flex-1 max-w-md">
              <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-slate-400" />
              <Input
                type="search"
                placeholder="Search by name or phone..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="h-10 rounded-xl pl-9 bg-slate-50/70 border-slate-200 focus-visible:bg-white dark:bg-slate-950/60 dark:border-slate-800 dark:focus-visible:bg-slate-950"
              />
            </div>

            <Tabs
              value={tab}
              onValueChange={(val) => {
                if (val === "ALL" || val === "CUSTOMER" || val === "SUPPLIER") {
                  setTab(val);
                }
              }}
            >
              <TabsList className="h-10 rounded-xl bg-slate-100 p-1 w-full md:w-auto dark:bg-slate-800">
                <TabsTrigger value="ALL" className="rounded-lg px-3 text-xs sm:text-sm">
                  All ({counts.all})
                </TabsTrigger>
                <TabsTrigger value="CUSTOMER" className="rounded-lg px-3 text-xs sm:text-sm">
                  Customers ({counts.customers})
                </TabsTrigger>
                <TabsTrigger value="SUPPLIER" className="rounded-lg px-3 text-xs sm:text-sm">
                  Suppliers ({counts.suppliers})
                </TabsTrigger>
              </TabsList>
            </Tabs>
          </div>

          {/* Directory List */}
          {filteredCustomers.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 py-12 px-4 text-center dark:border-slate-800">
              <div className="mb-3 flex size-12 items-center justify-center rounded-full bg-slate-100 text-slate-400 dark:bg-slate-800 dark:text-slate-500">
                <Users className="size-6" />
              </div>
              <p className="text-sm font-medium text-slate-800 dark:text-slate-200">
                No matching contacts found
              </p>
              <p className="mt-1 max-w-sm text-xs text-slate-500 dark:text-slate-400">
                {search
                  ? "Try clearing your search filter or switching tabs."
                  : "Click 'Add Customer' above to create your first khata contact."}
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100 overflow-hidden rounded-xl border border-slate-200/80 dark:divide-slate-800 dark:border-slate-800">
              {filteredCustomers.map((customer) => {
                const bal = toNumericAmount(customer.netBalance);
                const isPositive = bal > 0;
                const isNegative = bal < 0;

                return (
                  <Link
                    key={customer.id}
                    href={`/customers/${customer.id}`}
                    className="group flex items-center justify-between gap-3 bg-white px-3.5 py-3.5 transition-colors hover:bg-slate-50/90 sm:px-5 dark:bg-slate-900 dark:hover:bg-slate-800/70"
                  >
                    <div className="flex min-w-0 items-center gap-3.5">
                      <div
                        className={`flex size-11 shrink-0 items-center justify-center rounded-full text-sm font-semibold ${
                          customer.type === "CUSTOMER"
                            ? "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200/70 dark:bg-emerald-950/60 dark:text-emerald-300 dark:ring-emerald-800"
                            : "bg-amber-50 text-amber-700 ring-1 ring-amber-200/70 dark:bg-amber-950/60 dark:text-amber-300 dark:ring-amber-800"
                        }`}
                      >
                        {getInitials(customer.name)}
                      </div>

                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="truncate font-semibold text-slate-900 group-hover:text-emerald-700 transition-colors dark:text-slate-100 dark:group-hover:text-emerald-400">
                            {customer.name}
                          </span>
                          <Badge
                            variant="outline"
                            className={`text-[10px] font-medium px-1.5 py-0 ${
                              customer.type === "CUSTOMER"
                                ? "border-emerald-200 bg-emerald-50/70 text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300"
                                : "border-amber-200 bg-amber-50/70 text-amber-700 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-300"
                            }`}
                          >
                            {customer.type === "CUSTOMER" ? "Customer" : "Supplier"}
                          </Badge>
                        </div>

                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
                          <span className="inline-flex items-center gap-1">
                            <Phone className="size-3 text-slate-400" />
                            {customer.phone}
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <CalendarDays className="size-3 text-slate-400" />
                            {customer.lastTransactionAt
                              ? `Last: ${formatDate(customer.lastTransactionAt)}`
                              : "No transactions yet"}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-3">
                      <div className="text-right">
                        <p
                          className={`text-sm font-bold tabular-nums sm:text-base ${
                            isPositive
                              ? "text-[#10B981]"
                              : isNegative
                              ? "text-[#EF4444]"
                              : "text-slate-500 dark:text-slate-400"
                          }`}
                        >
                          {formatCurrency(bal)}
                        </p>
                        <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                          {isPositive
                            ? "You will get"
                            : isNegative
                            ? "You will give"
                            : "Settled"}
                        </p>
                      </div>
                      <ChevronRight className="size-4 text-slate-300 transition-transform group-hover:translate-x-0.5 group-hover:text-slate-500 dark:text-slate-600 dark:group-hover:text-slate-400" />
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </section>
  );
}
