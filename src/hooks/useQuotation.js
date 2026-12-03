import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useSelector } from "react-redux";
import { message } from "antd";
import _debounce from "lodash/debounce";
import quotationsService from "../services/quotations";
import employeesService from "../services/employees";
import clientsService from "../services/clients";
import carsService from "../services/cars";

const VEHICLE_DETAIL_FIELDS = ["trim", "paintCode", "vin"];
const EMPTY_VALUES = {};
const formatVehicleYear = (year) => {
  if (!year) return year;
  if (year instanceof Date) return String(year.getUTCFullYear());
  const match = String(year).match(/^(\d{4})/);
  return match ? match[1] : year;
};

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

function useQuotation(quotationId, options = {}) {
  const {
    createMode = false,
    initialValues = EMPTY_VALUES,
    initialClientId = "",
    initialCarId = "",
  } = options;
  const startingClientId = initialClientId || initialValues.clientId || "";
  const startingCarId = initialCarId || initialValues.carId || "";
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
  const [laborRates, setLaborRates] = useState([]);
  const [employees, setEmployees] = useState([]);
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

  // ── Quotation creation state ──────────────────────────────────────────────
  const [creationClients, setCreationClients] = useState([]);
  const [creationCars, setCreationCars] = useState([]);
  const [selectedClientId, setSelectedClientId] = useState(startingClientId);
  const [selectedCarId, setSelectedCarId] = useState(startingCarId);
  const [selectedCar, setSelectedCar] = useState(null);
  const [vehicleDetails, setVehicleDetails] = useState(() =>
    Object.fromEntries(
      VEHICLE_DETAIL_FIELDS.map((field) => [field, initialValues[field] || ""])
    )
  );
  const [originalVehicleDetails, setOriginalVehicleDetails] = useState({});
  const [readOnlyVehicleFields, setReadOnlyVehicleFields] = useState({});
  const [savingVehicleFields, setSavingVehicleFields] = useState({});
  const [loadingCreationClients, setLoadingCreationClients] = useState(false);
  const [loadingCreationCars, setLoadingCreationCars] = useState(false);
  const [savingCreation, setSavingCreation] = useState(false);
  const pendingVehicleUpdates = useRef(new Map());

  const setCreationCar = useCallback((car) => {
    setSelectedCar(car || null);
    setSelectedCarId(car?._id || "");
    const details = Object.fromEntries(
      VEHICLE_DETAIL_FIELDS.map((field) => [field, car?.[field] || ""])
    );
    setVehicleDetails(details);
    setOriginalVehicleDetails(details);
    setReadOnlyVehicleFields(
      Object.fromEntries(
        VEHICLE_DETAIL_FIELDS.map((field) => [field, Boolean(details[field].trim())])
      )
    );
  }, []);

  const fetchCreationClients = useCallback(async (searchTerm = "") => {
    if (!token) return;
    setLoadingCreationClients(true);
    try {
      const filter = searchTerm ? `&search=${encodeURIComponent(searchTerm)}` : "";
      const response = await clientsService.getClients(token, 1, 25, filter);
      setCreationClients(response.data?.results || []);
    } catch {
      // Ignore transient search errors.
    } finally {
      setLoadingCreationClients(false);
    }
  }, [token]);

  const fetchCreationCars = useCallback(async (searchTerm = "", clientId = selectedClientId) => {
    if (!token || !clientId) {
      setCreationCars([]);
      setLoadingCreationCars(false);
      return;
    }
    setLoadingCreationCars(true);
    try {
      const filter = `&clientId=${encodeURIComponent(clientId)}${
        searchTerm ? `&search=${encodeURIComponent(searchTerm)}` : ""
      }`;
      const response = await carsService.getCarsList(token, 1, 25, filter);
      setCreationCars(response.data?.results || []);
    } catch {
      // Ignore transient search errors.
    } finally {
      setLoadingCreationCars(false);
    }
  }, [token, selectedClientId]);

  const debouncedSearchClients = useMemo(
    () => _debounce(fetchCreationClients, 300),
    [fetchCreationClients]
  );
  const debouncedSearchCars = useMemo(
    () => _debounce((searchTerm, clientId) => fetchCreationCars(searchTerm, clientId), 300),
    [fetchCreationCars]
  );

  useEffect(() => () => {
    debouncedSearchClients.cancel();
    debouncedSearchCars.cancel();
  }, [debouncedSearchClients, debouncedSearchCars]);

  useEffect(() => {
    if (createMode) fetchCreationClients();
  }, [createMode, fetchCreationClients]);

  useEffect(() => {
    if (!createMode) return;
    if (selectedClientId) fetchCreationCars("", selectedClientId);
    else {
      setCreationCars([]);
      setCreationCar(null);
      setVehicleDetails(Object.fromEntries(VEHICLE_DETAIL_FIELDS.map((field) => [field, ""])));
    }
  }, [createMode, selectedClientId, fetchCreationCars, setCreationCar]);

  useEffect(() => {
    if (!createMode || !token || !startingClientId || !startingCarId) return;
    let active = true;
    carsService
      .getCar(token, startingCarId)
      .then((response) => {
        const car = response.data?.results;
        const clientIds = (car?.clients || []).map((client) =>
          String(typeof client === "object" ? client._id : client)
        );
        if (!active) return;
        if (car && clientIds.includes(String(startingClientId))) {
          setCreationCars((current) => [
            car,
            ...current.filter((item) => item._id !== car._id),
          ]);
          setCreationCar(car);
        } else {
          setSelectedCarId("");
        }
      })
      .catch(() => {
        if (active) setSelectedCarId("");
      });
    return () => {
      active = false;
    };
  }, [createMode, token, startingClientId, startingCarId, setCreationCar]);

  const selectCreationClient = useCallback((clientId) => {
    setSelectedClientId(clientId || "");
    setSelectedCarId("");
    setSelectedCar(null);
    setCreationCars([]);
    setVehicleDetails(Object.fromEntries(VEHICLE_DETAIL_FIELDS.map((field) => [field, ""])));
    setOriginalVehicleDetails({});
    setReadOnlyVehicleFields({});
  }, []);

  const selectCreationCar = useCallback((carId) => {
    const car = creationCars.find((item) => item._id === carId);
    setCreationCar(car || null);
    return car;
  }, [creationCars, setCreationCar]);

  const updateVehicleDetail = useCallback((field, value) => {
    setVehicleDetails((current) => ({ ...current, [field]: value }));
    setSelectedCar((current) => current ? { ...current, [field]: value } : current);
    setCreationCars((current) => current.map((car) =>
      car._id === selectedCarId ? { ...car, [field]: value } : car
    ));
  }, [selectedCarId]);

  const persistVehicleDetail = useCallback(async (field) => {
    const carId = selectedCar?._id;
    const value = vehicleDetails[field] || "";
    if (!carId || value === originalVehicleDetails[field]) return;

    setSavingVehicleFields((current) => ({ ...current, [field]: true }));
    const request = carsService.updateCar(carId, { [field]: value }, token);
    pendingVehicleUpdates.current.set(field, request);
    try {
      const response = await request;
      const updatedCar = response.data?.results || { ...selectedCar, [field]: value };
      setSelectedCar(updatedCar);
      setCreationCars((current) => current.map((car) =>
        car._id === carId ? updatedCar : car
      ));
      setOriginalVehicleDetails((current) => ({ ...current, [field]: value }));
      setReadOnlyVehicleFields((current) => ({
        ...current,
        [field]: Boolean(value.trim()),
      }));
    } catch (error) {
      message.error(error.response?.data?.message || "No se pudo actualizar el vehículo");
    } finally {
      if (pendingVehicleUpdates.current.get(field) === request) {
        pendingVehicleUpdates.current.delete(field);
      }
      setSavingVehicleFields((current) => ({ ...current, [field]: false }));
    }
  }, [selectedCar, vehicleDetails, originalVehicleDetails, token]);

  const createQuotation = useCallback(async (values) => {
    setSavingCreation(true);
    try {
      await Promise.all(pendingVehicleUpdates.current.values());
      const car = selectedCar?._id === values.carId
        ? selectedCar
        : creationCars.find((item) => item._id === values.carId);
      if (car) {
        const updates = Object.fromEntries(
          VEHICLE_DETAIL_FIELDS.map((field) => [field, values[field] || ""])
        );
        await carsService.updateCar(values.carId, updates, token);
      }
      const response = await quotationsService.create(token, {
        clientId: values.clientId,
        carId: values.carId,
        currency: "COP",
        notes: values.notes,
        vehicleSnapshot: {
          trim: values.trim,
          paintCode: values.paintCode,
          vin: values.vin,
        },
      });
      message.success("Cotización creada exitosamente");
      return response.data?.data;
    } catch (error) {
      message.error(error.response?.data?.message || "Error al crear la cotización");
      throw error;
    } finally {
      setSavingCreation(false);
    }
  }, [selectedCar, creationCars, token]);

  // ── Load quotation ────────────────────────────────────────────────────────
  const loadQuotation = useCallback(async () => {
    if (!token || !quotationId) return;
    setLoading(true);
    try {
      const [qRes, opsRes, ratesRes, employeesRes] = await Promise.all([
        quotationsService.getById(token, quotationId),
        quotationsService.listOperations(token).catch(() => ({ data: { data: [] } })),
        quotationsService.listLaborRates(token),
        employeesService.getEmployees(token, 1, 1000, "&archived=false"),
      ]);
      const responseData = qRes.data?.data;
      const data = responseData
        ? {
            ...responseData,
            ...(responseData.car
              ? { car: { ...responseData.car, year: formatVehicleYear(responseData.car.year) } }
              : {}),
            ...(responseData.vehicleSnapshot
              ? {
                  vehicleSnapshot: {
                    ...responseData.vehicleSnapshot,
                    year: formatVehicleYear(responseData.vehicleSnapshot.year),
                  },
                }
              : {}),
          }
        : responseData;
      setQuotation(data);
      setDamageItems(data?.damageAssessment?.items || []);
      setGeneralObservations(data?.damageAssessment?.generalObservations || "");
      const latestRev = data?.revisions?.[0];
      setLineItems(latestRev?.lineItems || []);
      setDiscountTotal(latestRev?.discountTotal ?? data?.discountTotal ?? 0);
      setOperationsCatalog(opsRes.data?.data || []);
      setLaborRates(ratesRes.data?.data || []);
      setEmployees(employeesRes.data?.results || []);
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

  const resolveHourlyRate = useCallback(
    (specialty, employeeId) => {
      const matchingRates = laborRates.filter(
        (rate) => rate.specialty === specialty
      );
      const employeeRate = employeeId
        ? matchingRates.find(
            (rate) =>
              (rate.employee?._id || rate.employee)?.toString() ===
              employeeId.toString()
          )
        : null;
      const defaultRate = matchingRates.find(
        (rate) => rate.isDefault && !rate.employee
      );
      return employeeRate?.hourlyRate ?? defaultRate?.hourlyRate;
    },
    [laborRates]
  );

  const updateLineItem = useCallback((idx, field, value) => {
    setLineItems((prev) => {
      const next = [...prev];
      const updatedItem = { ...next[idx], [field]: value };
      if (field === "specialty" || field === "employee") {
        const newRate = resolveHourlyRate(
          updatedItem.specialty,
          updatedItem.employee
        );
        if (newRate !== undefined) updatedItem.hourlyRate = newRate;
      }
      next[idx] = updatedItem;
      return next;
    });
  }, [resolveHourlyRate]);

  const removeLineItem = useCallback((idx) => {
    setLineItems((prev) => prev.filter((_, i) => i !== idx));
  }, []);

  return {
    // State
    quotation,
    operationsCatalog,
    laborRates,
    employees,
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
    creation: {
      clients: creationClients,
      cars: creationCars,
      selectedClientId,
      selectedCarId,
      selectedCar,
      vehicleDetails,
      readOnlyVehicleFields,
      savingVehicleFields,
      loadingClients: loadingCreationClients,
      loadingCars: loadingCreationCars,
      saving: savingCreation,
      initialValues: {
        ...initialValues,
        clientId: startingClientId || undefined,
        carId: startingCarId || undefined,
      },
      searchClients: debouncedSearchClients,
      searchCars: debouncedSearchCars,
      selectClient: selectCreationClient,
      selectCar: selectCreationCar,
      updateVehicleDetail,
      persistVehicleDetail,
      createQuotation,
    },
  };
}

export default useQuotation;
