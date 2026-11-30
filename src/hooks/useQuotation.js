import { useCallback, useEffect, useMemo, useState } from "react";
import { useSelector } from "react-redux";
import { message } from "antd";
import quotationsService from "../services/quotations";

export const STATUS_LABELS = {
  draft: "Borrador",
  in_review: "En revisión",
  approved: "Aprobada",
  sent: "Enviada",
  accepted: "Aceptada",
  rejected: "Rechazada",
  expired: "Vencida",
  converted: "Convertida",
  cancelled: "Cancelada",
};

export const NEXT_STATUSES = {
  draft: ["in_review", "cancelled"],
  in_review: ["approved", "rejected", "draft"],
  approved: ["sent", "in_review"],
  sent: ["accepted", "rejected", "expired"],
  accepted: ["cancelled"],
  rejected: ["draft"],
  expired: ["draft"],
  converted: [],
  cancelled: [],
};

function useQuotation(quotationId) {
  const token = useSelector(
    (state) =>
      state.auth?.accessToken ||
      state.auth?.user?.accessToken ||
      state.auth?.token ||
      localStorage.getItem("token")
  );

  // ── Remote data ───────────────────────────────────────────────────────────
  const [quotation, setQuotation] = useState(null);
  const [operationsCatalog, setOperationsCatalog] = useState([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  // ── Damage assessment local state ─────────────────────────────────────────
  const [damageItems, setDamageItems] = useState([]);
  const [generalObservations, setGeneralObservations] = useState("");

  // ── Estimate local state ──────────────────────────────────────────────────
  const [lineItems, setLineItems] = useState([]);
  const [discountTotal, setDiscountTotal] = useState(0);
  const [taxRate, setTaxRate] = useState(0.13);
  const [changeSummary, setChangeSummary] = useState("");

  // ── Load quotation ────────────────────────────────────────────────────────
  const loadQuotation = useCallback(async () => {
    if (!token || !quotationId) return;
    setLoading(true);
    try {
      const [qRes, opsRes] = await Promise.all([
        quotationsService.getById(token, quotationId),
        quotationsService.listOperations(token).catch(() => ({ data: { data: [] } })),
      ]);
      const data = qRes.data?.data;
      setQuotation(data);
      setDamageItems(data?.damageAssessment?.items || []);
      setGeneralObservations(data?.damageAssessment?.generalObservations || "");
      const latestRev = data?.revisions?.[0];
      setLineItems(latestRev?.lineItems || []);
      setDiscountTotal(latestRev?.discountTotal ?? data?.discountTotal ?? 0);
      setOperationsCatalog(opsRes.data?.data || []);
    } catch (err) {
      message.error(err.response?.data?.message || "Error al cargar la cotización");
    } finally {
      setLoading(false);
    }
  }, [token, quotationId]);

  useEffect(() => {
    loadQuotation();
  }, [loadQuotation]);

  // ── Derived totals (computed, never stored) ───────────────────────────────
  const totals = useMemo(() => {
    let subtotalLabor = 0;
    let subtotalParts = 0;
    let subtotalMaterials = 0;
    let subtotalExternal = 0;

    lineItems.forEach((item) => {
      subtotalLabor += Number(item.hours || 0) * Number(item.hourlyRate || 0);
      subtotalParts += Number(item.partsTotal || 0);
      subtotalMaterials += Number(item.materialsTotal || 0);
      subtotalExternal += Number(item.externalTotal || 0);
    });

    const gross = subtotalLabor + subtotalParts + subtotalMaterials + subtotalExternal;
    const taxable = Math.max(0, gross - Number(discountTotal || 0));
    const taxTotal = taxable * Number(taxRate || 0);
    const grandTotal = taxable + taxTotal;

    return {
      subtotalLabor,
      subtotalParts,
      subtotalMaterials,
      subtotalExternal,
      taxTotal,
      grandTotal,
    };
  }, [lineItems, discountTotal, taxRate]);

  // ── Actions ───────────────────────────────────────────────────────────────
  const saveDamageAssessment = useCallback(async () => {
    setSaving(true);
    try {
      await quotationsService.saveDamageAssessment(token, quotationId, {
        items: damageItems,
        generalObservations,
      });
      message.success("Evaluación de daños guardada");
      await loadQuotation();

      if (damageItems.length > 0) {
        try {
          const aiRes = await quotationsService.suggestOperations(token, quotationId);
          const suggested = aiRes.data?.data || [];
          if (suggested.length > 0) {
            setLineItems(suggested);
            message.success(`Se generaron ${suggested.length} operaciones sugeridas con IA`);
          }
        } catch (aiErr) {
          message.warning(
            aiErr.response?.data?.message || "No se pudieron generar sugerencias con IA"
          );
        }
      }
    } catch (err) {
      message.error(err.response?.data?.message || "Error al guardar la evaluación de daños");
    } finally {
      setSaving(false);
    }
  }, [token, quotationId, damageItems, generalObservations, loadQuotation]);

  const saveRevision = useCallback(async () => {
    setSaving(true);
    try {
      await quotationsService.saveRevision(token, quotationId, {
        lineItems,
        discountTotal,
        taxRate,
        changeSummary: changeSummary || "Presupuesto actualizado",
      });
      message.success("Nueva revisión guardada");
      setChangeSummary("");
      await loadQuotation();
    } catch (err) {
      message.error(err.response?.data?.message || "Error al guardar la revisión");
    } finally {
      setSaving(false);
    }
  }, [token, quotationId, lineItems, discountTotal, taxRate, changeSummary, loadQuotation]);

  const updateStatus = useCallback(
    async (nextStatus) => {
      setSaving(true);
      try {
        await quotationsService.updateStatus(token, quotationId, nextStatus);
        message.success(`Estado actualizado a ${STATUS_LABELS[nextStatus] || nextStatus}`);
        await loadQuotation();
      } catch (err) {
        message.error(err.response?.data?.message || "Error al actualizar el estado");
      } finally {
        setSaving(false);
      }
    },
    [token, quotationId, loadQuotation]
  );

  // ── Local item helpers ────────────────────────────────────────────────────
  const addDamageRow = useCallback(() => {
    setDamageItems((prev) => [
      ...prev,
      {
        partCode: `PART-${prev.length + 1}`,
        partName: "",
        zone: "front",
        damageType: "dent",
        severity: "moderate",
        recommendedAction: "repair",
        observations: "",
      },
    ]);
  }, []);

  const updateDamageItem = useCallback((idx, field, value) => {
    setDamageItems((prev) => {
      const next = [...prev];
      next[idx] = { ...next[idx], [field]: value };
      return next;
    });
  }, []);

  const removeDamageItem = useCallback((idx) => {
    setDamageItems((prev) => prev.filter((_, i) => i !== idx));
  }, []);

  const addLineItem = useCallback((catalogOp = null) => {
    setLineItems((prev) => [
      ...prev,
      {
        operation: catalogOp?._id || undefined,
        operationCode: catalogOp?.code || "",
        description: catalogOp?.name || "",
        specialty: catalogOp?.specialty || "bodywork",
        hours: 1,
        hourlyRate: 45,
        partsTotal: 0,
        materialsTotal: 0,
        externalTotal: 0,
        timeSource: catalogOp ? "catalog" : "manual",
      },
    ]);
  }, []);

  const updateLineItem = useCallback((idx, field, value) => {
    setLineItems((prev) => {
      const next = [...prev];
      next[idx] = { ...next[idx], [field]: value };
      return next;
    });
  }, []);

  const removeLineItem = useCallback((idx) => {
    setLineItems((prev) => prev.filter((_, i) => i !== idx));
  }, []);

  return {
    // State
    quotation,
    operationsCatalog,
    loading,
    saving,
    // Damage assessment
    damageItems,
    setDamageItems,
    generalObservations,
    setGeneralObservations,
    // Estimate
    lineItems,
    setLineItems,
    discountTotal,
    setDiscountTotal,
    taxRate,
    setTaxRate,
    changeSummary,
    setChangeSummary,
    // Derived
    totals,
    nextStatuses: NEXT_STATUSES[quotation?.status] || [],
    // Actions
    loadQuotation,
    saveDamageAssessment,
    saveRevision,
    updateStatus,
    // Item helpers
    addDamageRow,
    updateDamageItem,
    removeDamageItem,
    addLineItem,
    updateLineItem,
    removeLineItem,
  };
}

export default useQuotation;
