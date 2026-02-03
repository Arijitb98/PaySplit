import { useState, useMemo } from "react";
import { 
  History, 
  Search, 
  ArrowUpRight, 
  ArrowDownLeft,
  Calendar,
  TrendingUp,
  Users,
  ChevronDown,
  ChevronUp,
  Download
} from "lucide-react";

interface Payment {
  id: string;
  type: "sent" | "received";
  name: string;
  upiId: string;
  amount: number;
  date: string;
  time: string;
  note?: string;
  status: "completed" | "pending" | "failed";
}

// Sample data - in production this would come from your backend
const SAMPLE_PAYMENTS: Payment[] = [
  { id: "1", type: "sent", name: "Grocery Store", upiId: "grocery@upi", amount: 850, date: "2026-01-21", time: "10:30", note: "Weekly groceries", status: "completed" },
  { id: "2", type: "received", name: "Rahul Sharma", upiId: "rahul@upi", amount: 500, date: "2026-01-20", time: "15:45", note: "Dinner split", status: "completed" },
  { id: "3", type: "sent", name: "Netflix", upiId: "netflix@upi", amount: 649, date: "2026-01-18", time: "00:01", note: "Monthly subscription", status: "completed" },
  { id: "4", type: "sent", name: "Electricity Bill", upiId: "electricity@upi", amount: 2340, date: "2026-01-15", time: "11:20", status: "completed" },
  { id: "5", type: "received", name: "Priya Patel", upiId: "priya@upi", amount: 1200, date: "2026-01-14", time: "19:30", note: "Trip contribution", status: "completed" },
  { id: "6", type: "sent", name: "Zomato", upiId: "zomato@upi", amount: 456, date: "2026-01-12", time: "20:15", note: "Dinner order", status: "completed" },
  { id: "7", type: "received", name: "Amit Kumar", upiId: "amit@upi", amount: 750, date: "2026-01-10", time: "12:00", note: "Movie tickets", status: "completed" },
  { id: "8", type: "sent", name: "Amazon", upiId: "amazon@upi", amount: 1999, date: "2026-01-08", time: "14:30", note: "Headphones", status: "completed" },
];

