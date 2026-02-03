function buildUpiLink({ vpa, payeeName, amount, note }) {
  // Build UPI link manually to use %20 encoding for spaces instead of +
  // Many UPI apps don't handle + encoded spaces correctly
  const params = [];
  params.push(`pa=${encodeURIComponent(vpa)}`);
  if (payeeName) params.push(`pn=${encodeURIComponent(payeeName)}`);
  if (amount != null) params.push(`am=${Number(amount).toFixed(2)}`);
  if (note) params.push(`tn=${encodeURIComponent(note)}`);
  params.push("cu=INR");
  return `upi://pay?${params.join("&")}`;
}

module.exports = { buildUpiLink };
