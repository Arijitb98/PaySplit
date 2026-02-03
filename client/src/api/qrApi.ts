import apiClient from "./apiClient";

export type GenerateQrRequest = {
  upiId: string;
  name?: string;
  amount?: string | number;
  note?: string;
};

export type GenerateQrResponse = {
  qrCode: string; // data:image/png;base64,...
  upiLink: string;
};

export const generateQR = async (data: GenerateQrRequest): Promise<GenerateQrResponse> => {
  const response = await apiClient.post("/qr", data);
  return response.data;
};
