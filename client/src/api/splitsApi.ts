import apiClient from "./apiClient";

export const getSplitGroups = async () => {
  const { data } = await apiClient.get("/splits");
  return data;
};

export const getSplitGroupById = async (id: string) => {
  const { data } = await apiClient.get(`/splits/${id}`);
  return data;
};

export const createSplitGroup = async (payload: any) => {
  const { data } = await apiClient.post("/splits", payload);
  return data;
};

export const updateSplitGroup = async (id: string, payload: any) => {
  const { data } = await apiClient.put(`/splits/${id}`, payload);
  return data;
};

export const deleteSplitGroup = async (id: string) => {
  const { data } = await apiClient.delete(`/splits/${id}`);
  return data;
};
