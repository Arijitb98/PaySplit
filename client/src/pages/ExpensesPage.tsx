import { useState, useMemo } from "react";
import { 
  Plus, 
  Save, 
  Edit2, 
  Trash2, 
  TrendingUp, 
  TrendingDown,
  Calendar,
  Filter,
  PieChart
} from "lucide-react";

const EXPENSE_CATEGORIES = [
  { id: "food", label: "Food & Dining", color: "#F97316", bgColor: "bg-orange-100 text-orange-700" },
  { id: "transport", label: "Transport", color: "#3B82F6", bgColor: "bg-blue-100 text-blue-700" },
  { id: "utilities", label: "Utilities", color: "#8B5CF6", bgColor: "bg-purple-100 text-purple-700" },
  { id: "shopping", label: "Shopping", color: "#EC4899", bgColor: "bg-pink-100 text-pink-700" },
  { id: "entertainment", label: "Entertainment", color: "#10B981", bgColor: "bg-green-100 text-green-700" },
  { id: "health", label: "Health", color: "#EF4444", bgColor: "bg-red-100 text-red-700" },
  { id: "education", label: "Education", color: "#06B6D4", bgColor: "bg-cyan-100 text-cyan-700" },
  { id: "other", label: "Other", color: "#6B7280", bgColor: "bg-gray-100 text-gray-700" },
];

interface Expense {
  id: string;
  description: string;
  amount: number;
  category: string;
  date: string;
  note?: string;
}

