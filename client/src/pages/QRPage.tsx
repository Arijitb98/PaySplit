import { useState } from "react";
import { generateQR } from "../api/qrApi";
import { QrCode, Download, Share2} from "lucide-react";

export default function QRPage() {
  const [formData, setFormData] = useState({
    upiId: "",
    name: "",
    amount: "",
    note: ""
  });
  const [qrCode, setQrCode] = useState<string | null>(null);
  const [upiLink, setUpiLink] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const generateQRCode = async (e: any) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const result = await generateQR({
        upiId: formData.upiId,
        name: formData.name,
        amount: formData.amount,
        note: formData.note,
      });
      setQrCode(result.qrCode);
      setUpiLink(result.upiLink);
    } catch (err: any) {
      setQrCode(null);
      setUpiLink(null);
      setError(err?.response?.data?.error || err?.message || "Failed to generate QR");
    } finally {
      setLoading(false);
    }
  };

  const downloadQR = () => {
    if (!qrCode) return;
    const a = document.createElement("a");
    a.href = qrCode;
    a.download = `upi-qr-${Date.now()}.png`;
    document.body.appendChild(a);
    a.click();
    a.remove();
  };

  const shareQR = () => {
    if (navigator.share) {
      navigator.share({
        title: 'UPI Payment QR',
        text: `Pay to ${formData.name || formData.upiId}${upiLink ? `\n${upiLink}` : ""}`,
      });
    } else {
      alert("Share functionality not supported on this device");
    }
  };

return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div>
        <h2 className="text-3xl font-bold text-gray-900">QR Code Generator</h2>
        <p className="text-gray-600 mt-1">Generate UPI payment QR codes instantly</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="app-card p-6">
          <h3 className="text-lg font-semibold mb-4">Payment Details</h3>
          <form onSubmit={generateQRCode} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                UPI ID *
              </label>
              <input
                type="text"
                value={formData.upiId}
                onChange={(e) => setFormData({ ...formData, upiId: e.target.value })}
                placeholder="yourname@upi"
                className="app-input"
                required
              />
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Payee Name
              </label>
              <input
                type="text"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="Your Name"
                className="app-input"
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
                placeholder="Optional"
                className="app-input"
              />
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Note
              </label>
              <input
                type="text"
                value={formData.note}
                onChange={(e) => setFormData({ ...formData, note: e.target.value })}
                placeholder="Payment for..."
                className="app-input"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="app-btn-primary w-full py-3"
            >
              {loading ? (
                <span>Generating...</span>
              ) : (
                <>
                  <QrCode className="w-5 h-5" />
                  <span>Generate QR Code</span>
                </>
              )}
            </button>

            {error && (
              <p className="text-sm text-red-600">{error}</p>
            )}
          </form>
        </div>

        <div className="app-card p-6">
          <h3 className="text-lg font-semibold mb-4">Preview</h3>
          
          {qrCode ? (
            <div className="space-y-4">
              <div className="bg-gradient-to-br from-indigo-50 to-purple-50 rounded-lg p-8 flex items-center justify-center">
                <div className="bg-white p-6 rounded-lg shadow-md">
                  <img
                    src={qrCode}
                    alt="UPI payment QR code"
                    className="w-48 h-48"
                  />
                </div>
              </div>
              
              <div className="bg-gray-50 rounded-lg p-4 space-y-2">
                <div className="flex justify-between">
                  <span className="text-sm text-gray-600">Payee:</span>
                  <span className="text-sm font-medium">{formData.name || formData.upiId}</span>
                </div>
                {formData.amount && (
                  <div className="flex justify-between">
                    <span className="text-sm text-gray-600">Amount:</span>
                    <span className="text-sm font-medium">₹{formData.amount}</span>
                  </div>
                )}
                {formData.note && (
                  <div className="flex justify-between">
                    <span className="text-sm text-gray-600">Note:</span>
                    <span className="text-sm font-medium">{formData.note}</span>
                  </div>
                )}
              </div>

              <div className="flex space-x-3">
                <button
                  onClick={downloadQR}
                  className="app-btn-secondary flex-1"
                >
                  <Download className="w-4 h-4" />
                  <span>Download</span>
                </button>
                <button
                  onClick={shareQR}
                  className="app-btn-primary flex-1"
                >
                  <Share2 className="w-4 h-4" />
                  <span>Share</span>
                </button>
              </div>

              {upiLink && (
                <div className="bg-gray-50 rounded-lg p-3">
                  <p className="text-xs text-gray-500 mb-1">UPI Link</p>
                  <p className="text-xs break-all text-gray-700">{upiLink}</p>
                </div>
              )}
            </div>
          ) : (
            <div className="h-full flex items-center justify-center text-center py-12">
              <div>
                <QrCode className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                <p className="text-gray-600">Your QR code will appear here</p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
