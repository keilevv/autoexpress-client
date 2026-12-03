import React, { useState } from "react";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { Breadcrumb, Button, Card, Space, Typography, message } from "antd";
import { ArrowLeftOutlined, SaveOutlined } from "@ant-design/icons";
import CarForm from "../../../components/Common/CarForm";
import carsService from "../../../services/cars";

const { Title, Text } = Typography;

const NewCar = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const preselectedClientId = searchParams.get("clientId");
  const returnToQuotation = searchParams.get("returnTo") === "quotation";

  const [form, setForm] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSave = async () => {
    if (!form) return;
    try {
      const values = await form.validateFields();
      setSubmitting(true);
      const payload = {
        ...values,
        year: values.year ? values.year.format("YYYY") : undefined,
        plate: values.plate ? values.plate.toUpperCase() : undefined,
        // clients is already an array of IDs from the multi-select
        clients: values.clients || (preselectedClientId ? [preselectedClientId] : []),
      };
      const res = await carsService.createCar(payload);
      message.success("Vehículo creado exitosamente");
      if (returnToQuotation) {
        const createdCarId = res.data?.results?._id || res.data?.data?._id || res.data?._id;
        const params = new URLSearchParams();
        if (preselectedClientId) params.set("clientId", preselectedClientId);
        if (createdCarId) params.set("carId", createdCarId);
        navigate(`/operations/quotations/new?${params.toString()}`, { state: location.state });
      } else {
        navigate(preselectedClientId ? "/operations/clients" : "/operations/cars");
      }
    } catch (err) {
      if (err?.errorFields) return;
      message.error(err.response?.data?.message || "Error al crear el vehículo");
    } finally {
      setSubmitting(false);
    }
  };

  const quotationReturnPath = `/operations/quotations/new${preselectedClientId ? `?clientId=${preselectedClientId}` : ""}`;
  const backPath = returnToQuotation
    ? quotationReturnPath
    : preselectedClientId
      ? "/operations/clients"
      : "/operations/cars";
  const backLabel = returnToQuotation ? "Cotizaciones" : preselectedClientId ? "Clientes" : "Vehículos";

  return (
    <div className="p-3 sm:p-6 space-y-4 bg-slate-50 min-h-screen">
      <Breadcrumb
        items={[
          { title: <Link to="/operations">Inicio</Link> },
          { title: <Link to={backPath}>{backLabel}</Link> },
          { title: "Nuevo Vehículo" },
        ]}
      />

      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <Title level={3} className="!mb-1 !text-xl sm:!text-2xl">
            Nuevo Vehículo
          </Title>
          <Text type="secondary" className="text-xs sm:text-sm">
            Registra un vehículo y sus especificaciones técnicas
            {preselectedClientId && (
              <span className="text-blue-500 ml-1">· Cliente preseleccionado</span>
            )}
          </Text>
        </div>
        <Button icon={<ArrowLeftOutlined />} onClick={() => navigate(backPath, { state: location.state })}>
          Volver
        </Button>
      </div>

      <Card bordered={false} className="shadow-sm rounded-xl max-w-3xl">
        <CarForm
          setForm={setForm}
          showFullForm={true}
          isEditing={true}
          preselectedClientId={preselectedClientId}
        />
        <Space className="w-full justify-end mt-4">
          <Button onClick={() => navigate(backPath, { state: location.state })}>Cancelar</Button>
          <Button type="primary" icon={<SaveOutlined />} loading={submitting} onClick={handleSave}>
            Guardar Vehículo
          </Button>
        </Space>
      </Card>
    </div>
  );
};

export default NewCar;
