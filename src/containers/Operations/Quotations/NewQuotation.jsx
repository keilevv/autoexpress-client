import React from "react";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { Breadcrumb, Button, Card, Space, Typography } from "antd";
import { ArrowLeftOutlined } from "@ant-design/icons";
import QuotationForm from "../../../components/operations/Quotations/QuotationForm";
import useQuotation from "../../../hooks/useQuotation";

const { Title, Text } = Typography;

const NewQuotation = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const initialValues = location.state?.quotationValues || {};
  const preselectedClientId = searchParams.get("clientId");
  const preselectedCarId = searchParams.get("carId");
  const { creation } = useQuotation(null, {
    createMode: true,
    initialValues,
    initialClientId: preselectedClientId,
    initialCarId: preselectedCarId,
  });

  const handleSubmit = async (values) => {
    try {
      const created = await creation.createQuotation(values);
      navigate(
        created?._id ? `/operations/quotations/${created._id}` : "/operations/quotations"
      );
    } catch {
      // The hook displays API errors.
    }
  };

  return (
    <div className="p-3 sm:p-6 space-y-4 bg-slate-50 min-h-screen">
      <Breadcrumb
        items={[
          { title: <Link to="/operations">Inicio</Link> },
          { title: <Link to="/operations/quotations">Cotizaciones</Link> },
          { title: "Nueva Cotización" },
        ]}
      />

      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <Title level={3} className="!mb-1 !text-xl sm:!text-2xl">
            Nueva Cotización de Reparación
          </Title>
          <Text type="secondary" className="text-xs sm:text-sm">
            Selecciona el cliente y el vehículo para iniciar la evaluación
          </Text>
        </div>
        <Button
          icon={<ArrowLeftOutlined />}
          onClick={() => navigate("/operations/quotations")}
        >
          Volver
        </Button>
      </div>

      <Card bordered={false} className="shadow-sm rounded-xl max-w-3xl">
        <QuotationForm
          clients={creation.clients}
          cars={creation.cars}
          initialValues={creation.initialValues}
          selectedClientId={creation.selectedClientId}
          selectedCar={creation.selectedCar}
          loadingClients={creation.loadingClients}
          loadingCars={creation.loadingCars}
          saving={creation.saving}
          readOnlyVehicleFields={creation.readOnlyVehicleFields}
          savingVehicleFields={creation.savingVehicleFields}
          searchClients={creation.searchClients}
          searchCars={creation.searchCars}
          onClientChange={creation.selectClient}
          onCarChange={creation.selectCar}
          onVehicleDetailChange={creation.updateVehicleDetail}
          onVehicleDetailBlur={creation.persistVehicleDetail}
          onSubmit={handleSubmit}
          onCreateClient={(quotationValues) =>
            navigate("/operations/clients/new?returnTo=quotation", {
              state: { quotationValues },
            })
          }
          onCancel={() => navigate("/operations/quotations")}
        />
      </Card>
    </div>
  );
};

export default NewQuotation;