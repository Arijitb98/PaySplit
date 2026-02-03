import { useEffect, useState } from "react";
import {
  getSplitGroups,
  createSplitGroup,
  updateSplitGroup,
  deleteSplitGroup,
} from "../api/splitsApi";
import { generateQR } from "../api/qrApi";
import { Plus, Save, Edit2, Trash2, Receipt, X, QrCode, Check, Download, Share2, ChevronDown, ChevronUp } from "lucide-react";

interface SplitMember {
  name: string;
  percentage: number;
  upiId?: string;
  paid?: boolean;
}

interface SplitGroup {
  _id?: string;
  name: string;
  members: SplitMember[];
  totalAmount?: number;
  currency?: string;
  payeeUpiId?: string;
  payeeName?: string;
}

interface MemberQR {
  memberName: string;
  amount: number;
  qrCode: string;
  upiLink: string;
}

export default function SplitsPage() {
  const [splits, setSplits] = useState<SplitGroup[]>([]);
  const [newSplitName, setNewSplitName] = useState("");
  const [totalAmount, setTotalAmount] = useState<string>("");
  const [members, setMembers] = useState<SplitMember[]>([
    { name: "", percentage: 0 },
  ]);
  const [payeeUpiId, setPayeeUpiId] = useState("");
  const [payeeName, setPayeeName] = useState("");

  const [editId, setEditId] = useState<string | null>(null);
  const [isAdding, setIsAdding] = useState(false);
  
  // QR Generation states
  const [generatingQR, setGeneratingQR] = useState<string | null>(null);
  const [memberQRs, setMemberQRs] = useState<Record<string, MemberQR[]>>({});
  const [expandedSplits, setExpandedSplits] = useState<Record<string, boolean>>({});
  
  // Settlement tracking (local state - persists in memory)
  const [settlements, setSettlements] = useState<Record<string, Record<number, boolean>>>({});

  // 🟢 Fetch all splits on load
  useEffect(() => {
    (async () => {
      try {
        const data = await getSplitGroups();
        const normalized: SplitGroup[] = Array.isArray(data)
          ? data.map((g: any) => ({
              _id: g._id,
              name: g.name ?? g.title ?? "",
              members: Array.isArray(g.members) ? g.members : [],
              totalAmount: typeof g.totalAmount === "number" ? g.totalAmount : undefined,
              currency: typeof g.currency === "string" ? g.currency : undefined,
              payeeUpiId: g.payeeUpiId || undefined,
              payeeName: g.payeeName || undefined,
            }))
          : [];
        setSplits(normalized);
      } catch (err: any) {
        alert(err?.response?.data?.error || err?.message || "Failed to load split groups");
      }
    })();
  }, []);

  const totalPercentage = members.reduce((sum, member) => sum + (member.percentage || 0), 0);
  const parsedTotalAmount = totalAmount.trim() ? Number(totalAmount) : undefined;
  const hasValidTotalAmount = parsedTotalAmount !== undefined && Number.isFinite(parsedTotalAmount) && parsedTotalAmount > 0;
  const isValidPercentTotal = totalPercentage === 100;

  const formatCurrency = (value: number) =>
    new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 2,
    }).format(value);

  // ➕ Add member row
  const addMember = () => {
    setMembers([...members, { name: "", percentage: 0 }]);
  };

  // 🧾 Update member field
  const updateMember = (
    index: number,
    field: keyof SplitMember,
    value: string | number
  ) => {
    const updated = [...members];
    updated[index] = {
      ...updated[index],
      [field]: value,
    };
    setMembers(updated);
  };

  // ❌ Remove member
  const removeMember = (index: number) => {
    const updated = members.filter((_, i) => i !== index);
    setMembers(updated);
  };

  // 💾 Create or update split group
  const handleSave = async () => {
    if (!newSplitName.trim()) return alert("Enter a group name!");
    if (!isValidPercentTotal) return alert("Member percentages must total 100%.");
    const payload: any = {
      name: newSplitName,
      members,
      currency: "INR",
      totalAmount: hasValidTotalAmount ? parsedTotalAmount : undefined,
      payeeUpiId: payeeUpiId.trim() || undefined,
      payeeName: payeeName.trim() || undefined,
    };

    try {
      if (editId) {
        const updatedRaw: any = await updateSplitGroup(editId, payload);
        const updated: SplitGroup = {
          _id: updatedRaw?._id ?? editId,
          name: updatedRaw?.name ?? updatedRaw?.title ?? newSplitName,
          members: Array.isArray(updatedRaw?.members) ? updatedRaw.members : members,
          totalAmount: typeof updatedRaw?.totalAmount === "number" ? updatedRaw.totalAmount : (hasValidTotalAmount ? parsedTotalAmount : undefined),
          currency: typeof updatedRaw?.currency === "string" ? updatedRaw.currency : "INR",
          payeeUpiId: updatedRaw?.payeeUpiId || payeeUpiId,
          payeeName: updatedRaw?.payeeName || payeeName,
        };
        setSplits(splits.map((s) => (s._id === editId ? updated : s)));
        setEditId(null);
      } else {
        const createdRaw: any = await createSplitGroup(payload);
        const created: SplitGroup = {
          _id: createdRaw?._id,
          name: createdRaw?.name ?? createdRaw?.title ?? newSplitName,
          members: Array.isArray(createdRaw?.members) ? createdRaw.members : members,
          totalAmount: typeof createdRaw?.totalAmount === "number" ? createdRaw.totalAmount : (hasValidTotalAmount ? parsedTotalAmount : undefined),
          currency: typeof createdRaw?.currency === "string" ? createdRaw.currency : "INR",
          payeeUpiId: createdRaw?.payeeUpiId || payeeUpiId,
          payeeName: createdRaw?.payeeName || payeeName,
        };
        setSplits([...splits, created]);
      }

      setNewSplitName("");
      setTotalAmount("");
      setPayeeUpiId("");
      setPayeeName("");
      setMembers([{ name: "", percentage: 0 }]);
      setIsAdding(false);
    } catch (err: any) {
      alert(err?.response?.data?.error || err?.message || "Failed to save split group");
    }
  };

  // ✏️ Edit existing split
  const handleEdit = (split: SplitGroup) => {
    setEditId(split._id || null);
    setNewSplitName(split.name);
    setMembers(split.members);
    setTotalAmount(typeof split.totalAmount === "number" ? String(split.totalAmount) : "");
    setPayeeUpiId(split.payeeUpiId || "");
    setPayeeName(split.payeeName || "");
    setIsAdding(true);
  };

  // 🗑️ Delete split
  const handleDelete = async (id?: string) => {
    if (!id) return;
    if (!confirm("Delete this split group?")) return;
    await deleteSplitGroup(id);
    setSplits(splits.filter(s => s._id !== id));
  };

  // 🎯 Generate QR codes for all members in a split
  const handleGenerateAllQRs = async (split: SplitGroup) => {
    if (!split._id || !split.payeeUpiId || !split.totalAmount) {
      alert("Please set a payee UPI ID and total amount to generate QR codes");
      return;
    }
    
    setGeneratingQR(split._id);
    try {
      const qrs: MemberQR[] = [];
      for (const member of split.members) {
        const memberAmount = (split.totalAmount * member.percentage) / 100;
        const result = await generateQR({
          upiId: split.payeeUpiId,
          name: split.payeeName || split.payeeUpiId,
          amount: memberAmount.toFixed(2),
          note: `${split.name} - ${member.name}'s share`,
        });
        qrs.push({
          memberName: member.name,
          amount: memberAmount,
          qrCode: result.qrCode,
          upiLink: result.upiLink,
        });
      }
      setMemberQRs(prev => ({ ...prev, [split._id!]: qrs }));
      setExpandedSplits(prev => ({ ...prev, [split._id!]: true }));
    } catch (err: any) {
      alert(err?.response?.data?.error || err?.message || "Failed to generate QR codes");
    } finally {
      setGeneratingQR(null);
    }
  };

  // 💰 Toggle settlement status for a member
  const toggleSettlement = (splitId: string, memberIndex: number) => {
    setSettlements(prev => ({
      ...prev,
      [splitId]: {
        ...prev[splitId],
        [memberIndex]: !prev[splitId]?.[memberIndex],
      },
    }));
  };

  // 📥 Download QR code
  const downloadQR = (qr: MemberQR) => {
    const a = document.createElement("a");
    a.href = qr.qrCode;
    a.download = `${qr.memberName}-${qr.amount}.png`;
    document.body.appendChild(a);
    a.click();
    a.remove();
  };

  // 📤 Share QR code
  const shareQR = (qr: MemberQR, splitName: string) => {
    if (navigator.share) {
      navigator.share({
        title: `Payment Request - ${qr.memberName}`,
        text: `${splitName}: ${qr.memberName} owes ${formatCurrency(qr.amount)}\n${qr.upiLink}`,
      });
    } else {
      navigator.clipboard.writeText(qr.upiLink);
      alert("UPI link copied to clipboard!");
    }
  };

  // Get settlement stats for a split
  const getSettlementStats = (splitId: string, memberCount: number) => {
    const splitSettlements = settlements[splitId] || {};
    const paidCount = Object.values(splitSettlements).filter(Boolean).length;
    return { paidCount, total: memberCount };
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-3xl font-bold text-gray-900">Split Groups</h2>
          <p className="text-gray-600 mt-1">Manage bill splitting configurations</p>
        </div>
        <button
          onClick={() => setIsAdding(!isAdding)}
          className="app-btn-primary"
        >
          <Plus className="w-5 h-5" />
          <span>New Split</span>
        </button>
      </div>

      {isAdding && (
        <div className="app-card p-6">
          <h3 className="text-lg font-semibold mb-4">
            {editId ? "Edit Split Group" : "Create New Split Group"}
          </h3>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void handleSave();
            }}
            className="space-y-4"
          >
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Group Name
              </label>
              <input
                type="text"
                value={newSplitName}
                onChange={(e) => setNewSplitName(e.target.value)}
                placeholder="e.g., Dinner with Friends"
                className="app-input"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Total Amount (₹)
              </label>
              <input
                type="number"
                value={totalAmount}
                onChange={(e) => setTotalAmount(e.target.value)}
                placeholder="Optional"
                className="app-input"
                min="0"
              />
              <p className="text-xs text-gray-500 mt-1">
                If provided, amounts per member will be computed.
              </p>
            </div>

            {/* Payee UPI Details for QR Generation */}
            <div className="bg-indigo-50 rounded-lg p-4 space-y-3">
              <p className="text-sm font-medium text-indigo-700">Payee Details (for QR generation)</p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">
                    Payee UPI ID
                  </label>
                  <input
                    type="text"
                    value={payeeUpiId}
                    onChange={(e) => setPayeeUpiId(e.target.value)}
                    placeholder="yourname@upi"
                    className="app-input text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">
                    Payee Name
                  </label>
                  <input
                    type="text"
                    value={payeeName}
                    onChange={(e) => setPayeeName(e.target.value)}
                    placeholder="Your Name"
                    className="app-input text-sm"
                  />
                </div>
              </div>
              <p className="text-xs text-gray-500">
                Add UPI details to generate payment QR codes for each member
              </p>
            </div>

            <div className="space-y-3">
              <div className="flex justify-between items-center">
                <label className="block text-sm font-medium text-gray-700">
                  Members
                </label>
                <span className={`text-sm font-medium ${totalPercentage === 100 ? 'text-green-600' : 'text-red-600'}`}>
                  Total: {totalPercentage}%
                </span>
              </div>
              
              {members.map((member, index) => (
                <div key={index} className="flex space-x-3 items-center">
                  <input
                    type="text"
                    value={member.name}
                    onChange={(e) => updateMember(index, "name", e.target.value)}
                    placeholder="Member name"
                    className="app-input flex-1"
                    required
                  />
                  <div className="relative">
                    <input
                      type="number"
                      value={member.percentage}
                      onChange={(e) => updateMember(index, "percentage", Number(e.target.value))}
                      placeholder="0"
                      className="app-input w-24"
                      min="0"
                      max="100"
                      required
                    />
                    <span className="absolute right-3 top-2 text-gray-500">%</span>
                  </div>

                  {hasValidTotalAmount && (
                    <div className="min-w-[110px] text-right text-sm font-medium text-gray-700">
                      {formatCurrency((parsedTotalAmount as number) * (member.percentage || 0) / 100)}
                    </div>
                  )}

                  {members.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeMember(index)}
                      className="app-btn-danger"
                    >
                      <X className="w-5 h-5" />
                    </button>
                  )}
                </div>
              ))}
              
              <button
                type="button"
                onClick={addMember}
                className="w-full px-4 py-2 border-2 border-dashed border-gray-300 text-gray-600 rounded-lg hover:border-indigo-400 hover:text-indigo-600 transition-colors flex items-center justify-center space-x-2"
              >
                <Plus className="w-4 h-4" />
                <span>Add Member</span>
              </button>
            </div>

            <div className="flex space-x-3">
              <button
                type="submit"
                disabled={!isValidPercentTotal}
                className="app-btn-primary flex-1"
              >
                <Save className="w-4 h-4" />
                <span>{editId ? "Update" : "Create"}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsAdding(false);
                  setEditId(null);
                  setNewSplitName("");
                  setTotalAmount("");
                  setPayeeUpiId("");
                  setPayeeName("");
                  setMembers([{ name: "", percentage: 0 }]);
                }}
                className="app-btn-secondary"
              >
                Cancel
              </button>
            </div>

            {!isValidPercentTotal && (
              <p className="text-sm text-red-600">
                Percentages must total 100% to save.
              </p>
            )}
          </form>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {splits.map((split) => {
          const stats = getSettlementStats(split._id || "", split.members.length);
          const hasQRs = memberQRs[split._id || ""]?.length > 0;
          const isExpanded = expandedSplits[split._id || ""];
          
          return (
          <div
            key={split._id}
            className="app-card app-card-hover p-6"
          >
            <div className="flex justify-between items-start mb-4">
              <div>
                <h3 className="text-lg font-semibold text-gray-900">{split.name}</h3>
                {typeof split.totalAmount === "number" && split.totalAmount > 0 && (
                  <p className="text-sm text-gray-600 mt-1">Total: {formatCurrency(split.totalAmount)}</p>
                )}
                {split.payeeUpiId && (
                  <p className="text-xs text-indigo-600 mt-1">Payee: {split.payeeUpiId}</p>
                )}
              </div>
              <div className="flex space-x-2">
                <button
                  onClick={() => handleEdit(split)}
                  className="app-btn-ghost"
                >
                  <Edit2 className="w-4 h-4" />
                </button>
                <button
                  onClick={() => handleDelete(split._id)}
                  className="app-btn-danger"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Settlement Progress */}
            {split.totalAmount && split.totalAmount > 0 && (
              <div className="mb-4">
                <div className="flex justify-between items-center mb-1">
                  <span className="text-xs text-gray-500">Settlement Progress</span>
                  <span className="text-xs font-medium text-gray-700">{stats.paidCount}/{stats.total} paid</span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-2">
                  <div 
                    className="bg-green-500 h-2 rounded-full transition-all duration-300"
                    style={{ width: `${(stats.paidCount / stats.total) * 100}%` }}
                  />
                </div>
              </div>
            )}
            
            <div className="space-y-2">
              {split.members.map((member, index) => {
                const isPaid = settlements[split._id || ""]?.[index];
                return (
                <div key={index} className={`flex justify-between items-center p-3 rounded-lg transition-colors ${isPaid ? 'bg-green-50 border border-green-200' : 'bg-gray-50'}`}>
                  <div className="flex items-center space-x-3">
                    <button
                      onClick={() => toggleSettlement(split._id || "", index)}
                      className={`w-6 h-6 rounded-full border-2 flex items-center justify-center transition-colors ${
                        isPaid ? 'bg-green-500 border-green-500 text-white' : 'border-gray-300 hover:border-green-400'
                      }`}
                    >
                      {isPaid && <Check className="w-4 h-4" />}
                    </button>
                    <div>
                      <span className={`font-medium ${isPaid ? 'text-green-700 line-through' : 'text-gray-900'}`}>{member.name}</span>
                      {typeof split.totalAmount === "number" && split.totalAmount > 0 && (
                        <p className="text-xs text-gray-600 mt-0.5">
                          {formatCurrency(split.totalAmount * (member.percentage || 0) / 100)}
                        </p>
                      )}
                    </div>
                  </div>
                  <span className={`app-badge ${isPaid ? 'bg-green-100 text-green-700' : 'bg-indigo-100 text-indigo-700'}`}>
                    {member.percentage}%
                  </span>
                </div>
              )})}
            </div>

            {/* QR Generation Section */}
            {split.totalAmount && split.totalAmount > 0 && split.payeeUpiId && (
              <div className="mt-4 pt-4 border-t border-gray-100">
                <button
                  onClick={() => hasQRs ? setExpandedSplits(prev => ({ ...prev, [split._id!]: !isExpanded })) : handleGenerateAllQRs(split)}
                  disabled={generatingQR === split._id}
                  className="w-full app-btn-secondary justify-center"
                >
                  {generatingQR === split._id ? (
                    <span>Generating QR codes...</span>
                  ) : hasQRs ? (
                    <>
                      {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                      <span>{isExpanded ? 'Hide' : 'Show'} Payment QRs</span>
                    </>
                  ) : (
                    <>
                      <QrCode className="w-4 h-4" />
                      <span>Generate Payment QRs</span>
                    </>
                  )}
                </button>

                {/* QR Codes Grid */}
                {hasQRs && isExpanded && (
                  <div className="mt-4 space-y-3">
                    {memberQRs[split._id!].map((qr, idx) => (
                      <div key={idx} className="bg-gray-50 rounded-lg p-4">
                        <div className="flex items-start space-x-4">
                          <div className="bg-white p-2 rounded-lg shadow-sm">
                            <img src={qr.qrCode} alt={`QR for ${qr.memberName}`} className="w-24 h-24" />
                          </div>
                          <div className="flex-1">
                            <p className="font-medium text-gray-900">{qr.memberName}</p>
                            <p className="text-lg font-bold text-indigo-600">{formatCurrency(qr.amount)}</p>
                            <div className="flex space-x-2 mt-2">
                              <button onClick={() => downloadQR(qr)} className="app-btn-ghost text-xs">
                                <Download className="w-3 h-3" />
                                <span>Download</span>
                              </button>
                              <button onClick={() => shareQR(qr, split.name)} className="app-btn-ghost text-xs">
                                <Share2 className="w-3 h-3" />
                                <span>Share</span>
                              </button>
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Hint if no UPI set */}
            {split.totalAmount && split.totalAmount > 0 && !split.payeeUpiId && (
              <div className="mt-4 pt-4 border-t border-gray-100">
                <p className="text-xs text-gray-500 text-center">
                  Edit this split to add a payee UPI ID for QR generation
                </p>
              </div>
            )}
          </div>
        )})}
      </div>

      {splits.length === 0 && !isAdding && (
        <div className="text-center py-12">
          <Receipt className="w-16 h-16 text-gray-300 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">No split groups yet</h3>
          <p className="text-gray-600 mb-4">Create your first split group to manage shared expenses</p>
        </div>
      )}
    </div>
  );
}
