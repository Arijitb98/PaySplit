import apiClient from "./apiClient";

export const getTemplates = async () => {
  const { data } = await apiClient.get("/templates");
  return data;
};

export const getTemplateById = async (id: string) => {
  const { data } = await apiClient.get(`/templates/${id}`);
  return data;
};

export const createTemplate = async (template: any) => {
  const { data } = await apiClient.post("/templates", template);
  return data;
};

export const updateTemplate = async (id: string, updates: any) => {
  const { data } = await apiClient.put(`/templates/${id}`, updates);
  return data;
};

export const deleteTemplate = async (id: string) => {
  const { data } = await apiClient.delete(`/templates/${id}`);
  return data;
};
