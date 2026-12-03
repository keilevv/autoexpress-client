import axios from "axios";
import { apiUrl } from "../helpers/constants";

const authHeader = (token) => ({
  headers: { Authorization: `${token}` },
});

const quotationsService = {
  list(token, status) {
    const query = status && status !== "all" ? `?status=${status}` : "";
    return axios.get(`${apiUrl}/quotations${query}`, authHeader(token));
  },
  getById(token, id) {
    return axios.get(`${apiUrl}/quotations/${id}`, authHeader(token));
  },
  create(token, payload) {
    return axios.post(`${apiUrl}/quotations`, payload, authHeader(token));
  },
  saveDamageAssessment(token, id, payload) {
    return axios.put(
      `${apiUrl}/quotations/${id}/damage-assessment`,
      payload,
      authHeader(token)
    );
  },
  suggestOperations(token, id) {
    return axios.post(
      `${apiUrl}/quotations/${id}/suggest-operations`,
      {},
      authHeader(token)
    );
  },
  saveRevision(token, id, payload) {
    return axios.post(
      `${apiUrl}/quotations/${id}/revisions`,
      payload,
      authHeader(token)
    );
  },
  updateStatus(token, id, status) {
    return axios.patch(
      `${apiUrl}/quotations/${id}/status`,
      { status },
      authHeader(token)
    );
  },
  listOperations(token, specialty) {
    const query = specialty ? `?specialty=${specialty}` : "";
    return axios.get(
      `${apiUrl}/quotation-catalog/operations${query}`,
      authHeader(token)
    );
  },
  createOperation(token, payload) {
    return axios.post(
      `${apiUrl}/quotation-catalog/operations`,
      payload,
      authHeader(token)
    );
  },
  listRules(token) {
    return axios.get(`${apiUrl}/quotation-catalog/rules`, authHeader(token));
  },
  createRule(token, payload) {
    return axios.post(
      `${apiUrl}/quotation-catalog/rules`,
      payload,
      authHeader(token)
    );
  },
  listLaborRates(token, includeInactive = false) {
    const query = includeInactive ? "?includeInactive=true" : "";
    return axios.get(
      `${apiUrl}/quotation-catalog/labor-rates${query}`,
      authHeader(token)
    );
  },
  createLaborRate(token, payload) {
    return axios.post(
      `${apiUrl}/quotation-catalog/labor-rates`,
      payload,
      authHeader(token)
    );
  },
  updateLaborRate(token, id, payload) {
    return axios.put(
      `${apiUrl}/quotation-catalog/labor-rates/${id}`,
      payload,
      authHeader(token)
    );
  },
};

export default quotationsService;
