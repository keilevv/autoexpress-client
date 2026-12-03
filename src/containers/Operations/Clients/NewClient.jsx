import React, { useCallback, useEffect, useState } from "react";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { useSelector } from "react-redux";
import _debounce from "lodash/debounce";
import {
  Alert,
  Breadcrumb,
  Button,
  Card,
  Divider,
  Radio,
  Select,
  Space,
  Tag,
  Typography,
  message,
} from "antd";
import {
  ArrowLeftOutlined,
  CarOutlined,
  LinkOutlined,
  PlusOutlined,
  SaveOutlined,
} from "@ant-design/icons";
import ClientForm from "../../../components/Common/ClientForm";
import clientsService from "../../../services/clients";
import carsService from "../../../services/cars";

const { Title, Text } = Typography;

const NewClient = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const returnToQuotation = searchParams.get("returnTo") === "quotation";
  const token = useSelector(
    (state) =>
      state.auth?.accessToken ||
      state.auth?.user?.accessToken ||
      state.auth?.token ||
      localStorage.getItem("token")
  );

  const [form, setForm] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  // Vehicle association state
  const [vehicleOption, setVehicleOption] = useState(returnToQuotation ? "new" : null);
  const [cars, setCars] = useState([]);
  const [loadingCars, setLoadingCars] = useState(false);
  const [selectedCarId, setSelectedCarId] = useState(null);
  const [selectedCar, setSelectedCar] = useState(null);

  const fetchCars = async (search = "") => {
    if (!token) return;
    setLoadingCars(true);
    try {
      const filter = search ? `&search=${encodeURIComponent(search)}` : "";
      const res = await carsService.getCarsList(token, 1, 25, filter);
      setCars(res.data?.results || []);
    } catch {
      // silent
    } finally {
      setLoadingCars(false);
    }
  };

  const debouncedSearchCars = useCallback(_debounce(fetchCars, 300), [token]);

  const handleSave = async () => {
    if (!form) return;
    try {
      const values = await form.validateFields();
      setSubmitting(true);

      if (vehicleOption === "associate" && !selectedCarId) {
        message.warning("Selecciona un vehículo para asociar o elige otra opción");
        setSubmitting(false);
        return;
      }

      const payload = {
        ...values,
        birthday: values.birthday ? values.birthday.format("DD/MM/YYYY") : undefined,
        cars: selectedCarId ? [selectedCarId] : [],
      };

      const res = await clientsService.createClient(payload);
      const newClientId = res.data?.data?._id || res.data?._id;

      message.success("Cliente creado exitosamente");

      if (returnToQuotation) {
        if (vehicleOption === "new") {
          navigate(
            `/operations/cars/new?clientId=${encodeURIComponent(newClientId)}&returnTo=quotation`,
            { state: location.state }
          );
        } else {
          const params = new URLSearchParams({ clientId: newClientId });
          if (vehicleOption === "associate" && selectedCarId) {
            params.set("carId", selectedCarId);
          }
          navigate(`/operations/quotations/new?${params.toString()}`, { state: location.state });
        }
        return;
      }

      if (vehicleOption === "new") {
        // Navigate to NewCar page with client pre-selected
        navigate(`/operations/cars/new?clientId=${newClientId}`);
      } else {
        navigate("/operations/clients");
      }
    } catch (err) {
      if (err?.errorFields) return;
      message.error(err.response?.data?.message || "Error al crear el cliente");
    } finally {
      setSubmitting(false);
    }
  };

  const backPath = returnToQuotation ? "/operations/quotations/new" : "/operations/clients";

  return (
    <div className="p-3 sm:p-6 space-y-4 bg-slate-50 min-h-screen">
      <Breadcrumb
        items={[
          { title: <Link to="/operations">Inicio</Link> },
          { title: <Link to="/operations/clients">Clientes</Link> },
          { title: "Nuevo Cliente" },
        ]}
      />

      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <Title level={3} className="!mb-1 !text-xl sm:!text-2xl">
            Nuevo Cliente
          </Title>
          <Text type="secondary" className="text-xs sm:text-sm">
            Registra la información personal y de contacto del cliente
          </Text>
        </div>
        <Button icon={<ArrowLeftOutlined />} onClick={() => navigate(backPath, { state: location.state })}>
          Volver
        </Button>
      </div>

      <div className="max-w-3xl space-y-4">
        {/* Client Info */}
        <Card
          bordered={false}
          className="shadow-sm rounded-xl"
          title={
            <span className="font-semibold text-slate-700">Información Personal</span>
          }
        >
          <ClientForm setForm={setForm} showFullForm={true} isEditing={true} />
        </Card>

        {/* Vehicle association */}
        <Card
          bordered={false}
          className="shadow-sm rounded-xl"
          title={
            <span className="font-semibold text-slate-700">Vehículo</span>
          }
        >
          <Text type="secondary" className="block mb-4 text-sm">
            ¿Deseas asociar o registrar un vehículo para este cliente?
          </Text>

          <Radio.Group
            value={vehicleOption}
            onChange={(e) => {
              setVehicleOption(e.target.value);
              setSelectedCarId(null);
              setSelectedCar(null);
              if (e.target.value === "associate") fetchCars();
            }}
            className="flex flex-col sm:flex-row gap-3"
          >
            <Radio.Button
              value={null}
              className="flex-1 text-center h-auto py-3 leading-tight rounded-lg"
            >
              <div className="font-medium">Sin vehículo</div>
              <div className="text-xs text-slate-400">Registrar solo el cliente</div>
            </Radio.Button>
            <Radio.Button
              value="associate"
              className="flex-1 text-center h-auto py-3 leading-tight rounded-lg"
            >
              <LinkOutlined className="mr-1" />
              <div className="font-medium">Asociar vehículo existente</div>
              <div className="text-xs text-slate-400">Busca un vehículo ya registrado</div>
            </Radio.Button>
            <Radio.Button
              value="new"
              className="flex-1 text-center h-auto py-3 leading-tight rounded-lg"
            >
              <PlusOutlined className="mr-1" />
              <div className="font-medium">Crear nuevo vehículo</div>
              <div className="text-xs text-slate-400">Ir al formulario de vehículo</div>
            </Radio.Button>
          </Radio.Group>

          {vehicleOption === "associate" && (
            <div className="mt-4 space-y-3">
              <Select
                showSearch
                filterOption={false}
                className="w-full"
                loading={loadingCars}
                placeholder="Buscar vehículo por placa, marca o modelo..."
                onSearch={debouncedSearchCars}
                onFocus={() => !cars.length && fetchCars()}
                onChange={(val, opt) => {
                  setSelectedCarId(val);
                  setSelectedCar(opt?.data || null);
                }}
                options={cars.map((car) => ({
                  value: car._id,
                  label: `${car.brand} ${car.model} ${car.year} · ${car.plate}`,
                  data: car,
                }))}
              />
              {selectedCar && (
                <div className="flex items-center gap-2 p-3 bg-blue-50 border border-blue-100 rounded-lg">
                  <CarOutlined className="text-blue-500 text-lg" />
                  <div>
                    <div className="font-medium text-slate-800">
                      {selectedCar.brand} {selectedCar.model} {selectedCar.year}
                    </div>
                    <Tag className="mt-1">{selectedCar.plate}</Tag>
                    {selectedCar.color && (
                      <Text type="secondary" className="text-xs ml-1">{selectedCar.color}</Text>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          {vehicleOption === "new" && (
            <Alert
              className="mt-4"
              type="info"
              showIcon
              message="Al guardar el cliente, serás redirigido al formulario de nuevo vehículo con el cliente ya seleccionado."
            />
          )}
        </Card>

        <Divider className="!my-2" />

        <Space className="w-full justify-end">
          <Button onClick={() => navigate(backPath, { state: location.state })}>Cancelar</Button>
          <Button
            type="primary"
            icon={vehicleOption === "new" ? <CarOutlined /> : <SaveOutlined />}
            loading={submitting}
            onClick={handleSave}
          >
            {vehicleOption === "new" ? "Guardar y Crear Vehículo" : "Guardar Cliente"}
          </Button>
        </Space>
      </div>
    </div>
  );
};

export default NewClient;