export default function ExpensesPage() {
  const [expenses, setExpenses] = useState<Expense[]>(() => {
    // Load from localStorage
    const saved = localStorage.getItem("paysplit_expenses");
    return saved ? JSON.parse(saved) : [];
  });
  
  const [isAdding, setIsAdding] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    description: "",
    amount: "",
    category: "food",
    date: new Date().toISOString().split("T")[0],
    note: "",
  });
  
  // Filter states
  const [filterMonth, setFilterMonth] = useState(() => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
  });
  const [filterCategory, setFilterCategory] = useState<string | null>(null);

  // Save to localStorage whenever expenses change
  const saveExpenses = (newExpenses: Expense[]) => {
    setExpenses(newExpenses);
    localStorage.setItem("paysplit_expenses", JSON.stringify(newExpenses));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const expense: Expense = {
      id: editingId || Date.now().toString(),
      description: formData.description,
      amount: Number(formData.amount),
      category: formData.category,
      date: formData.date,
      note: formData.note,
    };

    if (editingId) {
      saveExpenses(expenses.map(ex => ex.id === editingId ? expense : ex));
      setEditingId(null);
    } else {
      saveExpenses([expense, ...expenses]);
    }
    
    setFormData({
      description: "",
      amount: "",
      category: "food",
      date: new Date().toISOString().split("T")[0],
      note: "",
    });
    setIsAdding(false);
  };

  const handleEdit = (expense: Expense) => {
    setFormData({
      description: expense.description,
      amount: expense.amount.toString(),
      category: expense.category,
      date: expense.date,
      note: expense.note || "",
    });
    setEditingId(expense.id);
    setIsAdding(true);
  };

  const handleDelete = (id: string) => {
    if (confirm("Delete this expense?")) {
      saveExpenses(expenses.filter(ex => ex.id !== id));
    }
  };

  // Filtered expenses
  const filteredExpenses = useMemo(() => {
    return expenses.filter(expense => {
      const expenseMonth = expense.date.substring(0, 7);
      const matchesMonth = expenseMonth === filterMonth;
      const matchesCategory = !filterCategory || expense.category === filterCategory;
      return matchesMonth && matchesCategory;
    });
  }, [expenses, filterMonth, filterCategory]);

  // Stats calculations
  const stats = useMemo(() => {
    const total = filteredExpenses.reduce((sum, ex) => sum + ex.amount, 0);
    
    // Category breakdown
    const categoryTotals: Record<string, number> = {};
    filteredExpenses.forEach(ex => {
      categoryTotals[ex.category] = (categoryTotals[ex.category] || 0) + ex.amount;
    });
    
    // Get previous month for comparison
    const [year, month] = filterMonth.split("-").map(Number);
    const prevMonth = month === 1 
      ? `${year - 1}-12` 
      : `${year}-${String(month - 1).padStart(2, "0")}`;
    
    const prevMonthTotal = expenses
      .filter(ex => ex.date.substring(0, 7) === prevMonth)
      .reduce((sum, ex) => sum + ex.amount, 0);
    
    const percentChange = prevMonthTotal > 0 
      ? ((total - prevMonthTotal) / prevMonthTotal) * 100 
      : 0;

    return { total, categoryTotals, prevMonthTotal, percentChange };
  }, [filteredExpenses, expenses, filterMonth]);

  const getCategoryInfo = (categoryId: string) => {
    return EXPENSE_CATEGORIES.find(c => c.id === categoryId) || EXPENSE_CATEGORIES[EXPENSE_CATEGORIES.length - 1];
  };

  const formatCurrency = (value: number) =>
    new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 0,
    }).format(value);

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
    });
  };

  // Generate month options (last 12 months)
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

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-3xl font-bold text-gray-900">Expense Tracker</h2>
          <p className="text-gray-600 mt-1">Track and analyze your spending</p>
        </div>
        <button
          onClick={() => setIsAdding(!isAdding)}
          className="app-btn-primary"
        >
          <Plus className="w-5 h-5" />
          <span>Add Expense</span>
        </button>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="app-card p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">This Month</p>
              <p className="text-3xl font-bold text-gray-900">{formatCurrency(stats.total)}</p>
            </div>
            <div className={`p-3 rounded-full ${stats.percentChange > 0 ? 'bg-red-100' : 'bg-green-100'}`}>
              {stats.percentChange > 0 
                ? <TrendingUp className="w-6 h-6 text-red-600" />
                : <TrendingDown className="w-6 h-6 text-green-600" />
              }
            </div>
          </div>
          {stats.prevMonthTotal > 0 && (
            <p className={`text-sm mt-2 ${stats.percentChange > 0 ? 'text-red-600' : 'text-green-600'}`}>
              {stats.percentChange > 0 ? '+' : ''}{stats.percentChange.toFixed(1)}% vs last month
            </p>
          )}
        </div>

        <div className="app-card p-6">
          <div className="flex items-center justify-between mb-4">
            <p className="text-sm text-gray-600">Transactions</p>
            <PieChart className="w-5 h-5 text-indigo-600" />
          </div>
          <p className="text-3xl font-bold text-gray-900">{filteredExpenses.length}</p>
          <p className="text-sm text-gray-500 mt-1">this month</p>
        </div>

        <div className="app-card p-6">
          <div className="flex items-center justify-between mb-4">
            <p className="text-sm text-gray-600">Daily Average</p>
            <Calendar className="w-5 h-5 text-indigo-600" />
          </div>
          <p className="text-3xl font-bold text-gray-900">
            {formatCurrency(stats.total / Math.max(new Date().getDate(), 1))}
          </p>
          <p className="text-sm text-gray-500 mt-1">per day</p>
        </div>
      </div>

      {/* Category Breakdown */}
      <div className="app-card p-6">
        <h3 className="text-lg font-semibold mb-4">Spending by Category</h3>
        <div className="space-y-3">
          {EXPENSE_CATEGORIES.filter(cat => stats.categoryTotals[cat.id] > 0).map(cat => {
            const amount = stats.categoryTotals[cat.id] || 0;
            const percentage = stats.total > 0 ? (amount / stats.total) * 100 : 0;
            return (
              <div key={cat.id} className="space-y-1">
                <div className="flex justify-between text-sm">
                  <span className="font-medium text-gray-700">{cat.label}</span>
                  <span className="text-gray-600">{formatCurrency(amount)} ({percentage.toFixed(0)}%)</span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-2">
                  <div 
                    className="h-2 rounded-full transition-all duration-500"
                    style={{ width: `${percentage}%`, backgroundColor: cat.color }}
                  />
                </div>
              </div>
            );
          })}
          {Object.keys(stats.categoryTotals).length === 0 && (
            <p className="text-gray-500 text-center py-4">No expenses this month</p>
          )}
        </div>
      </div>

      {/* Filters */}
      <div className="app-card p-4">
        <div className="flex flex-col md:flex-row gap-4 items-center">
          <div className="flex items-center gap-2">
            <Filter className="w-4 h-4 text-gray-500" />
            <span className="text-sm text-gray-600">Filter:</span>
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
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => setFilterCategory(null)}
              className={`px-3 py-1.5 rounded-full text-sm font-medium transition-colors ${
                !filterCategory ? 'bg-indigo-600 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              All
            </button>
            {EXPENSE_CATEGORIES.map(cat => (
              <button
                key={cat.id}
                onClick={() => setFilterCategory(cat.id === filterCategory ? null : cat.id)}
                className={`px-3 py-1.5 rounded-full text-sm font-medium transition-colors ${
                  filterCategory === cat.id ? 'bg-indigo-600 text-white' : cat.bgColor + ' hover:opacity-80'
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Add/Edit Form */}
      {isAdding && (
        <div className="app-card p-6">
          <h3 className="text-lg font-semibold mb-4">
            {editingId ? "Edit Expense" : "Add New Expense"}
          </h3>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Description
                </label>
                <input
                  type="text"
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="What did you spend on?"
                  className="app-input"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Amount (₹)
                </label>
                <input
                  type="number"
                  value={formData.amount}
                  onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
                  placeholder="0"
                  className="app-input"
                  required
                  min="1"
                />
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Category
                </label>
                <select
                  value={formData.category}
                  onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                  className="app-input"
                >
                  {EXPENSE_CATEGORIES.map(cat => (
                    <option key={cat.id} value={cat.id}>{cat.label}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Date
                </label>
                <input
                  type="date"
                  value={formData.date}
                  onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                  className="app-input"
                  required
                />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Note (optional)
              </label>
              <input
                type="text"
                value={formData.note}
                onChange={(e) => setFormData({ ...formData, note: e.target.value })}
                placeholder="Additional details..."
                className="app-input"
              />
            </div>
            <div className="flex space-x-3">
              <button type="submit" className="app-btn-primary flex-1">
                <Save className="w-4 h-4" />
                <span>{editingId ? "Update" : "Add"}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsAdding(false);
                  setEditingId(null);
                  setFormData({
                    description: "",
                    amount: "",
                    category: "food",
                    date: new Date().toISOString().split("T")[0],
                    note: "",
                  });
                }}
                className="app-btn-secondary"
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Expenses List */}
      <div className="space-y-3">
        {filteredExpenses.map(expense => {
          const category = getCategoryInfo(expense.category);
          return (
            <div key={expense.id} className="app-card p-4 flex items-center justify-between">
              <div className="flex items-center space-x-4">
                <div 
                  className="w-10 h-10 rounded-full flex items-center justify-center"
                  style={{ backgroundColor: category.color + '20' }}
                >
                  <span className="text-lg">{category.label.split(" ")[0].charAt(0)}</span>
                </div>
                <div>
                  <p className="font-medium text-gray-900">{expense.description}</p>
                  <div className="flex items-center gap-2 mt-1">
                    <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${category.bgColor}`}>
                      {category.label}
                    </span>
                    <span className="text-xs text-gray-500">{formatDate(expense.date)}</span>
                  </div>
                </div>
              </div>
              <div className="flex items-center space-x-3">
                <p className="text-lg font-bold text-gray-900">{formatCurrency(expense.amount)}</p>
                <div className="flex space-x-1">
                  <button onClick={() => handleEdit(expense)} className="app-btn-ghost">
                    <Edit2 className="w-4 h-4" />
                  </button>
                  <button onClick={() => handleDelete(expense.id)} className="app-btn-danger">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {filteredExpenses.length === 0 && !isAdding && (
        <div className="text-center py-12">
          <PieChart className="w-16 h-16 text-gray-300 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">No expenses recorded</h3>
          <p className="text-gray-600 mb-4">Start tracking your spending by adding an expense</p>
        </div>
      )}
    </div>
  );
}
