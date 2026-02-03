import { useEffect, useState } from "react";
import { getTemplates, createTemplate, updateTemplate, deleteTemplate } from "../api/templatesApi";
import { generateQR } from "../api/qrApi";
import { Home, Plus, Save, Edit2, Trash2, QrCode, Download, Share2, X, Search } from "lucide-react";

const CATEGORIES = [
  { id: "utilities", label: "Utilities", color: "bg-blue-100 text-blue-700" },
  { id: "rent", label: "Rent", color: "bg-purple-100 text-purple-700" },
  { id: "food", label: "Food & Dining", color: "bg-orange-100 text-orange-700" },
  { id: "shopping", label: "Shopping", color: "bg-pink-100 text-pink-700" },
  { id: "subscription", label: "Subscriptions", color: "bg-green-100 text-green-700" },
  { id: "personal", label: "Personal", color: "bg-gray-100 text-gray-700" },
  { id: "other", label: "Other", color: "bg-slate-100 text-slate-700" },
];

interface Template {
  _id?: string;
  name: string;
  upiId: string;
  defaultAmount?: string | number;
  category?: string;
  note?: string;
}

interface GeneratedQR {
  templateId: string;
  qrCode: string;
  upiLink: string;
}

export default function TemplatesPage() {
  const [templates, setTemplates] = useState<Template[]>([]);
  const [loading, setLoading] = useState(true);
  const [isAdding, setIsAdding] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formData, setFormData] = useState<Template>({ name: "", upiId: "", defaultAmount: "", category: "other", note: "" });
  
  // QR generation states
  const [generatedQRs, setGeneratedQRs] = useState<Record<string, GeneratedQR>>({});
  const [generatingQR, setGeneratingQR] = useState<string | null>(null);
  const [showQRModal, setShowQRModal] = useState<string | null>(null);
  
  // Filter states
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);

  useEffect(() => {
    loadTemplates();
  }, []);

  const loadTemplates = async () => {
    try {
      const data = await getTemplates();
      setTemplates(data.map((t: any) => ({
        _id: t._id,
        name: t.name,
        upiId: t.upiId || t.vpa,
        defaultAmount: t.defaultAmount,
        category: t.category || "other",
        note: t.note,
      })));
    } catch (err: any) {
      console.error("Failed to load templates:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingId) {
        const updated = await updateTemplate(editingId, {
          name: formData.name,
          upiId: formData.upiId,
          defaultAmount: formData.defaultAmount ? Number(formData.defaultAmount) : undefined,
          category: formData.category,
          note: formData.note,
        });
        setTemplates(templates.map(t =>
          t._id === editingId ? { ...t, ...formData, _id: updated._id || editingId } : t
        ));
        setEditingId(null);
      } else {
        const created = await createTemplate({
          name: formData.name,
          upiId: formData.upiId,
          defaultAmount: formData.defaultAmount ? Number(formData.defaultAmount) : undefined,
          category: formData.category,
          note: formData.note,
        });
        setTemplates([...templates, { ...formData, _id: created._id }]);
      }
      setFormData({ name: "", upiId: "", defaultAmount: "", category: "other", note: "" });
      setIsAdding(false);
    } catch (err: any) {
      alert(err?.response?.data?.error || err?.message || "Failed to save template");
    }
  };

  const handleEdit = (template: Template) => {
    setFormData({
      name: template.name,
      upiId: template.upiId,
      defaultAmount: template.defaultAmount?.toString() || "",
      category: template.category || "other",
      note: template.note || "",
    });
    setEditingId(template._id || null);
    setIsAdding(true);
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Delete this template?")) return;
    try {
      await deleteTemplate(id);
      setTemplates(templates.filter(t => t._id !== id));
    } catch (err: any) {
      alert(err?.response?.data?.error || err?.message || "Failed to delete template");
    }
  };

  // Generate QR for a template
  const handleGenerateQR = async (template: Template) => {
    if (!template._id) return;
    setGeneratingQR(template._id);
    try {
      const result = await generateQR({
        upiId: template.upiId,
        name: template.name,
        amount: template.defaultAmount,
        note: template.note,
      });
      setGeneratedQRs(prev => ({
        ...prev,
        [template._id!]: {
          templateId: template._id!,
          qrCode: result.qrCode,
          upiLink: result.upiLink,
        },
      }));
      setShowQRModal(template._id);
    } catch (err: any) {
      alert(err?.response?.data?.error || err?.message || "Failed to generate QR");
    } finally {
      setGeneratingQR(null);
    }
  };

  const downloadQR = (templateId: string, templateName: string) => {
    const qr = generatedQRs[templateId];
    if (!qr) return;
    const a = document.createElement("a");
    a.href = qr.qrCode;
    a.download = `${templateName}-qr.png`;
    document.body.appendChild(a);
    a.click();
    a.remove();
  };

  const shareQR = (template: Template) => {
    const qr = generatedQRs[template._id || ""];
    if (!qr) return;
    if (navigator.share) {
      navigator.share({
        title: `Pay ${template.name}`,
        text: `UPI Payment to ${template.name}${template.defaultAmount ? ` - ₹${template.defaultAmount}` : ""}\n${qr.upiLink}`,
      });
    } else {
      navigator.clipboard.writeText(qr.upiLink);
      alert("UPI link copied to clipboard!");
    }
  };

  const getCategoryInfo = (categoryId?: string) => {
    return CATEGORIES.find(c => c.id === categoryId) || CATEGORIES[CATEGORIES.length - 1];
  };

  // Filter templates
  const filteredTemplates = templates.filter(t => {
    const matchesSearch = !searchQuery || 
      t.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      t.upiId.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = !selectedCategory || t.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  const formatCurrency = (value: number | string) =>
    new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 2,
    }).format(Number(value));

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-3xl font-bold text-gray-900">Payment Templates</h2>
          <p className="text-gray-600 mt-1">Quick access to your frequent payments</p>
        </div>
        <button
          onClick={() => setIsAdding(!isAdding)}
          className="app-btn-primary"
        >
          <Plus className="w-5 h-5" />
          <span>New Template</span>
        </button>
      </div>

      {/* Search and Filter */}
      <div className="app-card p-4">
        <div className="flex flex-col md:flex-row gap-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              type="text"
              placeholder="Search templates..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="app-input pl-10"
            />
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => setSelectedCategory(null)}
              className={`px-3 py-1.5 rounded-full text-sm font-medium transition-colors ${
                !selectedCategory ? 'bg-indigo-600 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              All
            </button>
            {CATEGORIES.map(cat => (
              <button
                key={cat.id}
                onClick={() => setSelectedCategory(cat.id === selectedCategory ? null : cat.id)}
                className={`px-3 py-1.5 rounded-full text-sm font-medium transition-colors ${
                  selectedCategory === cat.id ? 'bg-indigo-600 text-white' : cat.color + ' hover:opacity-80'
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {isAdding && (
        <div className="app-card p-6">
          <h3 className="text-lg font-semibold mb-4">
            {editingId ? "Edit Template" : "Create New Template"}
          </h3>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Template Name
                </label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="e.g., Grocery Store"
                  className="app-input"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  UPI ID
                </label>
                <input
                  type="text"
                  value={formData.upiId}
                  onChange={(e) => setFormData({ ...formData, upiId: e.target.value })}
                  placeholder="merchant@upi"
                  className="app-input"
                  required
                />
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Default Amount (₹)
                </label>
                <input
                  type="number"
                  value={formData.defaultAmount}
                  onChange={(e) => setFormData({ ...formData, defaultAmount: e.target.value })}
                  placeholder="Optional"
                  className="app-input"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Category
                </label>
                <select
                  value={formData.category}
                  onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                  className="app-input"
                >
                  {CATEGORIES.map(cat => (
                    <option key={cat.id} value={cat.id}>{cat.label}</option>
                  ))}
                </select>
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
                placeholder="Payment for..."
                className="app-input"
              />
            </div>
            <div className="flex space-x-3">
              <button
                type="submit"
                className="app-btn-primary flex-1"
              >
                <Save className="w-4 h-4" />
                <span>{editingId ? "Update" : "Create"}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsAdding(false);
                  setEditingId(null);
                  setFormData({ name: "", upiId: "", defaultAmount: "", category: "other", note: "" });
                }}
                className="app-btn-secondary"
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredTemplates.map((template) => {
          const category = getCategoryInfo(template.category);
          const hasQR = generatedQRs[template._id || ""];
          
          return (
          <div
            key={template._id}
            className="app-card app-card-hover p-6"
          >
            <div className="flex justify-between items-start mb-3">
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-1">
                  <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${category.color}`}>
                    {category.label}
                  </span>
                </div>
                <h3 className="text-lg font-semibold text-gray-900">{template.name}</h3>
                <p className="text-sm text-gray-600 mt-1">{template.upiId}</p>
                {template.note && (
                  <p className="text-xs text-gray-500 mt-1">{template.note}</p>
                )}
              </div>
              <div className="flex space-x-1">
                <button
                  onClick={() => handleEdit(template)}
                  className="app-btn-ghost"
                  title="Edit"
                >
                  <Edit2 className="w-4 h-4" />
                </button>
                <button
                  onClick={() => handleDelete(template._id!)}
                  className="app-btn-danger"
                  title="Delete"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
            
            {template.defaultAmount && (
              <div className="bg-indigo-50 rounded-lg p-3 mb-3">
                <p className="text-2xl font-bold text-indigo-700">
                  {formatCurrency(template.defaultAmount)}
                </p>
              </div>
            )}

            {/* Generate QR Button */}
            <button
              onClick={() => hasQR ? setShowQRModal(template._id!) : handleGenerateQR(template)}
              disabled={generatingQR === template._id}
              className="w-full app-btn-secondary justify-center"
            >
              {generatingQR === template._id ? (
                <span>Generating...</span>
              ) : (
                <>
                  <QrCode className="w-4 h-4" />
                  <span>{hasQR ? "View QR Code" : "Generate QR"}</span>
                </>
              )}
            </button>
          </div>
        )})}
      </div>

      {filteredTemplates.length === 0 && !isAdding && !loading && (
        <div className="text-center py-12">
          <Home className="w-16 h-16 text-gray-300 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">
            {templates.length === 0 ? "No templates yet" : "No templates match your search"}
          </h3>
          <p className="text-gray-600 mb-4">
            {templates.length === 0 
              ? "Create your first payment template to get started" 
              : "Try adjusting your search or filters"}
          </p>
        </div>
      )}

      {/* QR Modal */}
      {showQRModal && generatedQRs[showQRModal] && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-2xl max-w-sm w-full p-6">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-semibold">Payment QR Code</h3>
              <button onClick={() => setShowQRModal(null)} className="app-btn-ghost">
                <X className="w-5 h-5" />
              </button>
            </div>
            
            {(() => {
              const template = templates.find(t => t._id === showQRModal);
              const qr = generatedQRs[showQRModal];
              if (!template || !qr) return null;
              
              return (
                <>
                  <div className="bg-gradient-to-br from-indigo-50 to-purple-50 rounded-lg p-6 flex items-center justify-center mb-4">
                    <div className="bg-white p-4 rounded-lg shadow-md">
                      <img src={qr.qrCode} alt="QR Code" className="w-48 h-48" />
                    </div>
                  </div>
                  
                  <div className="text-center mb-4">
                    <p className="font-semibold text-gray-900">{template.name}</p>
                    <p className="text-sm text-gray-600">{template.upiId}</p>
                    {template.defaultAmount && (
                      <p className="text-xl font-bold text-indigo-600 mt-1">
                        {formatCurrency(template.defaultAmount)}
                      </p>
                    )}
                  </div>
                  
                  <div className="flex space-x-3">
                    <button
                      onClick={() => downloadQR(template._id!, template.name)}
                      className="app-btn-secondary flex-1"
                    >
                      <Download className="w-4 h-4" />
                      <span>Download</span>
                    </button>
                    <button
                      onClick={() => shareQR(template)}
                      className="app-btn-primary flex-1"
                    >
                      <Share2 className="w-4 h-4" />
                      <span>Share</span>
                    </button>
                  </div>
                </>
              );
            })()}
          </div>
        </div>
      )}
    </div>
  );
}

