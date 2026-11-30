import React, { useCallback, useEffect, useState } from "react";
import { useSelector } from "react-redux";
import { Link, useNavigate } from "react-router-dom";
import _debounce from "lodash/debounce";
import {
  Breadcrumb,
  Button,
  Card,
  Col,
  Form,
  Input,
  Row,
  Select,
  Space,
  Typography,
  message,
} from "antd";
import { ArrowLeftOutlined, SaveOutlined } from "@ant-design/icons";
import quotationsService from "../../../services/quotations";
import clientsService from "../../../services/clients";
import carsService from "../../../services/cars";

const { Title, Text } = Typography;

const NewQuotation = () => {
  const navigate = useNavigate();
  const [form] = Form.useForm();
  const token = useSelector(
    (state) =>
      state.auth?.accessToken ||
      state.auth?.user?.accessToken ||
      state.auth?.token ||
      localStorage.getItem("token")
  );

  const [clients, setClients] = useState([]);
  const [cars, setCars] = useState([]);
  const [loadingClients, setLoadingClients] = useState(false);
  const [loadingCars, setLoadingCars] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const fetchClients = async (searchTerm = "") => {
    if (!token) return;
    setLoadingClients(true);
    try {
      const filter = searchTerm ? `&search=${encodeURIComponent(searchTerm)}` : "";
      const res = await clientsService.getClients(token, 1, 25, filter);
      setClients(res.data?.results || []);
    } catch {
      // ignore transient search errors
    } finally {
      setLoadingClients(false);
    }
  };

  const fetchCars = async (searchTerm = "") => {
    if (!token) return;
    setLoadingCars(true);
    try {
      const filter = searchTerm ? `&search=${encodeURIComponent(searchTerm)}` : "";
      const res = await carsService.getCarsList(token, 1, 25, filter);
      setCars(res.data?.results || []);
    } catch {
      // ignore transient search errors
    } finally {
      setLoadingCars(false);
    }
  };

  useEffect(() => {
    fetchClients();
    fetchCars();
  }, [token]);

  const debouncedSearchClients = useCallback(_debounce((val) => fetchClients(val), 300), [token]);
  const debouncedSearchCars = useCallback(_debounce((val) => fetchCars(val), 300), [token]);

  const handleSubmit = async (values) => {
    setSubmitting(true);
    try {
      const res = await quotationsService.create(token, {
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
      const created = res.data?.data;
      navigate(created?._id ? `/operations/quotations/${created._id}` : "/operations/quotations");
    } catch (err) {
      message.error(err.response?.data?.message || "Error al crear la cotización");
    } finally {
      setSubmitting(false);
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
        <Button icon={<ArrowLeftOutlined />} onClick={() => navigate("/operations/quotations")}>
          Volver
        </Button>
      </div>

      <Card bordered={false} className="shadow-sm rounded-xl max-w-3xl">
        <Form form={form} layout="vertical" onFinish={handleSubmit}>
          <Row gutter={[16, 0]}>
            <Col xs={24} sm={12}>
              <Form.Item
                name="clientId"
                label="Cliente"
                rules={[{ required: true, message: "Selecciona un cliente" }]}
              >
                <Select
                  showSearch
                  filterOption={false}
                  loading={loadingClients}
                  placeholder="Buscar cliente por nombre o teléfono..."
                  onSearch={debouncedSearchClients}
                  options={clients.map((c) => ({
                    value: c._id,
                    label: `${c.name} ${c.surname || ""} (${c.telephone_number || c.email || ""})`,
                  }))}
                />
              </Form.Item>
            </Col>
            <Col xs={24} sm={12}>
              <Form.Item
                name="carId"
                label="Vehículo"
                rules={[{ required: true, message: "Selecciona un vehículo" }]}
              >
                <Select
                  showSearch
                  filterOption={false}
                  loading={loadingCars}
                  placeholder="Buscar vehículo por placa o marca..."
                  onSearch={debouncedSearchCars}
                  options={cars.map((car) => ({
                    value: car._id,
                    label: `${car.plate} · ${car.brand} ${car.model} ${car.year}`,
                  }))}
                />
              </Form.Item>
            </Col>
          </Row>

          <Row gutter={[16, 0]}>
            <Col xs={24} sm={8}>
              <Form.Item name="trim" label="Versión / Trim">
                <Input placeholder="Ej. VX-L" />
              </Form.Item>
            </Col>
            <Col xs={24} sm={8}>
              <Form.Item name="paintCode" label="Código de Pintura">
                <Input placeholder="Ej. 070 Blanco Perla" />
              </Form.Item>
            </Col>
            <Col xs={24} sm={8}>
              <Form.Item name="vin" label="VIN">
                <Input placeholder="17 caracteres (opcional)" maxLength={17} />
              </Form.Item>
            </Col>
          </Row>

          <Form.Item name="notes" label="Notas Iniciales">
            <Input.TextArea rows={3} placeholder="Motivo de ingreso o alcance inicial..." />
          </Form.Item>

          <Space className="w-full justify-end">
            <Button onClick={() => navigate("/operations/quotations")}>Cancelar</Button>
            <Button type="primary" htmlType="submit" icon={<SaveOutlined />} loading={submitting}>
              Crear Cotización
            </Button>
          </Space>
        </Form>
      </Card>
    </div>
  );
};

export default NewQuotation;