export default function HistoryPage() {
  const [payments] = useState<Payment[]>(() => {
    const saved = localStorage.getItem("paysplit_payments");
    return saved ? JSON.parse(saved) : SAMPLE_PAYMENTS;
  });
  
  const [searchQuery, setSearchQuery] = useState("");
  const [filterType, setFilterType] = useState<"all" | "sent" | "received">("all");
  const [filterMonth, setFilterMonth] = useState(() => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
  });
  const [expandedPayment, setExpandedPayment] = useState<string | null>(null);

  // Filter payments
  const filteredPayments = useMemo(() => {
    return payments.filter(payment => {
      const matchesSearch = !searchQuery || 
        payment.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        payment.upiId.toLowerCase().includes(searchQuery.toLowerCase()) ||
        payment.note?.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesType = filterType === "all" || payment.type === filterType;
      const matchesMonth = payment.date.substring(0, 7) === filterMonth;
      return matchesSearch && matchesType && matchesMonth;
    });
  }, [payments, searchQuery, filterType, filterMonth]);

  // Stats
  const stats = useMemo(() => {
    const monthPayments = payments.filter(p => p.date.substring(0, 7) === filterMonth);
    const totalSent = monthPayments.filter(p => p.type === "sent").reduce((sum, p) => sum + p.amount, 0);
    const totalReceived = monthPayments.filter(p => p.type === "received").reduce((sum, p) => sum + p.amount, 0);
    const transactionCount = monthPayments.length;
    
    // Most frequent payee
    const payeeCounts: Record<string, number> = {};
    monthPayments.filter(p => p.type === "sent").forEach(p => {
      payeeCounts[p.name] = (payeeCounts[p.name] || 0) + 1;
    });
    const topPayee = Object.entries(payeeCounts).sort((a, b) => b[1] - a[1])[0];
    
    return { totalSent, totalReceived, transactionCount, topPayee };
  }, [payments, filterMonth]);

  const formatCurrency = (value: number) =>
    new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 0,
    }).format(value);

  const formatDate = (dateStr: string) => {
    const today = new Date().toISOString().split("T")[0];
    const yesterday = new Date(Date.now() - 86400000).toISOString().split("T")[0];
    
    if (dateStr === today) return "Today";
    if (dateStr === yesterday) return "Yesterday";
    
    return new Date(dateStr).toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  };

  // Group payments by date
  const groupedPayments = useMemo(() => {
    const groups: Record<string, Payment[]> = {};
    filteredPayments.forEach(payment => {
      if (!groups[payment.date]) {
        groups[payment.date] = [];
      }
      groups[payment.date].push(payment);
    });
    return Object.entries(groups).sort((a, b) => b[0].localeCompare(a[0]));
  }, [filteredPayments]);

  // Generate month options
  const monthOptions = useMemo(() => {
    const options = [];
    const now = new Date();
    for (let i = 0; i < 12; i++) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const value = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
      const label = d.toLocaleDateString("en-IN", { month: "long", year: "numeric" });
      options.push({ value, label });
    }
    return options;
  }, []);

  const exportHistory = () => {
    const data = filteredPayments.map(p => ({
      Date: p.date,
      Time: p.time,
      Type: p.type,
      Name: p.name,
      "UPI ID": p.upiId,
      Amount: p.amount,
      Note: p.note || "",
      Status: p.status,
    }));
    
    const csv = [
      Object.keys(data[0] || {}).join(","),
      ...data.map(row => Object.values(row).join(","))
    ].join("\n");
    
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `payment-history-${filterMonth}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-3xl font-bold text-gray-900">Payment History</h2>
          <p className="text-gray-600 mt-1">Track all your UPI transactions</p>
        </div>
        <button
          onClick={exportHistory}
          className="app-btn-secondary"
          disabled={filteredPayments.length === 0}
        >
          <Download className="w-4 h-4" />
          <span>Export CSV</span>
        </button>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="app-card p-4">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-red-100 rounded-lg">
              <ArrowUpRight className="w-5 h-5 text-red-600" />
            </div>
            <div>
              <p className="text-xs text-gray-500">Sent</p>
              <p className="text-lg font-bold text-gray-900">{formatCurrency(stats.totalSent)}</p>
            </div>
          </div>
        </div>
        
        <div className="app-card p-4">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-green-100 rounded-lg">
              <ArrowDownLeft className="w-5 h-5 text-green-600" />
            </div>
            <div>
              <p className="text-xs text-gray-500">Received</p>
              <p className="text-lg font-bold text-gray-900">{formatCurrency(stats.totalReceived)}</p>
            </div>
          </div>
        </div>
        
        <div className="app-card p-4">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-indigo-100 rounded-lg">
              <TrendingUp className="w-5 h-5 text-indigo-600" />
            </div>
            <div>
              <p className="text-xs text-gray-500">Transactions</p>
              <p className="text-lg font-bold text-gray-900">{stats.transactionCount}</p>
            </div>
          </div>
        </div>
        
        <div className="app-card p-4">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-purple-100 rounded-lg">
              <Users className="w-5 h-5 text-purple-600" />
            </div>
            <div>
              <p className="text-xs text-gray-500">Top Payee</p>
              <p className="text-sm font-bold text-gray-900 truncate">
                {stats.topPayee ? stats.topPayee[0] : "N/A"}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="app-card p-4">
        <div className="flex flex-col md:flex-row gap-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              type="text"
              placeholder="Search by name, UPI ID, or note..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="app-input pl-10"
            />
          </div>
          <select
            value={filterMonth}
            onChange={(e) => setFilterMonth(e.target.value)}
            className="app-input w-auto"
          >
            {monthOptions.map(opt => (
              <option key={opt.value} value={opt.value}>{opt.label}</option>
            ))}
          </select>
          <div className="flex gap-2">
            {(["all", "sent", "received"] as const).map(type => (
              <button
                key={type}
                onClick={() => setFilterType(type)}
                className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                  filterType === type 
                    ? 'bg-indigo-600 text-white' 
                    : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                }`}
              >
                {type.charAt(0).toUpperCase() + type.slice(1)}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Payment List */}
      <div className="space-y-6">
        {groupedPayments.map(([date, datePayments]) => (
          <div key={date}>
            <div className="flex items-center gap-2 mb-3">
              <Calendar className="w-4 h-4 text-gray-400" />
              <h3 className="text-sm font-medium text-gray-600">{formatDate(date)}</h3>
              <div className="flex-1 border-b border-gray-200" />
            </div>
            
            <div className="space-y-2">
              {datePayments.map(payment => (
                <div 
                  key={payment.id} 
                  className="app-card p-4 cursor-pointer hover:shadow-md transition-shadow"
                  onClick={() => setExpandedPayment(expandedPayment === payment.id ? null : payment.id)}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-4">
                      <div className={`p-2 rounded-full ${
                        payment.type === "sent" ? 'bg-red-100' : 'bg-green-100'
                      }`}>
                        {payment.type === "sent" 
                          ? <ArrowUpRight className="w-5 h-5 text-red-600" />
                          : <ArrowDownLeft className="w-5 h-5 text-green-600" />
                        }
                      </div>
                      <div>
                        <p className="font-medium text-gray-900">{payment.name}</p>
                        <div className="flex items-center gap-2">
                          <p className="text-sm text-gray-500">{payment.upiId}</p>
                          <span className="text-xs text-gray-400">•</span>
                          <p className="text-xs text-gray-400">{payment.time}</p>
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <p className={`text-lg font-bold ${
                        payment.type === "sent" ? 'text-red-600' : 'text-green-600'
                      }`}>
                        {payment.type === "sent" ? "-" : "+"}{formatCurrency(payment.amount)}
                      </p>
                      {expandedPayment === payment.id 
                        ? <ChevronUp className="w-4 h-4 text-gray-400" />
                        : <ChevronDown className="w-4 h-4 text-gray-400" />
                      }
                    </div>
                  </div>
                  
                  {/* Expanded Details */}
                  {expandedPayment === payment.id && (
                    <div className="mt-4 pt-4 border-t border-gray-100">
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                        <div>
                          <p className="text-gray-500">Transaction ID</p>
                          <p className="font-medium text-gray-900">{payment.id}</p>
                        </div>
                        <div>
                          <p className="text-gray-500">Status</p>
                          <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${
                            payment.status === "completed" 
                              ? 'bg-green-100 text-green-700'
                              : payment.status === "pending"
                              ? 'bg-yellow-100 text-yellow-700'
                              : 'bg-red-100 text-red-700'
                          }`}>
                            {payment.status.charAt(0).toUpperCase() + payment.status.slice(1)}
                          </span>
                        </div>
                        <div>
                          <p className="text-gray-500">Date & Time</p>
                          <p className="font-medium text-gray-900">{payment.date} {payment.time}</p>
                        </div>
                        {payment.note && (
                          <div>
                            <p className="text-gray-500">Note</p>
                            <p className="font-medium text-gray-900">{payment.note}</p>
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>

      {filteredPayments.length === 0 && (
        <div className="text-center py-12">
          <History className="w-16 h-16 text-gray-300 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">No transactions found</h3>
          <p className="text-gray-600">
            {searchQuery || filterType !== "all" 
              ? "Try adjusting your search or filters" 
              : "Your payment history will appear here"}
          </p>
        </div>
      )}
    </div>
  );
}
